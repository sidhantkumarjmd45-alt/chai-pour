export type DrinkId =
  | 'chai'
  | 'milk'
  | 'coffee'
  | 'mango'
  | 'matcha'
  | 'berry'
  | 'taro'
  | 'peach';

export type TextureStyle = 'spice' | 'foam' | 'crema' | 'pulp' | 'leaf' | 'seeds';

export interface DrinkDef {
  id: DrinkId;
  category: 'Tea' | 'Milk' | 'Coffee' | 'Juice';
  light: string;
  mid: string;
  dark: string;
  highlight: string;
  accent: string;
  texture: TextureStyle;
  isHot: boolean;
  garnish: 'cinnamon' | 'foam-cap' | 'bean' | 'citrus' | 'leaf' | 'berry';
  swatchBorder: string;
}

export const DRINKS: Record<DrinkId, DrinkDef> = {
  chai: {
    id: 'chai',
    category: 'Tea',
    light: '#E39A4C',
    mid: '#C46D29',
    dark: '#8C4414',
    highlight: '#F6C785',
    accent: '#5F2909',
    texture: 'spice',
    isHot: true,
    garnish: 'cinnamon',
    swatchBorder: '#8C4414',
  },
  milk: {
    id: 'milk',
    category: 'Milk',
    light: '#FFFDF8',
    mid: '#F3EBDC',
    dark: '#DFD2BC',
    highlight: '#FFFFFF',
    accent: '#C9B99F',
    texture: 'foam',
    isHot: true,
    garnish: 'foam-cap',
    swatchBorder: '#BFA98C',
  },
  coffee: {
    id: 'coffee',
    category: 'Coffee',
    light: '#8A5A3E',
    mid: '#56321E',
    dark: '#2F180D',
    highlight: '#C28E68',
    accent: '#D7AC82',
    texture: 'crema',
    isHot: true,
    garnish: 'bean',
    swatchBorder: '#2F180D',
  },
  mango: {
    id: 'mango',
    category: 'Juice',
    light: '#FFD55C',
    mid: '#F5A623',
    dark: '#D47B0A',
    highlight: '#FFF0A8',
    accent: '#B85F02',
    texture: 'pulp',
    isHot: false,
    garnish: 'citrus',
    swatchBorder: '#C77206',
  },
  matcha: {
    id: 'matcha',
    category: 'Tea',
    light: '#A5C96F',
    mid: '#6E9A3F',
    dark: '#486C24',
    highlight: '#CDE5A2',
    accent: '#2F4A14',
    texture: 'leaf',
    isHot: true,
    garnish: 'leaf',
    swatchBorder: '#486C24',
  },
  berry: {
    id: 'berry',
    category: 'Juice',
    light: '#E35B73',
    mid: '#B82E4C',
    dark: '#7A162D',
    highlight: '#F79DAD',
    accent: '#FFD4DD',
    texture: 'seeds',
    isHot: false,
    garnish: 'berry',
    swatchBorder: '#7A162D',
  },
  taro: {
    id: 'taro',
    category: 'Milk',
    light: '#C6ACE3',
    mid: '#8F6AB8',
    dark: '#5E3D85',
    highlight: '#E6D6F7',
    accent: '#422663',
    texture: 'foam',
    isHot: true,
    garnish: 'foam-cap',
    swatchBorder: '#5E3D85',
  },
  peach: {
    id: 'peach',
    category: 'Juice',
    light: '#FFC299',
    mid: '#EE8558',
    dark: '#B8502C',
    highlight: '#FFE1CC',
    accent: '#7A2B12',
    texture: 'pulp',
    isHot: false,
    garnish: 'citrus',
    swatchBorder: '#B8502C',
  },
};

export const ALL_DRINK_IDS: DrinkId[] = [
  'chai',
  'milk',
  'coffee',
  'mango',
  'matcha',
  'berry',
  'taro',
  'peach',
];

const CURATED_PAIRS: [DrinkId, DrinkId][] = [
  ['chai', 'milk'],
  ['coffee', 'mango'],
  ['matcha', 'berry'],
  ['chai', 'coffee'],
  ['mango', 'berry'],
  ['matcha', 'milk'],
  ['coffee', 'taro'],
  ['chai', 'peach'],
  ['berry', 'milk'],
  ['chai', 'matcha'],
];

export function selectDrinksForLevel(
  level: number,
  drinkCount: number,
  rand: () => number,
): DrinkId[] {
  if (drinkCount === 2 && level <= CURATED_PAIRS.length) {
    return CURATED_PAIRS[level - 1].slice();
  }
  const pool = ALL_DRINK_IDS.slice();
  // Always include familiar tea/coffee/milk early, shuffle with seed for endless variety
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(drinkCount, pool.length));
}
