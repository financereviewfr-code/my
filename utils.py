import os
import random
import time
from dataclasses import dataclass
from typing import Iterable, List, Optional

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_2_1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.5993.70 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 12_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.5993.70 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/117.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 11_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/117.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_4) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Safari/605.1.15",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:115.0) Gecko/20100101 Firefox/115.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 13.1; rv:109.0) Gecko/20100101 Firefox/109.0",
    "Mozilla/5.0 (X11; Linux x86_64; rv:118.0) Gecko/20100101 Firefox/118.0",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edg/119.0.0.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36",
]


@dataclass
class ProxyConfig:
    raw: str
    scheme: str


def _parse_proxy(proxy: str) -> ProxyConfig:
    proxy = proxy.strip()
    scheme = "http"
    if proxy.startswith("socks5://"):
        scheme = "socks5"
    elif proxy.startswith("https://"):
        scheme = "https"
    elif proxy.startswith("http://"):
        scheme = "http"
    return ProxyConfig(raw=proxy, scheme=scheme)


def load_proxies_from_env() -> List[ProxyConfig]:
    raw = os.getenv("PROXIES", "").strip()
    if not raw:
        return []
    entries = [item.strip() for item in raw.split(",") if item.strip()]
    return [_parse_proxy(item) for item in entries]


def choose_random_proxy(proxies: List[ProxyConfig]) -> Optional[ProxyConfig]:
    if not proxies:
        return None
    return random.choice(proxies)


def get_random_user_agent() -> str:
    return random.choice(USER_AGENTS)


def jitter_sleep(min_seconds: float = 0.8, max_seconds: float = 2.4) -> None:
    time.sleep(random.uniform(min_seconds, max_seconds))


def requests_proxy_dict(proxy: Optional[ProxyConfig]) -> Optional[dict]:
    if not proxy:
        return None
    return {"http": proxy.raw, "https": proxy.raw}


def backoff_delays(base: float = 1.5, factor: float = 2.0, retries: int = 3) -> Iterable[float]:
    delay = base
    for _ in range(retries):
        yield delay
        delay *= factor
