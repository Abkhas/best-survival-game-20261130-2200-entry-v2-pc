// recipes.ts — the full 48-recipe crafting table in six categories.
// Tools 8 · Structures 10 · Food 8 · Traps 6 · Lantern & Bell 8 ·
// Clothing & Charms 8. Costs are drawn from the 12 materials.

export interface Recipe {
  name: string;
  cost: ReadonlyArray<readonly [string, number]>;
}

export interface RecipeCategory {
  name: string;
  recipes: Recipe[];
}

export const RECIPES: RecipeCategory[] = [
  {
    name: "Tools",
    recipes: [
      { name: "HAND AXE", cost: [["WOOD", 2], ["STONE", 1], ["FIBRE", 2]] },
      { name: "STONE PICK", cost: [["WOOD", 2], ["STONE", 2], ["FIBRE", 2]] },
      { name: "TROWEL", cost: [["IRON", 1], ["WOOD", 1]] },
      { name: "SKINNING KNIFE", cost: [["IRON", 2], ["BONE", 1]] },
      { name: "FISH SPEAR", cost: [["WOOD", 3], ["BONE", 2], ["FIBRE", 1]] },
      { name: "HERB SICKLE", cost: [["IRON", 2], ["WOOD", 1]] },
      { name: "SAP TAP", cost: [["WOOD", 2], ["STONE", 1]] },
      { name: "OIL JAR", cost: [["GLASS", 1], ["FIBRE", 1]] },
    ],
  },
  {
    name: "Structures",
    recipes: [
      { name: "SHELTER", cost: [["WOOD", 6], ["FIBRE", 4]] },
      { name: "CAMPFIRE", cost: [["STONE", 4], ["WOOD", 3]] },
      { name: "WOODPILE", cost: [["WOOD", 3]] },
      { name: "STORAGE CRATE", cost: [["WOOD", 4], ["IRON", 1]] },
      { name: "RAIN CATCH", cost: [["WOOD", 3], ["FIBRE", 2]] },
      { name: "DRYING RACK", cost: [["WOOD", 3], ["FIBRE", 2]] },
      { name: "BARRICADE", cost: [["WOOD", 5], ["STONE", 2]] },
      { name: "BIRD SCARECROW", cost: [["WOOD", 2], ["FEATHER", 3]] },
      { name: "HIDE TENT", cost: [["HIDE", 5], ["WOOD", 3]] },
      { name: "TANNING FRAME", cost: [["WOOD", 4], ["BONE", 2]] },
    ],
  },
  {
    name: "Food",
    recipes: [
      { name: "BERRY MASH", cost: [["BERRY", 3]] },
      { name: "ROAST FISH", cost: [["FISH", 1], ["WOOD", 1]] },
      { name: "HERB STEW", cost: [["HERB", 2], ["FISH", 1], ["BERRY", 1]] },
      { name: "PINE TEA", cost: [["HERB", 1], ["OIL", 1]] },
      { name: "DRIED BERRY", cost: [["BERRY", 2]] },
      { name: "BONE BROTH", cost: [["BONE", 2], ["HERB", 1]] },
      { name: "SMOKED HIDE RATION", cost: [["HIDE", 1], ["HERB", 1]] },
      { name: "OIL CAKES", cost: [["BERRY", 1], ["OIL", 1], ["FIBRE", 1]] },
    ],
  },
  {
    name: "Traps",
    recipes: [
      { name: "SNARE", cost: [["FIBRE", 3], ["WOOD", 1]] },
      { name: "DEADFALL", cost: [["STONE", 2], ["WOOD", 2]] },
      { name: "FISH WEIR", cost: [["WOOD", 4], ["STONE", 2]] },
      { name: "BIRD NET", cost: [["FIBRE", 4], ["FEATHER", 2]] },
      { name: "PIT LID", cost: [["WOOD", 3], ["STONE", 1]] },
      { name: "OIL SNARE", cost: [["FIBRE", 3], ["OIL", 2]] },
    ],
  },
  {
    name: "Lantern & Bell",
    recipes: [
      { name: "TORCH", cost: [["WOOD", 1], ["OIL", 1], ["FIBRE", 1]] },
      { name: "LANTERN", cost: [["IRON", 3], ["GLASS", 2], ["OIL", 1]] },
      { name: "BELL ROPE", cost: [["FIBRE", 6]] },
      { name: "BELL CLAPPER", cost: [["IRON", 2], ["BONE", 1]] },
      { name: "LAMP GLASS", cost: [["GLASS", 2], ["IRON", 1]] },
      { name: "WICK", cost: [["FIBRE", 2], ["OIL", 1]] },
      { name: "OIL RESERVE", cost: [["GLASS", 1], ["OIL", 3]] },
      { name: "SOUNDING POST", cost: [["WOOD", 3], ["STONE", 2]] },
    ],
  },
  {
    name: "Clothing & Charms",
    recipes: [
      { name: "HIDE CLOAK", cost: [["HIDE", 4], ["FIBRE", 2]] },
      { name: "WOLF PELT HOOD", cost: [["HIDE", 3], ["BONE", 1]] },
      { name: "FEATHER CHARM", cost: [["FEATHER", 3], ["FIBRE", 1]] },
      { name: "BONE TALISMAN", cost: [["BONE", 3], ["FIBRE", 1]] },
      { name: "IRON BUCKLE", cost: [["IRON", 2]] },
      { name: "FUR GLOVES", cost: [["HIDE", 2], ["FIBRE", 1]] },
      { name: "RAVEN CLOAK", cost: [["FEATHER", 4], ["HIDE", 2]] },
      { name: "ASH BAND", cost: [["HERB", 2], ["FIBRE", 1], ["OIL", 1]] },
    ],
  },
];

export const RECIPE_COUNTS = RECIPES.map((category) => ({
  name: category.name,
  count: category.recipes.length,
}));

export const TOTAL_RECIPES = RECIPES.reduce((sum, category) => sum + category.recipes.length, 0);

export const RECIPE_CATEGORY_NAMES = RECIPES.map((category) => category.name);
