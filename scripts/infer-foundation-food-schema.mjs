import fs from "node:fs";

const filePath =
  process.argv[2] ??
  "C:\\Barry Hill\\Code\\FoodInfo\\FoodData_Central_foundation_food_json_2026-10-29.json";

function inferSchema(val) {
  if (val === null) return { type: "null" };
  if (Array.isArray(val)) {
    const items = val.length ? inferSchema(val[0]) : { type: "unknown" };
    return { type: "array", items };
  }
  if (typeof val === "object") {
    const properties = {};
    for (const [k, v] of Object.entries(val)) {
      properties[k] = inferSchema(v);
    }
    return { type: "object", properties };
  }
  return { type: typeof val };
}

const fd = fs.openSync(filePath, "r");
const buf = Buffer.alloc(8 * 1024 * 1024);
const n = fs.readSync(fd, buf, 0, buf.length, 0);
fs.closeSync(fd);

const acc = buf.toString("utf8", 0, n);
const marker = '{"foodClass"';
const idx = acc.indexOf(marker);
if (idx < 0) {
  console.error("Could not find first FoundationFood record.");
  process.exit(1);
}

let depth = 0;
let started = false;
let end = -1;
for (let i = idx; i < acc.length; i++) {
  const c = acc[i];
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

if (end < 0) {
  console.error("Could not parse first complete record (increase read buffer).");
  process.exit(1);
}

const first = JSON.parse(acc.slice(idx, end));
const schema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "FoodData Central Foundation Foods JSON (2026-10-29)",
  description:
    "Inferred from the first record in FoodData_Central_foundation_food_json_2026-10-29.json. Root is an object with a FoundationFoods array.",
  type: "object",
  required: ["FoundationFoods"],
  properties: {
    FoundationFoods: {
      type: "array",
      items: inferSchema(first),
    },
  },
};

const outPath =
  process.argv[3] ??
  "C:\\Barry Hill\\Code\\FoodInfo\\FoodData_Central_foundation_food_json_2026-10-29.schema.json";

fs.writeFileSync(outPath, JSON.stringify(schema, null, 2), "utf8");

console.log("Wrote schema to:", outPath);
console.log("Root array key: FoundationFoods");
console.log("Top-level record fields:", Object.keys(first).sort().join(", "));