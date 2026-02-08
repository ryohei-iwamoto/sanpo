import { query, ensureTables } from "../../../../lib/db";
import { del } from "@vercel/blob";

export async function DELETE(_request, { params }) {
  await ensureTables();
  const { id } = await params;

  const { rows } = await query(
    "SELECT photo_url FROM history WHERE id = $1",
    [id]
  );

  if (rows.length === 0) {
    return Response.json({ error: "not found" }, { status: 404 });
  }

  // Blob からも削除
  if (rows[0].photo_url) {
    try {
      await del(rows[0].photo_url);
    } catch {
      // Blob 削除失敗は無視（URLが無効な場合など）
    }
  }

  await query("DELETE FROM history WHERE id = $1", [id]);
  return Response.json({ ok: true });
}
