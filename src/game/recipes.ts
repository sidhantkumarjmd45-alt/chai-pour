export type RecipeCategory = 'tea' | 'coffee' | 'milk' | 'iced' | 'special';
export type RecipeRarity = 'classic' | 'signature' | 'royal';
export type RecipeGarnish =
  | 'cinnamon'
  | 'foam'
  | 'drizzle'
  | 'saffron'
  | 'mint'
  | 'rose'
  | 'berry'
  | 'boba'
  | 'citrus'
  | 'beans'
  | 'star_anise'
  | 'gold_leaf';

export type RecipeId =
  | 'masala_chai'
  | 'steamed_milk'
  | 'caramel_latte'
  | 'mango_lassi'
  | 'iced_matcha'
  | 'rose_lassi'
  | 'berry_fizz'
  | 'taro_milk_tea'
  | 'peach_iced_tea'
  | 'cardamom_coffee'
  | 'honey_golden_milk'
  | 'royal_saffron_chai'
  | 'kashmiri_kahwa'
  | 'vietnamese_iced_coffee'
  | 'boba_milk_tea'
  | 'saffron_badam_milk'
  | 'espresso_tonic'
  | 'thai_iced_tea'
  | 'dalgona_coffee'
  | 'turkish_coffee'
  | 'horchata'
  | 'lavender_latte'
  | 'hibiscus_cooler'
  | 'yuzu_lemonade'
  | 'hojicha_latte'
  | 'moroccan_mint_tea'
  | 'cortado'
  | 'flat_white'
  | 'cold_brew'
  | 'affogato'
  | 'chai_frappe'
  | 'lychee_rose_tea'
  | 'passionfruit_tea'
  | 'cucumber_mint_fizz'
  | 'butterfly_pea_tea'
  | 'strawberry_matcha'
  | 'black_sesame_latte'
  | 'osmanthus_oolong'
  | 'jasmine_milk_tea'
  | 'ginger_lemon_tea'
  | 'tulsi_honey_tea'
  | 'kesar_pista_lassi'
  | 'filter_kaapi'
  | 'cortadito'
  | 'spanish_latte'
  | 'matcha_lemonade'
  | 'pink_guava_juice'
  | 'watermelon_basil'
  | 'almond_mocha'
  | 'coconut_cold_brew'
  | 'maple_cinnamon_latte'
  | 'spiced_apple_cider'
  | 'salted_caramel_macchiato'
  | 'velvet_hot_cocoa';

export interface RecipeDef {
  id: RecipeId;
  unlockLevel: number;
  rarity: RecipeRarity;
  category: RecipeCategory;
  topColor: string;
  midColor: string;
  botColor: string;
  foamColor: string;
  accentColor: string;
  garnish: RecipeGarnish;
  iced: boolean;
}

