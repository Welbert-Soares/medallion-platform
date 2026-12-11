"""Calling a JSON API and turning its response into records; Spark-free so it is testable."""

import hashlib
import json
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Mapping
from typing import Any, Protocol

from medallion.controller.config.model import ApiSource
from medallion.ingestion.window import DateWindow


class HttpStatusError(Exception):
    def __init__(self, status: int, url: str):
        self.status = status
        super().__init__(f"HTTP {status} from {url}")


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
            raise HttpStatusError(e.code, url) from e


def request_params(source: ApiSource, window: DateWindow | None) -> dict[str, object]:
    params: dict[str, object] = dict(source.params)
    if source.window and window:
        params[source.window.start_param] = window.start.strftime(source.window.date_format)
        params[source.window.end_param] = window.end.strftime(source.window.date_format)
    return params


def fetch_records(source: ApiSource, window: DateWindow | None, http: HttpJson) -> list[dict]:
    try:
        payload = http.get(source.url, request_params(source, window), source.headers)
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


def _param(value: object) -> object:
    return str(value).lower() if isinstance(value, bool) else value
