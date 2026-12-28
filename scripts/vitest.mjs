/**
 * Starts Vitest from the project directory with an uppercase drive letter.
 *
 * On Windows a shell can report the directory as d:\... (VS Code terminals often
 * do). Vitest then loads two copies of itself and every test file fails before
 * any test runs. Arguments pass through: npm test -- tests/unit/formatters.test.ts
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const upperDrive = (path) => path.replace(/^[a-z]:/, (drive) => drive.toUpperCase());

const cwd = upperDrive(process.cwd());
const vitest = upperDrive(fileURLToPath(new URL("../node_modules/vitest/vitest.mjs", import.meta.url)));
const result = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(result.status ?? 1);
