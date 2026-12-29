import { runMigrations } from "@mustafaaldhaifi/auth-server/migrate";

try {
  await runMigrations();
} catch (error) {
  console.error("Migration failed", error.message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]"));
  process.exitCode = 1;
}
