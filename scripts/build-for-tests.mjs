/** Builds with the local API whatever .env says: the browser tests must never reach a shared one. */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const next = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const env = { ...process.env, NEXT_PUBLIC_API_URL: "http://localhost:4000/api/v1", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" };
process.exit(spawnSync(process.execPath, [next, "build"], { env, stdio: "inherit" }).status ?? 1);
