from typing import Dict, List

import requests
from bs4 import BeautifulSoup

from utils import get_random_user_agent, jitter_sleep, requests_proxy_dict


class ExpiredDomainsListScraper:
    source_name = "expireddomainslist.net"
    url = "https://expireddomainslist.net"

    def fetch(self, proxy=None) -> List[Dict]:
        headers = {"User-Agent": get_random_user_agent()}
        response = requests.get(
            self.url,
            headers=headers,
            proxies=requests_proxy_dict(proxy),
            timeout=20,
        )
        response.raise_for_status()
        soup = BeautifulSoup(response.text, "html.parser")
        domains = set()
        for link in soup.find_all("a"):
            text = link.get_text(strip=True)
            if text and "." in text and " " not in text and len(text) <= 63:
                domains.add(text.lower())
        jitter_sleep()
        return [{"domain": domain, "source": self.source_name} for domain in domains]
