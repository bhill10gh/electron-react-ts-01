import fs from "node:fs";

const foods = JSON.parse(
  fs.readFileSync(
    "C:\\Barry Hill\\Code\\FoodInfo\\FoodData_Central_foundation_food_json_2026-10-29.json",
    "utf8",
  ),
).FoundationFoods;

const f = foods.find((x) => x.foodPortions?.length && x.inputFoods?.length) ?? foods[0];

console.log("foodPortions[0]:", JSON.stringify(f.foodPortions?.[0], null, 2));
console.log("inputFoods[0]:", JSON.stringify(f.inputFoods?.[0], null, 2));
console.log(
  "nutrientConversionFactors[0]:",
  JSON.stringify(f.nutrientConversionFactors?.[0], null, 2),
);
console.log("foodAttributes[0]:", JSON.stringify(f.foodAttributes?.[0], null, 2));