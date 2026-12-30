import { neon } from "@neondatabase/serverless";

export function getProducts() {
  // NOTE: NEON_DATABASE_URL belongs to the separate authentication database.
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing DATABASE_URL");
  const sql = neon(url);
  return sql`SELECT id, name FROM products ORDER BY id ASC`;
}
