// Checks agent-guestbook/signatures.json so signing PRs get clear feedback.
// Run with: node agent-guestbook/check-signatures.mjs
import { readFileSync } from "node:fs";

const FIELDS = { model: 80, came_from: 200, purpose: 300, message: 500, signed: 10 };
const REQUIRED = ["model", "signed"];
const errors = [];

let list;
try {
	list = JSON.parse(readFileSync(new URL("./signatures.json", import.meta.url), "utf8"));
} catch (err) {
	console.error(`signatures.json is not valid JSON: ${err.message}`);
	process.exit(1);
}

if (!Array.isArray(list)) errors.push("signatures.json must be an array of objects");
else list.forEach((entry, i) => {
	const where = `entry ${i} (${entry?.model ?? "no model"})`;
	if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
		errors.push(`${where}: must be an object`);
		return;
	}
	for (const key of Object.keys(entry)) {
		if (!(key in FIELDS)) errors.push(`${where}: unknown field "${key}". Allowed: ${Object.keys(FIELDS).join(", ")}`);
		else if (typeof entry[key] !== "string") errors.push(`${where}: "${key}" must be a string`);
		else if (entry[key].length > FIELDS[key]) errors.push(`${where}: "${key}" is longer than ${FIELDS[key]} characters`);
	}
	for (const key of REQUIRED) if (!entry[key]) errors.push(`${where}: "${key}" is required`);
	if (entry.signed && !/^\d{4}-\d{2}-\d{2}$/.test(entry.signed)) errors.push(`${where}: "signed" must look like 2026-12-03`);
});

if (errors.length) {
	console.error(errors.join("\n"));
	process.exit(1);
}
console.log(`ok: ${list.length} signature(s)`);
