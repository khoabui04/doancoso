import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Create .env from .env.example and set MySQL connection string.",
  );
}

export const pool = createPool(process.env.DATABASE_URL);
export const db = drizzle(pool, { schema, mode: "default" });

const compatibilityStatements = [
  "ALTER TABLE users MODIFY COLUMN avatar_url MEDIUMTEXT NULL",
  "ALTER TABLE doctors MODIFY COLUMN avatar_url MEDIUMTEXT NULL",
  "ALTER TABLE pets MODIFY COLUMN image_url MEDIUMTEXT NULL",
];

export async function ensureDatabaseCompatibility(): Promise<void> {
  for (const statement of compatibilityStatements) {
    try {
      await pool.query(statement);
    } catch (error: any) {
      const code = error?.code as string | undefined;
      if (code === "ER_NO_SUCH_TABLE" || code === "ER_PARSE_ERROR") {
        continue;
      }
      console.warn(`[db-compat] Failed to apply statement: ${statement}`);
      console.warn(error?.message || error);
    }
  }
}
