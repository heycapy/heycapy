import { existsSync } from "node:fs";
import path from "node:path";

// capy's modules open the database on import, evals never read or write it
process.env.DATABASE_URL = "file::memory:";

// The model under test is the one AI_PROVIDER, AI_MODEL, AI_API_KEY and OLLAMA_URL name, as for the app
for (const name of [".env.local", ".env"]) {
  const file = path.join(import.meta.dirname, "..", name);
  if (existsSync(file)) process.loadEnvFile(file);
}