/** 54 unique global cafe & tea drinks unlocked across Levels 1 to 500+ */
export const RECIPE_CATALOG: RecipeDef[] = [
  { id: 'masala_chai', unlockLevel: 1, rarity: 'classic', category: 'tea', topColor: '#E59F52', midColor: '#C46D29', botColor: '#8B4214', foamColor: '#FDE8C8', accentColor: '#6B2F0C', garnish: 'cinnamon', iced: false },
  { id: 'steamed_milk', unlockLevel: 2, rarity: 'classic', category: 'milk', topColor: '#FFFDF9', midColor: '#F3E9D8', botColor: '#DECDB2', foamColor: '#FFFFFF', accentColor: '#B89A72', garnish: 'foam', iced: false },
  { id: 'caramel_latte', unlockLevel: 3, rarity: 'classic', category: 'coffee', topColor: '#F5E4CA', midColor: '#B8723B', botColor: '#4A2512', foamColor: '#FFF6E6', accentColor: '#D98526', garnish: 'drizzle', iced: false },
  { id: 'mango_lassi', unlockLevel: 4, rarity: 'classic', category: 'iced', topColor: '#FFE06E', midColor: '#F5A623', botColor: '#D17A08', foamColor: '#FFF5CC', accentColor: '#E04B24', garnish: 'saffron', iced: true },
  { id: 'iced_matcha', unlockLevel: 6, rarity: 'signature', category: 'iced', topColor: '#8CBF58', midColor: '#5B8A30', botColor: '#F3E9D4', foamColor: '#E6F5CE', accentColor: '#365C18', garnish: 'mint', iced: true },
  { id: 'boba_milk_tea', unlockLevel: 8, rarity: 'signature', category: 'milk', topColor: '#E6BE94', midColor: '#B88456', botColor: '#7A4F2C', foamColor: '#FFF3E2', accentColor: '#29171E', garnish: 'boba', iced: true },
  { id: 'rose_lassi', unlockLevel: 10, rarity: 'signature', category: 'milk', topColor: '#F8A8C1', midColor: '#E57498', botColor: '#C4456E', foamColor: '#FFF0F5', accentColor: '#A81F4A', garnish: 'rose', iced: true },
  { id: 'kashmiri_kahwa', unlockLevel: 12, rarity: 'royal', category: 'tea', topColor: '#F6CC6B', midColor: '#D49428', botColor: '#915211', foamColor: '#FFF3CF', accentColor: '#C92A2A', garnish: 'saffron', iced: false },
  { id: 'vietnamese_iced_coffee', unlockLevel: 14, rarity: 'signature', category: 'coffee', topColor: '#6B3E26', midColor: '#4A2413', botColor: '#F3E6CE', foamColor: '#FFF6E4', accentColor: '#2E1409', garnish: 'beans', iced: true },
  { id: 'berry_fizz', unlockLevel: 16, rarity: 'signature', category: 'iced', topColor: '#EE6D86', midColor: '#B82C4C', botColor: '#6D1128', foamColor: '#FFE0E8', accentColor: '#4C0D1E', garnish: 'berry', iced: true },
  { id: 'saffron_badam_milk', unlockLevel: 18, rarity: 'royal', category: 'milk', topColor: '#FFE285', midColor: '#F0BC4F', botColor: '#C98C22', foamColor: '#FFF9DF', accentColor: '#D9480F', garnish: 'saffron', iced: false },
  { id: 'espresso_tonic', unlockLevel: 20, rarity: 'signature', category: 'coffee', topColor: '#4E2A18', midColor: '#A8744A', botColor: '#F4F1E1', foamColor: '#EADBC8', accentColor: '#FFAA1D', garnish: 'citrus', iced: true },
  { id: 'taro_milk_tea', unlockLevel: 22, rarity: 'signature', category: 'milk', topColor: '#D7C1ED', midColor: '#9A74C4', botColor: '#613E8A', foamColor: '#F5ECFD', accentColor: '#2B182E', garnish: 'boba', iced: true },
  { id: 'thai_iced_tea', unlockLevel: 24, rarity: 'signature', category: 'iced', topColor: '#F79D4C', midColor: '#D9641A', botColor: '#8E350B', foamColor: '#FFF3E4', accentColor: '#6B2F0C', garnish: 'star_anise', iced: true },
  { id: 'peach_iced_tea', unlockLevel: 26, rarity: 'classic', category: 'tea', topColor: '#FFD1AA', midColor: '#EE8856', botColor: '#B54A24', foamColor: '#FFF0DF', accentColor: '#FF9E1F', garnish: 'citrus', iced: true },
  { id: 'dalgona_coffee', unlockLevel: 28, rarity: 'signature', category: 'coffee', topColor: '#C88D55', midColor: '#9C6234', botColor: '#F6EEE1', foamColor: '#E8B884', accentColor: '#5B3418', garnish: 'foam', iced: true },
  { id: 'cardamom_coffee', unlockLevel: 30, rarity: 'royal', category: 'coffee', topColor: '#8F5D40', midColor: '#56311D', botColor: '#2B150A', foamColor: '#D8AC82', accentColor: '#77A857', garnish: 'beans', iced: false },
  { id: 'turkish_coffee', unlockLevel: 33, rarity: 'royal', category: 'coffee', topColor: '#6E4229', midColor: '#3C1F12', botColor: '#1E0E07', foamColor: '#C79B74', accentColor: '#FFD166', garnish: 'beans', iced: false },
  { id: 'honey_golden_milk', unlockLevel: 36, rarity: 'royal', category: 'special', topColor: '#FFE480', midColor: '#E5A22E', botColor: '#B56E12', foamColor: '#FFF8D6', accentColor: '#6B3410', garnish: 'star_anise', iced: false },
  { id: 'horchata', unlockLevel: 39, rarity: 'classic', category: 'milk', topColor: '#F7EFE1', midColor: '#E5D3B8', botColor: '#C7AC87', foamColor: '#FFFFFF', accentColor: '#8A441F', garnish: 'cinnamon', iced: true },
  { id: 'royal_saffron_chai', unlockLevel: 42, rarity: 'royal', category: 'special', topColor: '#F7B955', midColor: '#D47B24', botColor: '#7A3010', foamColor: '#FFEAB5', accentColor: '#FFD166', garnish: 'gold_leaf', iced: false },
  { id: 'lavender_latte', unlockLevel: 45, rarity: 'signature', category: 'milk', topColor: '#E4D2F5', midColor: '#B794D9', botColor: '#F7EFE3', foamColor: '#FAF5FF', accentColor: '#7A4AA8', garnish: 'foam', iced: false },
  { id: 'hibiscus_cooler', unlockLevel: 48, rarity: 'signature', category: 'iced', topColor: '#EE5D75', midColor: '#C4234A', botColor: '#7D1030', foamColor: '#FFD6DF', accentColor: '#FF85A1', garnish: 'rose', iced: true },
  { id: 'yuzu_lemonade', unlockLevel: 52, rarity: 'classic', category: 'iced', topColor: '#FFF29C', midColor: '#F5CE3E', botColor: '#D49E15', foamColor: '#FFFCE0', accentColor: '#FF9E1F', garnish: 'citrus', iced: true },
  { id: 'hojicha_latte', unlockLevel: 56, rarity: 'signature', category: 'tea', topColor: '#B98C66', midColor: '#8A5D3B', botColor: '#59361F', foamColor: '#F5E5D0', accentColor: '#3E2211', garnish: 'foam', iced: false },
  { id: 'moroccan_mint_tea', unlockLevel: 60, rarity: 'classic', category: 'tea', topColor: '#D4DE7A', midColor: '#9FB043', botColor: '#697822', foamColor: '#F4F7CE', accentColor: '#4A7C2F', garnish: 'mint', iced: false },
  { id: 'cortado', unlockLevel: 65, rarity: 'classic', category: 'coffee', topColor: '#A87450', midColor: '#6E4026', botColor: '#3F2010', foamColor: '#EFE1CF', accentColor: '#2B1408', garnish: 'beans', iced: false },
  { id: 'flat_white', unlockLevel: 70, rarity: 'classic', category: 'coffee', topColor: '#EBDAC3', midColor: '#BD8A5E', botColor: '#734525', foamColor: '#FFF9F0', accentColor: '#522C15', garnish: 'foam', iced: false },
  { id: 'cold_brew', unlockLevel: 75, rarity: 'classic', category: 'coffee', topColor: '#6B4229', midColor: '#422414', botColor: '#1E0E06', foamColor: '#D9B89A', accentColor: '#2E160A', garnish: 'citrus', iced: true },
  { id: 'affogato', unlockLevel: 80, rarity: 'royal', category: 'special', topColor: '#FFF6E0', midColor: '#E6C291', botColor: '#4A2411', foamColor: '#FFFFFF', accentColor: '#C48036', garnish: 'drizzle', iced: false },
  { id: 'chai_frappe', unlockLevel: 86, rarity: 'signature', category: 'iced', topColor: '#E8B37D', midColor: '#C2793E', botColor: '#7D4119', foamColor: '#FFF4E3', accentColor: '#6B2F0C', garnish: 'cinnamon', iced: true },
  { id: 'lychee_rose_tea', unlockLevel: 92, rarity: 'signature', category: 'tea', topColor: '#FAD2DF', midColor: '#EA9AB2', botColor: '#C45B7A', foamColor: '#FFF5F8', accentColor: '#D6336C', garnish: 'rose', iced: true },
  { id: 'passionfruit_tea', unlockLevel: 98, rarity: 'signature', category: 'iced', topColor: '#FFE066', midColor: '#F59F00', botColor: '#C96800', foamColor: '#FFF4CC', accentColor: '#5C2B04', garnish: 'citrus', iced: true },
  { id: 'cucumber_mint_fizz', unlockLevel: 105, rarity: 'classic', category: 'iced', topColor: '#C9F0CE', midColor: '#7AC486', botColor: '#3E874B', foamColor: '#F0FFF2', accentColor: '#2B6E36', garnish: 'mint', iced: true },
  { id: 'butterfly_pea_tea', unlockLevel: 112, rarity: 'royal', category: 'special', topColor: '#91B4F5', midColor: '#5B6BE0', botColor: '#6D3FA8', foamColor: '#E8EFFF', accentColor: '#D8B4FE', garnish: 'gold_leaf', iced: true },
  { id: 'strawberry_matcha', unlockLevel: 120, rarity: 'royal', category: 'special', topColor: '#8CBF58', midColor: '#F4F0E1', botColor: '#E35B78', foamColor: '#E6F5CE', accentColor: '#C2255C', garnish: 'berry', iced: true },
  { id: 'black_sesame_latte', unlockLevel: 130, rarity: 'signature', category: 'milk', topColor: '#C8C5BE', midColor: '#7D7973', botColor: '#3A3734', foamColor: '#F5F3EF', accentColor: '#1E1D1B', garnish: 'foam', iced: false },
  { id: 'osmanthus_oolong', unlockLevel: 140, rarity: 'signature', category: 'tea', topColor: '#F7D783', midColor: '#D6A13C', botColor: '#9E6A14', foamColor: '#FFF7DB', accentColor: '#F59F00', garnish: 'gold_leaf', iced: false },
  { id: 'jasmine_milk_tea', unlockLevel: 150, rarity: 'classic', category: 'tea', topColor: '#F2E5C9', midColor: '#D4B888', botColor: '#A18254', foamColor: '#FFFBF0', accentColor: '#7A5E35', garnish: 'boba', iced: true },
  { id: 'ginger_lemon_tea', unlockLevel: 162, rarity: 'classic', category: 'tea', topColor: '#FFE58F', midColor: '#E3AC3B', botColor: '#AB7114', foamColor: '#FFF9DE', accentColor: '#F59F00', garnish: 'citrus', iced: false },
  { id: 'tulsi_honey_tea', unlockLevel: 175, rarity: 'classic', category: 'tea', topColor: '#CDE08B', midColor: '#95B04D', botColor: '#5B7024', foamColor: '#F4FAD9', accentColor: '#3D5E1E', garnish: 'mint', iced: false },
  { id: 'kesar_pista_lassi', unlockLevel: 190, rarity: 'royal', category: 'milk', topColor: '#CFE6A8', midColor: '#9FC76B', botColor: '#EBBF4B', foamColor: '#F4FBE4', accentColor: '#D9480F', garnish: 'saffron', iced: true },
  { id: 'filter_kaapi', unlockLevel: 205, rarity: 'signature', category: 'coffee', topColor: '#B57B4C', midColor: '#784422', botColor: '#3A1C0B', foamColor: '#F5E4CE', accentColor: '#2B1306', garnish: 'foam', iced: false },
  { id: 'cortadito', unlockLevel: 220, rarity: 'classic', category: 'coffee', topColor: '#D49E6E', midColor: '#8C5129', botColor: '#45210E', foamColor: '#FBF0DF', accentColor: '#301407', garnish: 'beans', iced: false },
  { id: 'spanish_latte', unlockLevel: 238, rarity: 'signature', category: 'coffee', topColor: '#F2E0C4', midColor: '#C4844D', botColor: '#6E3B19', foamColor: '#FFF9EE', accentColor: '#D98526', garnish: 'drizzle', iced: true },
  { id: 'matcha_lemonade', unlockLevel: 256, rarity: 'signature', category: 'iced', topColor: '#79B349', midColor: '#C5DF5E', botColor: '#F7E05E', foamColor: '#EDF9C8', accentColor: '#4A7C24', garnish: 'citrus', iced: true },
  { id: 'pink_guava_juice', unlockLevel: 276, rarity: 'classic', category: 'iced', topColor: '#FFADBC', midColor: '#F06A86', botColor: '#BF3A58', foamColor: '#FFE8ED', accentColor: '#8F1D3A', garnish: 'berry', iced: true },
  { id: 'watermelon_basil', unlockLevel: 298, rarity: 'classic', category: 'iced', topColor: '#FF8A8A', midColor: '#E34650', botColor: '#A61E2A', foamColor: '#FFE0E2', accentColor: '#4B8A3C', garnish: 'mint', iced: true },
  { id: 'almond_mocha', unlockLevel: 320, rarity: 'signature', category: 'coffee', topColor: '#B37E5B', midColor: '#6E3E26', botColor: '#361A0E', foamColor: '#F2DFC9', accentColor: '#D99E57', garnish: 'drizzle', iced: false },
  { id: 'coconut_cold_brew', unlockLevel: 345, rarity: 'signature', category: 'coffee', topColor: '#59331E', midColor: '#8A5B3E', botColor: '#FAF5EB', foamColor: '#FFFFFF', accentColor: '#3E2010', garnish: 'foam', iced: true },
  { id: 'maple_cinnamon_latte', unlockLevel: 375, rarity: 'signature', category: 'special', topColor: '#E6B277', midColor: '#B56E32', botColor: '#592B11', foamColor: '#FDF0DB', accentColor: '#7A3818', garnish: 'cinnamon', iced: false },
  { id: 'spiced_apple_cider', unlockLevel: 410, rarity: 'royal', category: 'special', topColor: '#E8A854', midColor: '#BF6721', botColor: '#73300E', foamColor: '#FBE6C2', accentColor: '#5E240B', garnish: 'star_anise', iced: false },
  { id: 'salted_caramel_macchiato', unlockLevel: 455, rarity: 'royal', category: 'coffee', topColor: '#F7E7CE', midColor: '#C97E38', botColor: '#47210D', foamColor: '#FFF9F0', accentColor: '#FFD166', garnish: 'drizzle', iced: false },
  { id: 'velvet_hot_cocoa', unlockLevel: 500, rarity: 'royal', category: 'special', topColor: '#8A5438', midColor: '#592E1A', botColor: '#2E1409', foamColor: '#F7E5D2', accentColor: '#FFD166', garnish: 'gold_leaf', iced: false },
];

export function getUnlockedRecipesForLevel(completedLevels: number[]): RecipeId[] {
  const maxDone = completedLevels.length > 0 ? Math.max(...completedLevels) : 0;
  return RECIPE_CATALOG.filter((r) => maxDone >= r.unlockLevel).map((r) => r.id);
}

export function getRecipeUnlockedAtLevel(level: number): RecipeDef | null {
  return RECIPE_CATALOG.find((r) => r.unlockLevel === level) ?? null;
}

export function getNextRecipeAfterLevel(maxCompletedLevel: number): RecipeDef | null {
  return RECIPE_CATALOG.find((r) => r.unlockLevel > maxCompletedLevel) ?? null;
}
