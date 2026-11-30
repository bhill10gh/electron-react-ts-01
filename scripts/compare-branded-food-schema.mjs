import fs from "node:fs";

const jsonPath =
  "C:\\Barry Hill\\Code\\FoodInfo\\FoodData_Central_branded_food_json_2026-10-29.json";
const schemaPath =
  "C:\\Barry Hill\\Code\\FoodInfo\\FoodData_Central_branded_food_json_2026-10-29.schema.json";

function collectKeyPaths(val, prefix = "", out = new Set()) {
  if (val === null || val === undefined) return out;
  if (Array.isArray(val)) {
    if (val.length > 0) collectKeyPaths(val[0], `${prefix}[]`, out);
    return out;
  }
  if (typeof val === "object") {
    for (const [k, v] of Object.entries(val)) {
      const path = prefix ? `${prefix}.${k}` : k;
      out.add(path);
      collectKeyPaths(v, path, out);
    }
  }
  return out;
}

function pathsFromSchema(schema, prefix = "") {
  const out = new Set();
  if (!schema || typeof schema !== "object") return out;
  if (schema.type === "object" && schema.properties) {
    for (const [k, v] of Object.entries(schema.properties)) {
      const path = prefix ? `${prefix}.${k}` : k;
      out.add(path);
      pathsFromSchema(v, path, out);
    }
  } else if (schema.type === "array" && schema.items) {
    pathsFromSchema(schema.items, `${prefix}[]`, out);
  }
  return out;
}

function extractNthRecord(text, n) {
  let pos = 0;
  for (let found = 0; found <= n; ) {
    const idx = text.indexOf('{"foodClass"', pos);
    if (idx < 0) return null;
    let depth = 0;
    let started = false;
    let end = -1;
    for (let i = idx; i < text.length; i++) {
      const c = text[i];
      if (c === "{") {
        depth++;
        started = true;
      } else if (c === "}") {
        depth--;
        if (started && depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end < 0) return null;
    if (found === n) return JSON.parse(text.slice(idx, end));
    found++;
    pos = end;
  }
  return null;
}

const schemaDoc = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
const schemaPaths = pathsFromSchema(
  schemaDoc.properties?.BrandedFoods?.items ?? {},
);
schemaPaths.add("BrandedFoods");

const fileSize = fs.statSync(jsonPath).size;
const offsets = [0, Math.floor(fileSize * 0.25), Math.floor(fileSize * 0.5)];

const allDataPaths = new Set();
const topLevelKeys = new Set();
let recordsParsed = 0;

for (const offset of offsets) {
  const fd = fs.openSync(jsonPath, "r");
  const buf = Buffer.alloc(6 * 1024 * 1024);
  const n = fs.readSync(fd, buf, 0, buf.length, Math.max(0, offset - 1024));
  fs.closeSync(fd);
  const text = buf.toString("utf8", 0, n);

  for (let i = 0; i < 3; i++) {
    try {
      const rec = extractNthRecord(text, i);
      if (!rec) break;
      recordsParsed++;
      for (const k of Object.keys(rec)) topLevelKeys.add(k);
      for (const p of collectKeyPaths(rec)) allDataPaths.add(p);
    } catch {
      break;
    }
  }
}

const missingFromSchema = [...allDataPaths].filter((p) => !schemaPaths.has(p));
const extraInSchema = [...schemaPaths].filter(
  (p) => !p.startsWith("BrandedFoods") && !allDataPaths.has(p.replace(/^BrandedFoods\./, "")),
);

console.log(
  JSON.stringify(
    {
      schemaFile: schemaPath,
      dataFileSizeBytes: fileSize,
      schemaInferredFrom: "first BrandedFoods record only",
      recordsSampledAcrossFile: recordsParsed,
      uniqueTopLevelKeysInSample: [...topLevelKeys].sort(),
      uniquePathsInSampleCount: allDataPaths.size,
      schemaPathCount: schemaPaths.size,
      pathsInDataButNotInSchema: missingFromSchema.sort(),
      pathsInSchemaButNotInSampledData: extraInSchema
        .map((p) => p.replace(/^BrandedFoods\./, ""))
        .filter(Boolean)
        .sort(),
      sameAsWholeFile:
        missingFromSchema.length === 0
          ? "unknown (only sampled; schema matches samples)"
          : "no — sampled records expose fields not in schema",
    },
    null,
    2,
  ),
);