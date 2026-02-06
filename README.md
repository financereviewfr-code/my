# Domain Intelligence Automation Pipeline

A local, modular Python project that collects expired/deleted domains every 2 hours, scores them, checks optional blacklists, saves CSV snapshots, and sends Telegram notifications. It is designed to run on Linux/Mac/Windows with Python 3.10+.

> ⚠️ **Compliance note**: This project is for legitimate research and monitoring. Respect each data source's terms of service, rate limits, and robots policies. Do not attempt to bypass access controls unlawfully.

## Features
- Modular scrapers (Playwright + requests/BeautifulSoup) with easy extensibility.
- Proxy rotation (HTTP/HTTPS/SOCKS5) + user-agent rotation.
- SQLite database for de-duplication and notification tracking.
- Scoring engine with transparent reasons.
- Optional blacklist checks (Google Safe Browsing / VirusTotal).
- Telegram alerts (including rare domain alerts).
- CSV output on every run.
- Logging with rotation.

## Quick Start

### 1) Install requirements
```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
playwright install
```

### 2) Configure environment variables
Copy the example file and fill in your values:
```bash
cp .env.example .env
```

Required:
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

Optional:
- `EXPIREDDOM_USER` and `EXPIREDDOM_PASS` (for expireddomains.net login)
- `PROXIES` (CSV list)
- `SAFE_BROWSING_API_KEY`
- `VIRUSTOTAL_API_KEY`
- `ENABLE_WHOIS` (set to `true` to enable WHOIS age checks)
- `SCHEDULE_SECONDS`
- `MAX_RESULTS_PER_RUN`

### 3) Run once
```bash
python main.py --once
```

### 4) Run continuously (every `SCHEDULE_SECONDS`)
```bash
python main.py
```

## Proxy Setup
Provide proxies via `PROXIES` as a comma-separated list:
```
PROXIES=http://user:pass@host:port,http://host:port,socks5://host:port
```

For lower block rates, residential proxies are recommended. Providers you can evaluate:
- BrightData (reliable, pricey)
- Oxylabs
- Smartproxy
- StormProxies (budget testing)

Free proxies are typically unreliable and can increase bans.

## ExpiredDomains.net Login (Playwright)
The scraper uses Playwright to log into `expireddomains.net` with a secondary account. Make sure:
- Your account is active and login works via the browser.
- `EXPIREDDOM_USER` and `EXPIREDDOM_PASS` are set in `.env`.
- Playwright browsers are installed (`playwright install`).
The scraper uses human-like waits and randomized user-agents to reduce blocking.

## How Scoring Works
Scoring is explained per domain. The default model:
- +20 for `.com`
- +25 for high-value keywords (crypto, ai, insurance, health, legal, forex)
- +15 for length ≤ 12
- -0.5 × length penalty
- +0.2 per backlink over 10 (if provided)
- +10 for domain age ≥ 5 years (if `python-whois` can fetch creation date)

## Blacklist Checks
If `SAFE_BROWSING_API_KEY` or `VIRUSTOTAL_API_KEY` is present, the pipeline checks domains and annotates their blacklist status. If keys are not present, the status will be `unchecked`.

## Output
Each run writes a CSV file to `output/`:
```
results_<sequence>_<YYYYMMDD_HHMM>.csv
```

Logs are written to `logs/pipeline.log` with rotation enabled.

## Adding a New Scraper
1. Create a new module under `scrapers/`, for example `my_source_scraper.py`.
2. Implement a class with a `fetch(self, proxy=None) -> List[Dict]` method and `source_name` field.
3. Return items with at least `domain` and `source`.
4. Register the scraper in `main.py` (add to the `scrapers` list).

Template:
```python
from typing import Dict, List
import requests

from utils import get_random_user_agent, jitter_sleep, requests_proxy_dict

class MySourceScraper:
    source_name = "example.com"
    url = "https://example.com"

    def fetch(self, proxy=None) -> List[Dict]:
        headers = {"User-Agent": get_random_user_agent()}
        response = requests.get(self.url, headers=headers, proxies=requests_proxy_dict(proxy), timeout=20)
        response.raise_for_status()
        # parse domains...
        jitter_sleep()
        return [{"domain": "example.com", "source": self.source_name}]
```

## Running as a Background Service
### Option A: Cron (Linux/Mac)
```
0 */2 * * * cd /path/to/project && /path/to/.venv/bin/python main.py --once
```

### Option B: Systemd (Linux)
Create a service file pointing to `python main.py` and enable it with `systemctl`.

### Option C: Windows Task Scheduler
Schedule `python main.py --once` every 2 hours.

## Anti-Block Tips
- Keep `SCHEDULE_SECONDS` ≥ 7200 for production.
- Add random delays (built-in via `jitter_sleep`).
- Limit requests per minute.
- Prefer residential proxies.

## Testing
```bash
pytest
```
