"""Incremental date window of an API Ingestion."""

from dataclasses import dataclass
from datetime import date, timedelta

from medallion.controller.config.model import ApiWindow


@dataclass(frozen=True)
class DateWindow:
    start: date
    end: date


def resolve_window(window: ApiWindow, watermark: str | None, today: date) -> DateWindow | None:
    """Day after the Watermark minus the lookback (or the declared start date) up to today
    minus the lag; never before the declared start date.

    None when the window is empty, i.e. the Ingestion is already up to date.
    """
    if watermark:
        after = date.fromisoformat(watermark) + timedelta(days=1)
        start = max(after - timedelta(days=window.lookback_days), window.start_date)
    else:
        start = window.start_date
    end = today - timedelta(days=window.lag_days)
    return DateWindow(start, end) if start <= end else None
