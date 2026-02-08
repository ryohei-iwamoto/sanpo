import { query, ensureTables } from "../../../../lib/db";

export async function DELETE(_request, { params }) {
  await ensureTables();
  const { id } = await params;

  // カテゴリ内に最低1件残す
  const { rows: card } = await query(
    "SELECT category FROM custom_cards WHERE id = $1",
    [id]
  );
  if (card.length === 0) {
    return Response.json({ error: "not found" }, { status: 404 });
  }

  const { rows: countRows } = await query(
    "SELECT COUNT(*) AS cnt FROM custom_cards WHERE category = $1",
    [card[0].category]
  );
  if (Number(countRows[0].cnt) <= 1) {
    return Response.json({ error: "最低1件は必要です" }, { status: 400 });
  }

  await query("DELETE FROM custom_cards WHERE id = $1", [id]);
  return Response.json({ ok: true });
}
