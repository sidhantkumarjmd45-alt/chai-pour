export type DecorId =
  | 'fairy_lights'
  | 'hanging_plants'
  | 'vintage_radio'
  | 'signboard'
  | 'flower_vase'
  | 'paper_lanterns'
  | 'pastry_dome'
  | 'grand_sign';

export type DecorSlot = 'lighting' | 'plants' | 'radio' | 'sign' | 'counter';

export interface DecorItem {
  id: DecorId;
  cost: number;
  slot: DecorSlot;
  /** Preview swatch palette for the shop UI */
  accent: string;
}

export const DECOR_CATALOG: DecorItem[] = [
  { id: 'fairy_lights', cost: 1, slot: 'lighting', accent: '#FFE08A' },
  { id: 'hanging_plants', cost: 2, slot: 'plants', accent: '#79B65B' },
  { id: 'vintage_radio', cost: 3, slot: 'radio', accent: '#C48148' },
  { id: 'signboard', cost: 4, slot: 'sign', accent: '#D4A56A' },
  { id: 'flower_vase', cost: 5, slot: 'counter', accent: '#F2B83B' },
  { id: 'paper_lanterns', cost: 6, slot: 'lighting', accent: '#F59E42' },
  { id: 'pastry_dome', cost: 8, slot: 'counter', accent: '#D99B5E' },
  { id: 'grand_sign', cost: 10, slot: 'sign', accent: '#FFE49E' },
];

export const DECOR_IDS: DecorId[] = DECOR_CATALOG.map((d) => d.id);
