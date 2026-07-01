import "dotenv/config";
import { promises as fs } from "node:fs";
import path from "node:path";

async function ensureSqliteFile() {
  const databaseUrl = process.env.DATABASE_URL || "file:./prisma/dev.db";
  if (!databaseUrl.startsWith("file:")) return;

  let sqlitePath = databaseUrl.replace(/^file:/, "");
  if (!path.isAbsolute(sqlitePath)) {
    sqlitePath = path.resolve(process.cwd(), sqlitePath);
  }

  await fs.mkdir(path.dirname(sqlitePath), { recursive: true });

  try {
    await fs.access(sqlitePath);
  } catch {
    await fs.writeFile(sqlitePath, "");
  }
}

ensureSqliteFile().catch((error) => {
  console.error(error);
  process.exit(1);
});
