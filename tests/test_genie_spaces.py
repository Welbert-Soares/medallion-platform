"""Genie Agents declared in the bundle: their JSON follows the rules the Genie API enforces.

The API only reports these on deploy, after the merge, so they are checked here first.
"""

import json
import re
from pathlib import Path

import pytest
import yaml

REPO_ROOT = Path(__file__).resolve().parents[1]
SPACES = yaml.safe_load((REPO_ROOT / "databricks.yml").read_text())["resources"]["genie_spaces"]
HEX_ID = re.compile(r"^[0-9a-f]{32}$")


def load(key: str) -> dict:
    return json.loads((REPO_ROOT / SPACES[key]["file_path"]).read_text())


def dbt_relations() -> set[str]:
    """`catalog.schema.table` of every dbt mart, from the folder layout and naming (ADR 0006)."""
    relations = set()
    for sql in (REPO_ROOT / "dbt" / "models").glob("*/*/marts/*.sql"):
        layer, system = sql.parts[-4], sql.parts[-3]
        relations.add(f"medallion_{layer}.{system}.{sql.stem.split('__', 1)[1]}")
    return relations


@pytest.mark.parametrize("key", sorted(SPACES))
def test_ids_are_unique_hex_and_sorted(key):
    space = load(key)
    instructions = space.get("instructions", {})
    snippets = instructions.get("sql_snippets", {})
    id_lists = {
        "sample_questions": space.get("config", {}).get("sample_questions", []),
        "text_instructions": instructions.get("text_instructions", []),
        "example_question_sqls": instructions.get("example_question_sqls", []),
        "join_specs": instructions.get("join_specs", []),
        **{f"sql_snippets.{k}": v for k, v in snippets.items()},
        "benchmarks": space.get("benchmarks", {}).get("questions", []),
    }
    for name, items in id_lists.items():
        ids = [i["id"] for i in items]
        assert all(HEX_ID.match(i) for i in ids), name
        assert ids == sorted(ids), f"{name} must be sorted by id"

    questions = [i["id"] for n in ("sample_questions", "benchmarks") for i in id_lists[n]]
    assert len(questions) == len(set(questions))
    others = [i["id"] for n, items in id_lists.items()
              if n not in ("sample_questions", "benchmarks") for i in items]
    assert len(others) == len(set(others))
    assert len(id_lists["text_instructions"]) <= 1


@pytest.mark.parametrize("key", sorted(SPACES))
def test_tables_are_dbt_marts_with_sorted_columns(key):
    tables = load(key)["data_sources"]["tables"]
    identifiers = [t["identifier"] for t in tables]

    assert identifiers == sorted(identifiers)
    assert set(identifiers) <= dbt_relations()
    for table in tables:
        columns = [c["column_name"] for c in table.get("column_configs", [])]
        assert columns == sorted(columns), table["identifier"]


@pytest.mark.parametrize("key", sorted(SPACES))
def test_text_fields_are_arrays(key):
    space = load(key)
    for item in space["instructions"].get("example_question_sqls", []):
        assert isinstance(item["question"], list) and isinstance(item["sql"], list)
    for item in space["instructions"].get("text_instructions", []):
        assert isinstance(item["content"], list)
        assert sum(map(len, item["content"])) < 2000
