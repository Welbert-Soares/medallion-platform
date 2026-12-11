"""The API request built for a window (the old reader sent the Watermark in the wrong param)."""

from datetime import date

import pytest

from medallion.controller.config import ApiSource
from medallion.ingestion.api import HttpStatusError, fetch_records, flatten_response
from medallion.ingestion.window import DateWindow


class FakeHttp:
    def __init__(self, payload):
        self.payload = payload
        self.calls: list[tuple[str, dict]] = []

    def get(self, url, params):
        self.calls.append((url, dict(params)))
        return self.payload


ARCHIVE = ApiSource.model_validate({
    "type": "api", "url": "https://archive-api.open-meteo.com/v1/archive",
    "params": {"latitude": -23.5505, "longitude": -46.6333,
               "hourly": "temperature_2m,precipitation", "timezone": "America/Sao_Paulo"},
    "flatten_method": "zip_arrays", "data_key": "hourly",
    "window": {"start_param": "start_date", "end_param": "end_date",
               "start_date": "2026-01-01", "lag_days": 5}})
HOURLY = {"hourly": {"time": ["2026-09-27T00:00", "2026-09-27T01:00"],
                     "temperature_2m": [15.1, 14.8], "precipitation": [0.0, 0.2]}}


def test_window_is_sent_in_the_declared_params_with_the_static_params():
    http = FakeHttp(HOURLY)

    fetch_records(ARCHIVE, DateWindow(date(2026, 9, 21), date(2026, 9, 28)), http)

    assert http.calls == [("https://archive-api.open-meteo.com/v1/archive", {
        "latitude": -23.5505, "longitude": -46.6333, "hourly": "temperature_2m,precipitation",
        "timezone": "America/Sao_Paulo", "start_date": "2026-09-21", "end_date": "2026-09-28"})]


def test_snapshot_sends_only_the_static_params():
    snapshot = ApiSource.model_validate({**ARCHIVE.model_dump(), "window": None})
    http = FakeHttp(HOURLY)

    fetch_records(snapshot, None, http)

    assert http.calls[0][1] == dict(ARCHIVE.params)


def test_zip_arrays_turns_parallel_arrays_into_records():
    records = fetch_records(ARCHIVE, DateWindow(date(2026, 9, 27), date(2026, 9, 27)),
                            FakeHttp(HOURLY))

    assert records == [
        {"time": "2026-09-27T00:00", "temperature_2m": 15.1, "precipitation": 0.0},
        {"time": "2026-09-27T01:00", "temperature_2m": 14.8, "precipitation": 0.2},
    ]


@pytest.mark.parametrize(("payload", "method", "key", "expected"), [
    ({"items": [{"a": 1}, {"a": 2}]}, "default", "items", [{"a": 1}, {"a": 2}]),
    ({"a": 1}, "default", None, [{"a": 1}]),
    ([{"a": {"b": 1, "c": {"d": 2}}}], "json_normalize", None, [{"a_b": 1, "a_c_d": 2}]),
    ({"hourly": {"time": []}}, "zip_arrays", "hourly", []),
])
def test_flatten_methods(payload, method, key, expected):
    assert flatten_response(payload, method, key) == expected


# ── BCB SGS: dd/MM/yyyy dates, and an empty window answered with HTTP 404 ──────

SGS = ApiSource.model_validate({
    "type": "api", "url": "https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados",
    "params": {"formato": "json"}, "no_data_http_codes": [404],
    "window": {"start_param": "dataInicial", "end_param": "dataFinal",
               "date_format": "%d/%m/%Y", "start_date": "2020-01-01"}})


class FailingHttp:
    def __init__(self, status):
        self.status = status

    def get(self, url, params):
        raise HttpStatusError(self.status, url)


def test_window_dates_follow_the_declared_format():
    http = FakeHttp([{"data": "01/12/2026", "valor": "5.5686"}])

    records = fetch_records(SGS, DateWindow(date(2026, 12, 1), date(2026, 12, 5)), http)

    assert http.calls[0][1] == {"formato": "json", "dataInicial": "01/12/2026",
                                "dataFinal": "05/12/2026"}
    assert records == [{"data": "01/12/2026", "valor": "5.5686"}]


def test_declared_no_data_code_reads_as_no_records():
    window = DateWindow(date(2026, 12, 5), date(2026, 12, 6))

    assert fetch_records(SGS, window, FailingHttp(404)) == []


def test_other_http_errors_still_fail():
    window = DateWindow(date(2026, 12, 5), date(2026, 12, 6))

    with pytest.raises(HttpStatusError):
        fetch_records(SGS, window, FailingHttp(500))
    with pytest.raises(HttpStatusError):
        fetch_records(ARCHIVE, window, FailingHttp(404))  # 404 not declared there
