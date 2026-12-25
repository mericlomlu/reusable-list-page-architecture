import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPOSITORY_ROOT } from "../repository.ts";
import { renderSchema, SCHEMA_PATH } from "./schema.ts";

const target = path.join(REPOSITORY_ROOT, SCHEMA_PATH);
mkdirSync(path.dirname(target), { recursive: true });
writeFileSync(target, await renderSchema());
process.stdout.write(`Wrote ${SCHEMA_PATH}\n`);
