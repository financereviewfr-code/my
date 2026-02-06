import sqlite3
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Dict, Iterable, Optional

DB_PATH = Path("data.db")


@dataclass
class DomainRecord:
    domain: str
    source: str
    checked_at: str
    expires_at: Optional[str]
    score: float
    score_reason: str
    blacklisted: Optional[bool]
    blacklist_status: str
    sent: bool
    last_notified_score: Optional[float]


class DomainDB:
    def __init__(self, db_path: Path = DB_PATH) -> None:
        self.db_path = db_path
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS domains (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    domain TEXT UNIQUE,
                    source TEXT,
                    checked_at TEXT,
                    expires_at TEXT,
                    score REAL,
                    score_reason TEXT,
                    blacklisted INTEGER,
                    blacklist_status TEXT,
                    sent INTEGER DEFAULT 0,
                    last_notified_score REAL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS meta (
                    key TEXT PRIMARY KEY,
                    value TEXT
                )
                """
            )

    def get_next_sequence(self) -> int:
        with self._connect() as conn:
            row = conn.execute("SELECT value FROM meta WHERE key = 'sequence'").fetchone()
            if row is None:
                conn.execute("INSERT INTO meta (key, value) VALUES ('sequence', '1')")
                return 1
            current = int(row["value"])
            next_value = current + 1
            conn.execute(
                "UPDATE meta SET value = ? WHERE key = 'sequence'", (str(next_value),)
            )
            return next_value

    def upsert_domain(self, record: DomainRecord) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO domains (
                    domain, source, checked_at, expires_at, score, score_reason,
                    blacklisted, blacklist_status, sent, last_notified_score
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(domain) DO UPDATE SET
                    source = excluded.source,
                    checked_at = excluded.checked_at,
                    expires_at = excluded.expires_at,
                    score = excluded.score,
                    score_reason = excluded.score_reason,
                    blacklisted = excluded.blacklisted,
                    blacklist_status = excluded.blacklist_status
                """,
                (
                    record.domain,
                    record.source,
                    record.checked_at,
                    record.expires_at,
                    record.score,
                    record.score_reason,
                    None if record.blacklisted is None else int(record.blacklisted),
                    record.blacklist_status,
                    int(record.sent),
                    record.last_notified_score,
                ),
            )

    def mark_sent(self, domain_scores: Dict[str, float]) -> None:
        if not domain_scores:
            return
        with self._connect() as conn:
            conn.executemany(
                "UPDATE domains SET sent = 1, last_notified_score = ? WHERE domain = ?",
                [(score, domain) for domain, score in domain_scores.items()],
            )

    def was_sent(self, domain: str) -> Optional[sqlite3.Row]:
        with self._connect() as conn:
            return conn.execute(
                "SELECT sent, last_notified_score FROM domains WHERE domain = ?",
                (domain,),
            ).fetchone()

    def record_run_time(self) -> str:
        now = datetime.utcnow().isoformat()
        with self._connect() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO meta (key, value) VALUES ('last_run', ?)",
                (now,),
            )
        return now
