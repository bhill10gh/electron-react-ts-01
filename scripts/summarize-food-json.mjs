import fs from "node:fs";

const foundation = JSON.parse(
  fs.readFileSync(
    "C:\\Barry Hill\\Code\\FoodInfo\\FoodData_Central_foundation_food_json_2026-10-29.json",
    "utf8",
  ),
).FoundationFoods[0];

const fd = fs.openSync(
  "C:\\Barry Hill\\Code\\FoodInfo\\FoodData_Central_branded_food_json_2026-10-29.json",
  "r",
);
const buf = Buffer.alloc(512 * 1024);
fs.readSync(fd, buf, 0, buf.length, 0);
fs.closeSync(fd);
const text = buf.toString("utf8");
const idx = text.indexOf('{"foodClass"');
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
const branded = JSON.parse(text.slice(idx, end));

console.log(JSON.stringify({ branded, foundation }, null, 2));