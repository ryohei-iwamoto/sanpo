import { query, ensureTables } from "../../../lib/db";

export async function GET() {
  await ensureTables();
  const { rows } = await query(
    "SELECT id, category, text FROM custom_cards ORDER BY category, sort_order"
  );

  const cards = { place: [], mission: [], constraint: [] };
  for (const row of rows) {
    if (cards[row.category]) {
      cards[row.category].push({ id: row.id, text: row.text });
    }
  }
  return Response.json(cards);
}

export async function POST(request) {
  await ensureTables();
  const { category, text } = await request.json();

  if (!category || !text?.trim()) {
    return Response.json({ error: "category and text required" }, { status: 400 });
  }

  const { rows: maxRows } = await query(
    "SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM custom_cards WHERE category = $1",
    [category]
  );
  const nextOrder = maxRows[0].next_order;

  const { rows } = await query(
    "INSERT INTO custom_cards (category, text, sort_order) VALUES ($1, $2, $3) RETURNING id, text",
    [category, text.trim(), nextOrder]
  );

  return Response.json(rows[0], { status: 201 });
}
