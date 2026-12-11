"""`SourceReader` adapters."""

import hashlib
import re

from pyspark.sql import DataFrame, SparkSession
from pyspark.sql.types import StringType, StructField, StructType

from medallion.controller.config.model import ApiSource, CsvSource, Ingestion
from medallion.ingestion.api import HttpJson, UrllibHttpJson, fetch_records, records_fingerprint
from medallion.ingestion.run import ReadResult
from medallion.ingestion.window import DateWindow


def normalize_column_names(df: DataFrame) -> DataFrame:
    """Lowercase column names and replace non-alphanumeric characters with underscores."""
    for col in df.columns:
        clean = re.sub(r"_+", "_", re.sub(r"[^a-z0-9]", "_", col.lower().strip())).strip("_")
        if clean != col:
            df = df.withColumnRenamed(col, clean)
    return df


def file_fingerprint(path: str) -> str:
    """Content hash, so re-uploading an identical file does not reload it."""
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            digest.update(chunk)
    return f"sha256:{digest.hexdigest()}"


class CsvReader:
    def __init__(self, spark: SparkSession):
        self.spark = spark

    def fingerprint(self, ingestion: Ingestion) -> str | None:
        return file_fingerprint(self._source(ingestion).path)

    def read(self, ingestion: Ingestion, watermark: str | None, window: DateWindow | None
             ) -> ReadResult:
        source = self._source(ingestion)
        df = (self.spark.read
              .option("delimiter", source.delimiter)
              .option("header", str(source.header).lower())
              .option("inferSchema", "true")
              .csv(source.path))
        df = normalize_column_names(df)
        return ReadResult(df, df.count())

    @staticmethod
    def _source(ingestion: Ingestion) -> CsvSource:
        if not isinstance(ingestion.source, CsvSource):
            raise TypeError(f"{ingestion.name} is not a csv ingestion")
        return ingestion.source


class ApiReader:
    def __init__(self, spark: SparkSession, http: HttpJson | None = None):
        self.spark = spark
        self.http = http or UrllibHttpJson()
        # A fingerprinted snapshot is fetched once, for its fingerprint, and read from here.
        self._fetched: dict[str, list[dict]] = {}

    def fingerprint(self, ingestion: Ingestion) -> str | None:
        source = self._source(ingestion)
        if not source.fingerprint:
            return None
        records = self._fetched[ingestion.name] = fetch_records(source, None, self.http)
        return records_fingerprint(records)

    def read(self, ingestion: Ingestion, watermark: str | None, window: DateWindow | None
             ) -> ReadResult:
        source = self._source(ingestion)
        records = self._fetched.pop(ingestion.name, None)
        if records is None:
            records = fetch_records(source, window, self.http)
        if not records:
            return ReadResult(None, 0)
        # SPARQL values are all text, and a variable unbound in every row cannot be inferred.
        schema = (StructType([StructField(k, StringType()) for k in records[0]])
                  if source.flatten_method == "sparql" else None)
        df = self.spark.createDataFrame(records, schema=schema)
        return ReadResult(normalize_column_names(df), len(records))

    @staticmethod
    def _source(ingestion: Ingestion) -> ApiSource:
        if not isinstance(ingestion.source, ApiSource):
            raise TypeError(f"{ingestion.name} is not an api ingestion")
        return ingestion.source
