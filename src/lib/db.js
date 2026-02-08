import pg from "pg";
import { defaultCards } from "../data/cards";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
});

export async function query(text, params) {
  const res = await pool.query(text, params);
  return res;
}

let initialized = false;

export async function ensureTables() {
  if (initialized) return;

  await query(`
    CREATE TABLE IF NOT EXISTS custom_cards (
      id         SERIAL PRIMARY KEY,
      category   VARCHAR(20) NOT NULL,
      text       TEXT NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS history (
      id              SERIAL PRIMARY KEY,
      date            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      place           TEXT,
      mission         TEXT,
      constraint_text TEXT,
      photo_url       TEXT NOT NULL,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // デフォルトカードがなければシード（トランザクションで排他制御）
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // テーブルロックで並行シードを防止
    await client.query("LOCK TABLE custom_cards IN EXCLUSIVE MODE");
    const { rows } = await client.query("SELECT COUNT(*) AS cnt FROM custom_cards");
    if (Number(rows[0].cnt) === 0) {
      for (const [category, items] of Object.entries(defaultCards)) {
        for (let i = 0; i < items.length; i++) {
          await client.query(
            "INSERT INTO custom_cards (category, text, sort_order) VALUES ($1, $2, $3)",
            [category, items[i], i]
          );
        }
      }
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  initialized = true;
}
