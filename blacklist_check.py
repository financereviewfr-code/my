import os
from typing import Dict, Optional, Tuple

import requests


def check_blacklist(domain: str, session: Optional[requests.Session] = None) -> Tuple[Optional[bool], str]:
    safe_browsing_key = os.getenv("SAFE_BROWSING_API_KEY")
    vt_key = os.getenv("VIRUSTOTAL_API_KEY")
    if not safe_browsing_key and not vt_key:
        return None, "unchecked"

    http = session or requests.Session()

    if safe_browsing_key:
        try:
            response = http.post(
                f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={safe_browsing_key}",
                json={
                    "client": {"clientId": "domain-intel", "clientVersion": "1.0"},
                    "threatInfo": {
                        "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING"],
                        "platformTypes": ["ANY_PLATFORM"],
                        "threatEntryTypes": ["URL"],
                        "threatEntries": [{"url": f"http://{domain}"}, {"url": f"https://{domain}"}],
                    },
                },
                timeout=15,
            )
            response.raise_for_status()
            data = response.json()
            if data.get("matches"):
                return True, "safe_browsing"
        except requests.RequestException:
            pass

    if vt_key:
        try:
            response = http.get(
                f"https://www.virustotal.com/api/v3/domains/{domain}",
                headers={"x-apikey": vt_key},
                timeout=15,
            )
            if response.status_code == 200:
                data = response.json()
                stats = data.get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                malicious = stats.get("malicious", 0)
                if malicious:
                    return True, "virustotal"
            return False, "virustotal"
        except requests.RequestException:
            pass

    return None, "unchecked"
