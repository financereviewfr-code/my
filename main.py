import argparse
import csv
import logging
import os
from datetime import datetime
from logging.handlers import RotatingFileHandler
from pathlib import Path
from typing import Dict, List

import requests
from apscheduler.schedulers.blocking import BlockingScheduler
from dotenv import load_dotenv

from blacklist_check import check_blacklist
from db import DomainDB, DomainRecord
from notifier.telegram_notifier import TelegramNotifier
from scoring import is_rare_domain, score_domain
from scrapers.domfetch_scraper import DomfetchScraper
from scrapers.expireddomains_scraper import ExpiredDomainsScraper
from scrapers.expireddomainslist_scraper import ExpiredDomainsListScraper
from scrapers.justexpired_scraper import JustExpiredScraper
from scrapers.searchdrop_scraper import SearchDropScraper
from utils import backoff_delays, choose_random_proxy, load_proxies_from_env

LOG_DIR = Path("logs")
OUTPUT_DIR = Path("output")


def setup_logging() -> None:
    LOG_DIR.mkdir(exist_ok=True)
    handler = RotatingFileHandler(LOG_DIR / "pipeline.log", maxBytes=1_000_000, backupCount=5)
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s",
        handlers=[handler, logging.StreamHandler()],
    )


def normalize_results(results: List[Dict]) -> List[Dict]:
    seen = {}
    for item in results:
        domain = item.get("domain")
        if not domain:
            continue
        if domain in seen:
            continue
        seen[domain] = item
    return list(seen.values())


def fetch_from_scraper(scraper, proxy) -> List[Dict]:
    for delay in backoff_delays():
        try:
            if hasattr(scraper, "fetch"):
                return scraper.fetch(proxy=proxy)
        except Exception as exc:
            logging.warning("Scraper %s failed: %s. Retrying in %s seconds", scraper.source_name, exc, delay)
            import time

            time.sleep(delay)
    logging.error("Scraper %s failed after retries", scraper.source_name)
    return []


def run_pipeline() -> None:
    load_dotenv()
    db = DomainDB()
    session = requests.Session()
    proxies = load_proxies_from_env()

    scrapers = [
        ExpiredDomainsScraper(),
        DomfetchScraper(),
        JustExpiredScraper(),
        SearchDropScraper(),
        ExpiredDomainsListScraper(),
    ]

    raw_results: List[Dict] = []
    for scraper in scrapers:
        proxy = choose_random_proxy(proxies)
        raw_results.extend(fetch_from_scraper(scraper, proxy))

    normalized = normalize_results(raw_results)

    scored_results = []
    for item in normalized:
        domain = item["domain"]
        score_result = score_domain(domain, item)
        blacklisted, blacklist_status = check_blacklist(domain, session=session)
        item.update(
            {
                "score": score_result.score,
                "score_reason": score_result.reason,
                "blacklisted": blacklisted,
                "blacklist_status": blacklist_status,
            }
        )
        scored_results.append(item)

        db.upsert_domain(
            DomainRecord(
                domain=domain,
                source=item.get("source", "unknown"),
                checked_at=datetime.utcnow().isoformat(),
                expires_at=item.get("expires_at"),
                score=score_result.score,
                score_reason=score_result.reason,
                blacklisted=blacklisted,
                blacklist_status=blacklist_status,
                sent=False,
                last_notified_score=None,
            )
        )

    sorted_results = sorted(scored_results, key=lambda x: x["score"], reverse=True)

    max_results_env = int(float(os.getenv("MAX_RESULTS_PER_RUN", 20)))
    top_results = sorted_results[:max_results_env]

    db_sequence = db.get_next_sequence()
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M")
    OUTPUT_DIR.mkdir(exist_ok=True)
    csv_path = OUTPUT_DIR / f"results_{db_sequence}_{timestamp}.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(
            handle,
            fieldnames=[
                "domain",
                "source",
                "score",
                "score_reason",
                "blacklisted",
                "blacklist_status",
                "expires_at",
            ],
        )
        writer.writeheader()
        for item in top_results:
            writer.writerow(item)

    try:
        notifier = TelegramNotifier()
    except ValueError as exc:
        logging.error("Telegram notifier disabled: %s", exc)
        notifier = None

    sent_domain_scores: Dict[str, float] = {}
    for idx, item in enumerate(top_results, start=1):
        domain = item["domain"]
        score = item["score"]
        previous = db.was_sent(domain)
        score_delta = 0
        if previous and previous["last_notified_score"] is not None:
            score_delta = score - float(previous["last_notified_score"])
        should_send = not previous or not previous["sent"] or score_delta >= 10

        if notifier and should_send:
            message = (
                f"#{idx} <b>{domain}</b> (score {score})\n"
                f"Source: {item.get('source')}\n"
                f"Reason: {item.get('score_reason')}\n"
                f"Blacklist: {item.get('blacklist_status')}\n"
                f"CSV: {csv_path}"
            )
            notifier.send_message(message)
            sent_domain_scores[domain] = score

        if notifier and is_rare_domain(domain, score):
            notifier.send_message(f"RARE ⚡ <b>{domain}</b> (score {score})")

    if sent_domain_scores:
        db.mark_sent(sent_domain_scores)

    db.record_run_time()
    logging.info("Run complete. Saved CSV: %s", csv_path)


def main() -> None:
    setup_logging()
    parser = argparse.ArgumentParser(description="Domain Intelligence Automation Pipeline")
    parser.add_argument("--once", action="store_true", help="Run one cycle and exit")
    args = parser.parse_args()

    schedule_seconds = int(float(os.getenv("SCHEDULE_SECONDS", 7200)))

    if args.once:
        run_pipeline()
        return

    scheduler = BlockingScheduler()
    scheduler.add_job(run_pipeline, "interval", seconds=schedule_seconds, max_instances=1)
    logging.info("Scheduler started. Running every %s seconds", schedule_seconds)
    try:
        scheduler.start()
    except KeyboardInterrupt:
        logging.info("Scheduler stopped")


if __name__ == "__main__":
    main()
