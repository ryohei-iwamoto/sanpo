import { query, ensureTables } from "../../../../lib/db";
import { defaultCards } from "../../../../data/cards";

export async function POST(request) {
  await ensureTables();
  const { category } = await request.json();

  if (!defaultCards[category]) {
    return Response.json({ error: "invalid category" }, { status: 400 });
  }

  await query("DELETE FROM custom_cards WHERE category = $1", [category]);

  const items = defaultCards[category];
  for (let i = 0; i < items.length; i++) {
    await query(
      "INSERT INTO custom_cards (category, text, sort_order) VALUES ($1, $2, $3)",
      [category, items[i], i]
    );
  }

  const { rows } = await query(
    "SELECT id, text FROM custom_cards WHERE category = $1 ORDER BY sort_order",
    [category]
  );

  return Response.json(rows);
}
