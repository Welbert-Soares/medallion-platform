"""The API request built for a window (the old reader sent the Watermark in the wrong param)."""

from datetime import date

import pytest

from medallion.controller.config import ApiSource
from medallion.ingestion.api import (
    HttpStatusError,
    fetch_records,
    flatten_response,
    get_with_retry,
    records_fingerprint,
)
from medallion.ingestion.window import DateWindow


class FakeHttp:
    def __init__(self, payload):
        self.payload = payload
        self.calls: list[tuple[str, dict]] = []
        self.headers: list[dict] = []

    def get(self, url, params, headers):
        self.calls.append((url, dict(params)))
        self.headers.append(dict(headers))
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

    def get(self, url, params, headers):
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


SPARQL = ApiSource.model_validate({
    "type": "api", "url": "https://query.wikidata.org/sparql",
    "params": {"format": "json", "query": "SELECT ?pessoa ?morte WHERE { }"},
    "headers": {"User-Agent": "medallion-platform/1.0"},
    "flatten_method": "sparql", "fingerprint": True})
BINDINGS = {
    "head": {"vars": ["pessoa", "morte"]},
    "results": {"bindings": [
        {"pessoa": {"type": "uri", "value": "http://www.wikidata.org/entity/Q7251"},
         "morte": {"type": "literal", "value": "1954-06-07T00:00:00Z"}},
        {"pessoa": {"type": "uri", "value": "http://www.wikidata.org/entity/Q92741"}},
    ]},
}


def test_sparql_bindings_become_records_with_every_variable_as_text():
    http = FakeHttp(BINDINGS)

    records = fetch_records(SPARQL, None, http)

    assert records == [
        {"pessoa": "http://www.wikidata.org/entity/Q7251", "morte": "1954-06-07T00:00:00Z"},
        {"pessoa": "http://www.wikidata.org/entity/Q92741", "morte": None},
    ]
    assert http.calls[0][1] == dict(SPARQL.params)


def test_declared_headers_are_sent():
    http = FakeHttp(BINDINGS)

    fetch_records(SPARQL, None, http)

    assert http.headers == [{"User-Agent": "medallion-platform/1.0"}]


def test_fingerprint_ignores_record_order_but_not_content():
    a, b = {"x": "1"}, {"x": "2"}

    assert records_fingerprint([a, b]) == records_fingerprint([b, a])
    assert records_fingerprint([a, b]) != records_fingerprint([a, {"x": "3"}])
    assert records_fingerprint([a]).startswith("sha256:")


def test_fingerprint_cannot_be_combined_with_a_window():
    with pytest.raises(ValueError, match="fingerprint"):
        ApiSource.model_validate({**SGS.model_dump(), "fingerprint": True})


def test_sparql_takes_no_data_key():
    with pytest.raises(ValueError, match="data_key"):
        ApiSource.model_validate({**SPARQL.model_dump(), "data_key": "results"})


class FlakyHttp:
    """Refuses the first calls with the given errors, then answers."""

    def __init__(self, *errors):
        self.errors = list(errors)
        self.calls = 0

    def get(self, url, params, headers):
        self.calls += 1
        if self.errors:
            raise self.errors.pop(0)
        return {"ok": True}


def test_a_refused_call_is_retried_after_the_wait_the_server_asks():
    waits: list[float] = []
    http = FlakyHttp(HttpStatusError(429, "u", retry_after=30), HttpStatusError(503, "u"))

    assert get_with_retry(http, "u", {}, {}, sleep=waits.append) == {"ok": True}
    assert (http.calls, waits) == (3, [30, 20])


def test_retries_give_up_after_the_last_attempt():
    waits: list[float] = []
    http = FlakyHttp(*(HttpStatusError(429, "u", retry_after=999) for _ in range(4)))

    with pytest.raises(HttpStatusError):
        get_with_retry(http, "u", {}, {}, attempts=4, sleep=waits.append)
    assert (http.calls, waits) == (4, [120, 120, 120])


def test_a_client_error_is_not_retried():
    http = FlakyHttp(HttpStatusError(400, "u"))

    with pytest.raises(HttpStatusError):
        get_with_retry(http, "u", {}, {}, sleep=lambda s: None)
    assert http.calls == 1


def test_the_refusal_reason_is_part_of_the_error():
    error = HttpStatusError(429, "https://query.wikidata.org/sparql",
                            detail="Too many requests.\n Please comply with the User-Agent policy")

    assert str(error) == ("HTTP 429 from https://query.wikidata.org/sparql: Too many requests. "
                          "Please comply with the User-Agent policy")


def test_a_java_stack_trace_is_reduced_to_its_root_cause():
    body = ("SPARQL-QUERY: queryStr=SELECT ?x WHERE { }\n"
            "java.util.concurrent.ExecutionException: java.lang.RuntimeException: wrapped\n"
            "\tat com.bigdata.rdf.sail.webapp.QueryServlet.doSparqlQuery(QueryServlet.java:653)\n"
            "Caused by: com.bigdata.bop.engine.QueryTimeoutException: Query deadline is expired.\n"
            "\tat org.eclipse.jetty.util.thread.QueuedThreadPool.runJob(QueuedThreadPool.java:765)\n")

    assert str(HttpStatusError(500, "u", detail=body)) == (
        "HTTP 500 from u: com.bigdata.bop.engine.QueryTimeoutException: Query deadline is expired.")


def test_a_long_reason_is_cut():
    assert len(str(HttpStatusError(500, "u", detail="x" * 5000))) < 450
