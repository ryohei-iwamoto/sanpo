import { query, ensureTables } from "../../../lib/db";

export async function GET() {
  await ensureTables();
  const { rows } = await query(
    "SELECT id, date, place, mission, constraint_text, photo_url FROM history ORDER BY date DESC"
  );

  const entries = rows.map((r) => ({
    id: r.id,
    date: r.date,
    photo_url: r.photo_url,
    results: {
      ...(r.place && { place: r.place }),
      ...(r.mission && { mission: r.mission }),
      ...(r.constraint_text && { constraint: r.constraint_text }),
    },
  }));

  return Response.json(entries);
}

export async function POST(request) {
  await ensureTables();
  const { results, photo_url } = await request.json();

  if (!photo_url) {
    return Response.json({ error: "photo_url required" }, { status: 400 });
  }

  const { rows } = await query(
    `INSERT INTO history (place, mission, constraint_text, photo_url)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [results?.place || null, results?.mission || null, results?.constraint || null, photo_url]
  );

  return Response.json({ id: rows[0].id }, { status: 201 });
}
