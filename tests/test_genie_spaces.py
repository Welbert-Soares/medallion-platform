"""Genie Agents declared in the bundle: their JSON follows the rules the Genie API enforces.

The API only reports these on deploy, after the merge, so they are checked here first.
"""

import json
import re
from pathlib import Path

import pytest
import yaml

REPO_ROOT = Path(__file__).resolve().parents[1]
RESOURCES = yaml.safe_load((REPO_ROOT / "databricks.yml").read_text())["resources"]
SPACES = RESOURCES["genie_spaces"]
APP = RESOURCES["apps"]["app_indicadores_bcb"]
APP_DIR = REPO_ROOT / "apps" / "indicadores-bcb"
# The two identities that run the same app: inside Databricks Apps and on the public site (Vercel).
APP_SP = "a40207e3-dd4c-4acf-8e48-dfd0413052e6"
SITE_SP = "16a27c15-82a8-4bdb-8ee8-42b8ac58f1f2"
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


def dbt_select_grants() -> dict[str, set[str]]:
    """Principals each dbt mart grants SELECT to, by `catalog.schema.table`."""
    grants = {}
    for yml in (REPO_ROOT / "dbt" / "models").glob("*/*/marts/*.yml"):
        layer, system = yml.parts[-4], yml.parts[-3]
        for model in yaml.safe_load(yml.read_text())["models"]:
            table = f"medallion_{layer}.{system}.{model['name'].split('__', 1)[1]}"
            grants[table] = set(model.get("config", {}).get("grants", {}).get("select", []))
    return grants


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


@pytest.mark.parametrize("key", sorted(SPACES))
def test_app_and_public_site_can_run_the_agent(key):
    permissions = {p["service_principal_name"]: p["level"] for p in SPACES[key]["permissions"]}
    app_spaces = {r["genie_space"]["space_id"]: r["genie_space"]["permission"]
                  for r in APP["resources"] if "genie_space" in r}

    assert permissions == {APP_SP: "CAN_RUN", SITE_SP: "CAN_RUN"}
    assert app_spaces[f"${{resources.genie_spaces.{key}.id}}"] == "CAN_RUN"


@pytest.mark.parametrize("key", sorted(SPACES))
def test_app_and_public_site_can_read_the_tables_of_the_agent(key):
    """Genie queries as whoever asks, so both identities need SELECT. dbt revokes the undeclared
    ones on every Run, so the app is listed there too, besides its own resources."""
    tables = {t["identifier"] for t in load(key)["data_sources"]["tables"]}
    app_tables = {r["uc_securable"]["securable_full_name"] for r in APP["resources"]
                  if r.get("uc_securable", {}).get("permission") == "SELECT"}

    assert tables <= app_tables
    assert {t: dbt_select_grants()[t] for t in tables} == {t: {APP_SP, SITE_SP} for t in tables}


def test_no_table_before_silver_is_open_to_the_app_or_the_public_site():
    early = {t for t, principals in dbt_select_grants().items()
             if principals and t.startswith(("medallion_raw.", "medallion_bronze."))}
    early |= {r["uc_securable"]["securable_full_name"] for r in APP["resources"]
              if r.get("uc_securable", {}).get("securable_full_name", "").startswith(
                  ("medallion_raw.", "medallion_bronze."))}

    assert early == set()


def test_every_agent_of_the_app_gets_its_space_from_an_app_resource():
    """lib/cadastro.ts names an environment variable per agent; app.yaml fills it from a resource."""
    wanted = re.findall(r'espacoEnv: "(\w+)"', (APP_DIR / "lib" / "cadastro.ts").read_text())
    env = {e["name"]: e.get("valueFrom")
           for e in yaml.safe_load((APP_DIR / "app.yaml").read_text())["env"]}
    spaces = {r["name"] for r in APP["resources"] if "genie_space" in r}

    assert len(wanted) == len(set(wanted)) == len(SPACES)
    assert {env.get(name) for name in wanted} == spaces
