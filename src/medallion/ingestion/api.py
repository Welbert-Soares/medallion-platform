"""Calling a JSON API and turning its response into records; Spark-free so it is testable."""

import hashlib
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable, Mapping
from typing import Any, Protocol

from medallion.controller.config.model import ApiSource
from medallion.ingestion.window import DateWindow


# Statuses that mean "slow down" or "try again later" rather than "this request is wrong".
RETRYABLE_STATUSES = frozenset({429, 502, 503, 504})


class HttpStatusError(Exception):
    def __init__(self, status: int, url: str, retry_after: float | None = None,
                 detail: str | None = None):
        self.status = status
        self.retry_after = retry_after  # seconds, from the Retry-After header
        message = f"HTTP {status} from {url}"
        if detail:  # the body: APIs say there why they refused
            message += f": {_reason(detail)}"
        super().__init__(message)


class HttpJson(Protocol):
    def get(self, url: str, params: Mapping[str, object], headers: Mapping[str, str]) -> Any:
        """Parsed JSON body; raises HttpStatusError on a non-2xx status."""
        ...


class UrllibHttpJson:
    def __init__(self, timeout: float = 120):
        self.timeout = timeout

    def get(self, url: str, params: Mapping[str, object], headers: Mapping[str, str]) -> Any:
        query = urllib.parse.urlencode({k: _param(v) for k, v in params.items()})
        request = urllib.request.Request(f"{url}?{query}", headers=dict(headers))
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                return json.load(response)
        except urllib.error.HTTPError as e:
            raise HttpStatusError(e.code, url, _seconds(e.headers.get("Retry-After")),
                                  _body_start(e)) from e


def get_with_retry(http: HttpJson, url: str, params: Mapping[str, object],
                   headers: Mapping[str, str], *, attempts: int = 4,
                   sleep: Callable[[float], None] = time.sleep) -> Any:
    """Retry a refused or overloaded call (429, 5xx gateway), waiting what the server asks in
    Retry-After or else 10 s, 20 s, 40 s; at most 120 s per wait. Other errors are raised."""
    for attempt in range(1, attempts + 1):
        try:
            return http.get(url, params, headers)
        except HttpStatusError as e:
            if e.status not in RETRYABLE_STATUSES or attempt == attempts:
                raise
            sleep(min(e.retry_after if e.retry_after is not None else 10 * 2 ** (attempt - 1),
                      120))
    raise AssertionError("unreachable")


def request_params(source: ApiSource, window: DateWindow | None) -> dict[str, object]:
    params: dict[str, object] = dict(source.params)
    if source.window and window:
        params[source.window.start_param] = window.start.strftime(source.window.date_format)
        params[source.window.end_param] = window.end.strftime(source.window.date_format)
    return params


def fetch_records(source: ApiSource, window: DateWindow | None, http: HttpJson) -> list[dict]:
    try:
        payload = get_with_retry(http, source.url, request_params(source, window),
                                 source.headers)
    except HttpStatusError as e:
        if e.status in source.no_data_http_codes:
            return []
        raise
    return flatten_response(payload, source.flatten_method, source.data_key)


def records_fingerprint(records: list[dict]) -> str:
    """Hash of a snapshot's records, independent of their order (SPARQL results have none)."""
    lines = sorted(json.dumps(r, sort_keys=True, ensure_ascii=False, default=str) for r in records)
    return f"sha256:{hashlib.sha256(chr(10).join(lines).encode()).hexdigest()}"


def flatten_response(payload: Any, method: str, data_key: str | None) -> list[dict]:
    if method == "sparql":  # every variable of head.vars, as text; unbound ones are None
        names = payload["head"]["vars"]
        return [{n: b[n]["value"] if n in b else None for n in names}
                for b in payload["results"]["bindings"]]
    data = payload[data_key] if data_key else payload
    if method == "zip_arrays":  # {"time": [...], "temp": [...]} → one record per position
        keys = list(data)
        return [dict(zip(keys, values)) for values in zip(*(data[k] for k in keys))]
    records = data if isinstance(data, list) else [data]
    if method == "json_normalize":
        return [_normalize(r) for r in records]
    return records


def _normalize(record: Mapping, prefix: str = "") -> dict:
    flat: dict = {}
    for key, value in record.items():
        name = f"{prefix}{key}"
        if isinstance(value, Mapping):
            flat.update(_normalize(value, f"{name}_"))
        else:
            flat[name] = value
    return flat


def _reason(body: str) -> str:
    """A short reason from an error body. A Java stack trace (Wikidata echoes the query, then
    the trace) is reduced to its root cause, the last 'Caused by:' or else the first exception."""
    causes = re.findall(r"Caused by: ([^\n]+)", body)
    exceptions = re.findall(r"\b((?:[a-z]\w*\.)+\w*(?:Exception|Error)\b[^\n]*)", body)
    found = causes[-1] if causes else exceptions[0] if exceptions else None
    text = " ".join((found or body).split())
    return text if len(text) <= 400 else text[:400] + " …"


def _seconds(value: str | None) -> float | None:
    try:
        return float(value) if value is not None else None
    except ValueError:  # an HTTP date instead of seconds
        return None


def _body_start(error: urllib.error.HTTPError) -> str | None:
    try:
        return error.read(65536).decode("utf-8", "replace") or None
    except Exception:
        return None


def _param(value: object) -> object:
    return str(value).lower() if isinstance(value, bool) else value
