import { databricks } from "./databricks";

// Statement Execution API on the app's SQL warehouse (resource "sql-warehouse" in app.yaml).

type Column = { name: string; type_name: string };
export type StatementResponse = {
  statement_id: string;
  status: { state: string; error?: { message?: string } };
  manifest?: { schema: { columns: Column[] }; truncated?: boolean; total_row_count?: number };
  result?: { data_array?: (string | null)[][] };
};

export type Row = Record<string, string | number | null>;

export const num = (v: Row[string]) => (v === null ? null : Number(v));
export const str = (v: Row[string]) => (v === null ? null : String(v));

const NUMERIC = new Set(["DECIMAL", "DOUBLE", "FLOAT", "INT", "BIGINT", "SMALLINT", "TINYINT", "LONG", "SHORT", "BYTE"]);

/** Turns a JSON_ARRAY result into objects, parsing numeric columns. */
export function toRows(statement: StatementResponse): { columns: Column[]; rows: Row[] } {
  const columns = statement.manifest?.schema.columns ?? [];
  const rows = (statement.result?.data_array ?? []).map((values) => {
    const row: Row = {};
    columns.forEach((col, i) => {
      const v = values[i];
      row[col.name] = v === null || v === undefined ? null : NUMERIC.has(col.type_name) ? Number(v) : v;
    });
    return row;
  });
  return { columns, rows };
}

export async function query(statement: string): Promise<Row[]> {
  const warehouseId = process.env.DATABRICKS_WAREHOUSE_ID;
  if (!warehouseId) throw new Error("DATABRICKS_WAREHOUSE_ID não configurado");

  let res = await databricks<StatementResponse>("/api/2.0/sql/statements", {
    method: "POST",
    body: { warehouse_id: warehouseId, statement, wait_timeout: "30s", on_wait_timeout: "CONTINUE" },
  });
  // A cold serverless warehouse can take longer than the 30 s wait: keep polling.
  const deadline = Date.now() + 120_000;
  while ((res.status.state === "PENDING" || res.status.state === "RUNNING") && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2000));
    res = await databricks<StatementResponse>(`/api/2.0/sql/statements/${res.statement_id}`);
  }
  if (res.status.state !== "SUCCEEDED") {
    throw new Error(`Consulta ${res.status.state}: ${res.status.error?.message ?? "sem detalhes"}`);
  }
  return toRows(res).rows;
}
