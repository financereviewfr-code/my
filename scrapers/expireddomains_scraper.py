import os
from typing import Dict, List

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

from utils import get_random_user_agent, jitter_sleep


class ExpiredDomainsScraper:
    source_name = "expireddomains.net"
    login_url = "https://member.expireddomains.net/login/"
    target_url = "https://member.expireddomains.net/domains/combinedexpired/"

    def fetch(self, proxy=None) -> List[Dict]:
        username = os.getenv("EXPIREDDOM_USER")
        password = os.getenv("EXPIREDDOM_PASS")
        if not username or not password:
            raise ValueError("EXPIREDDOM_USER and EXPIREDDOM_PASS are required for expireddomains.net")

        launch_args = {"headless": True}
        if proxy:
            launch_args["proxy"] = {"server": proxy.raw}

        domains = set()
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(**launch_args)
            context = browser.new_context(user_agent=get_random_user_agent())
            page = context.new_page()
            page.goto(self.login_url, wait_until="domcontentloaded")
            page.fill("input[name='login']", username)
            page.fill("input[name='password']", password)
            page.click("button[type='submit']")
            page.wait_for_load_state("networkidle")
            jitter_sleep(1.0, 2.5)
            page.goto(self.target_url, wait_until="domcontentloaded")
            page.wait_for_timeout(1500)
            html = page.content()
            soup = BeautifulSoup(html, "html.parser")
            for cell in soup.select("table tr td"):
                text = cell.get_text(strip=True)
                if text and "." in text and " " not in text and len(text) <= 63:
                    domains.add(text.lower())
            context.close()
            browser.close()

        return [{"domain": domain, "source": self.source_name} for domain in domains]
