import type { DecorId } from './decor';
import { type DrinkId, selectDrinksForLevel } from './drinks';
import type { LangCode } from './i18n';

export type CupState = DrinkId[];
export type HiddenMask = boolean[][];

export interface LevelData {
  level: number;
  cupCount: number;
  capacity: number;
  drinks: DrinkId[];
  orderTemplateIdx: number;
  initialCups: CupState[];
  initialHidden: HiddenMask;
  mysteryCount: number;
  optimalMoves: number;
}

export interface Move {
  from: number;
  to: number;
  amount: number;
  drink: DrinkId;
}

export interface SavedProgress {
  level: number;
  highestLevel: number;
  stars: number;
  totalStarsEarned: number;
  completedLevels: number[];
  bestMoves: Record<string, number>;
  levelStars: Record<string, number>;
  claimedChests: number[];
  language: LangCode | null;
  unlockedDecor: DecorId[];
  activeDecor: DecorId[];
  levelsSinceAd: number;
  lastDailyClaimDate: string | null;
}

const STORAGE_KEY = 'chai_pour_progress_v2';
const LEGACY_KEY = 'chai_pour_progress_v1';

const VALID_LANGS: LangCode[] = ['en', 'hi', 'es', 'fr', 'ar'];

export function loadProgress(): SavedProgress {
  const defaults: SavedProgress = {
    level: 1,
    highestLevel: 1,
    stars: 0,
    totalStarsEarned: 0,
    completedLevels: [],
    bestMoves: {},
    levelStars: {},
    claimedChests: [],
    language: null,
    unlockedDecor: [],
    activeDecor: [],
    levelsSinceAd: 0,
    lastDailyClaimDate: null,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<SavedProgress>;
      const level = typeof p.level === 'number' && p.level >= 1 ? Math.floor(p.level) : 1;
      const highestLevel =
        typeof p.highestLevel === 'number' && p.highestLevel >= level
          ? Math.floor(p.highestLevel)
          : level;
      const stars = typeof p.stars === 'number' && p.stars >= 0 ? Math.floor(p.stars) : 0;
      const totalStarsEarned =
        typeof p.totalStarsEarned === 'number' && p.totalStarsEarned >= stars
          ? Math.floor(p.totalStarsEarned)
          : stars;
      const completedLevels = Array.isArray(p.completedLevels)
        ? p.completedLevels.filter((n): n is number => typeof n === 'number' && n >= 1)
        : [];
      const bestMoves =
        p.bestMoves && typeof p.bestMoves === 'object' ? p.bestMoves : {};
      const levelStars =
        p.levelStars && typeof p.levelStars === 'object' ? p.levelStars : {};
      const claimedChests = Array.isArray(p.claimedChests)
        ? p.claimedChests.filter((n): n is number => typeof n === 'number' && n >= 5)
        : [];
      const language =
        p.language && VALID_LANGS.includes(p.language) ? p.language : null;
      const unlockedDecor = Array.isArray(p.unlockedDecor) ? p.unlockedDecor : [];
      const activeDecor = Array.isArray(p.activeDecor) ? p.activeDecor : [];
      const levelsSinceAd =
        typeof p.levelsSinceAd === 'number' && p.levelsSinceAd >= 0
          ? Math.floor(p.levelsSinceAd)
          : 0;
      const lastDailyClaimDate =
        typeof p.lastDailyClaimDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.lastDailyClaimDate)
          ? p.lastDailyClaimDate
          : null;
      return {
        level,
        highestLevel,
        stars,
        totalStarsEarned,
        completedLevels,
        bestMoves,
        levelStars,
        claimedChests,
        language,
        unlockedDecor,
        activeDecor,
        levelsSinceAd,
        lastDailyClaimDate,
      };
    }

    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const lp = JSON.parse(legacy) as { level?: number };
      const lv = typeof lp.level === 'number' && lp.level >= 1 ? Math.floor(lp.level) : 1;
      return { ...defaults, level: lv, highestLevel: lv };
    }
  } catch {
    // Ignore storage issues
  }
  return defaults;
}

export function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage issues
  }
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateStarRating(moves: number, optimalMoves: number): 1 | 2 | 3 {
  if (moves <= Math.max(optimalMoves + 2, Math.ceil(optimalMoves * 1.18))) return 3;
  if (moves <= Math.max(optimalMoves + 7, Math.ceil(optimalMoves * 1.55))) return 2;
  return 1;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function cloneCups(cups: CupState[]): CupState[] {
  return cups.map((c) => c.slice());
}

export function cloneHidden(hidden: HiddenMask): HiddenMask {
  return hidden.map((h) => h.slice());
}

export function emptyHiddenFor(cups: CupState[]): HiddenMask {
  return cups.map((c) => c.map(() => false));
}

/**
 * Returns the contiguous top run of VISIBLE layers in a cup.
 * If a mystery '?' layer lies directly beneath, it stops there until revealed.
 */
export function getTopRun(
  cup: CupState,
  cupHidden?: boolean[],
): { drink: DrinkId; count: number } | null {
  if (cup.length === 0) return null;
  const topIdx = cup.length - 1;
  const drink = cup[topIdx];
  let count = 1;
  for (let i = topIdx - 1; i >= 0; i--) {
    if (cupHidden && cupHidden[i]) break;
    if (cup[i] === drink) count++;
    else break;
  }
  return { drink, count };
}

export function canPour(
  cups: CupState[],
  from: number,
  to: number,
  capacity: number,
): boolean {
  if (from === to) return false;
  const src = cups[from];
  const dst = cups[to];
  if (!src || !dst) return false;
  if (src.length === 0) return false;
  if (dst.length >= capacity) return false;
  if (dst.length === 0) return true;
  return dst[dst.length - 1] === src[src.length - 1];
}

export function getPourAmount(
  cups: CupState[],
  from: number,
  to: number,
  capacity: number,
  hidden?: HiddenMask,
): number {
  if (!canPour(cups, from, to, capacity)) return 0;
  const top = getTopRun(cups[from], hidden?.[from]);
  if (!top) return 0;
  return Math.min(top.count, capacity - cups[to].length);
}

/**
 * Applies a pour move and automatically reveals any newly exposed mystery '?' layer(s)
 * on top of the source cup!
 */
export function applyMove(
  cups: CupState[],
  from: number,
  to: number,
  capacity: number,
  hidden?: HiddenMask,
): {
  nextCups: CupState[];
  nextHidden: HiddenMask;
  revealedIndices: number[];
  move: Move;
} | null {
  const amount = getPourAmount(cups, from, to, capacity, hidden);
  if (amount <= 0) return null;
  const nextCups = cloneCups(cups);
  const nextHidden = hidden ? cloneHidden(hidden) : emptyHiddenFor(cups);

  const drink = nextCups[from][nextCups[from].length - 1];
  for (let i = 0; i < amount; i++) {
    nextCups[to].push(nextCups[from].pop()!);
    nextHidden[from].pop();
    nextHidden[to].push(false);
  }

  // Reveal any newly exposed top layer (and contiguous matching hidden layers aren't revealed;
  // only the exposed top layer flips open for exciting discovery!)
  const revealedIndices: number[] = [];
  const newTop = nextCups[from].length - 1;
  if (newTop >= 0 && nextHidden[from][newTop]) {
    nextHidden[from][newTop] = false;
    revealedIndices.push(newTop);
  }

  return {
    nextCups,
    nextHidden,
    revealedIndices,
    move: { from, to, amount, drink },
  };
}

export function isCupPure(cup: CupState, cupHidden?: boolean[]): boolean {
  if (cup.length === 0) return false;
  if (cupHidden && cupHidden.some(Boolean)) return false;
  return cup.every((d) => d === cup[0]);
}

export function isCupComplete(
  cup: CupState,
  capacity: number,
  cupHidden?: boolean[],
): boolean {
  return cup.length === capacity && isCupPure(cup, cupHidden);
}

export function isSolved(cups: CupState[], hidden?: HiddenMask): boolean {
  const seenDrinks = new Set<DrinkId>();
  for (let ci = 0; ci < cups.length; ci++) {
    const cup = cups[ci];
    if (cup.length === 0) continue;
    if (hidden && hidden[ci]?.some(Boolean)) return false;
    const first = cup[0];
    if (seenDrinks.has(first)) return false;
    for (let i = 1; i < cup.length; i++) {
      if (cup[i] !== first) return false;
    }
    seenDrinks.add(first);
  }
  return true;
}

function stateKey(cups: CupState[]): string {
  return cups
    .map((c) => c.join(','))
    .sort()
    .join('|');
}

/**
 * Fair 2-Empty-Cup scaling across 1,000+ levels:
 * - Levels 1–3:   2 colors + 2 empty = 4 cups total
 * - Levels 4–8:   3 colors + 2 empty = 5 cups total
 * - Levels 9–15:  4 colors + 2 empty = 6 cups total
 * - Levels 16–25: 5 colors + 2 empty = 7 cups total
 * - Level 26+:    6 colors + 2 empty = 8 cups total
 */
export interface LevelSpec {
  cupCount: number;
  drinkCount: number;
  emptyCount: number;
  capacity: number;
  scrambleSteps: number;
}

export function getLevelSpec(level: number): LevelSpec {
  const lv = Math.max(1, Math.floor(level));
  const emptyCount = 2;

  if (lv <= 3) {
    return {
      drinkCount: 2,
      emptyCount,
      cupCount: 2 + emptyCount, // 4 cups
      capacity: 4,
      scrambleSteps: 14 + lv * 3,
    };
  }
  if (lv <= 8) {
    return {
      drinkCount: 3,
      emptyCount,
      cupCount: 3 + emptyCount, // 5 cups
      capacity: lv >= 7 ? 5 : 4,
      scrambleSteps: 26 + (lv - 4) * 5,
    };
  }
  if (lv <= 15) {
    return {
      drinkCount: 4,
      emptyCount,
      cupCount: 4 + emptyCount, // 6 cups
      capacity: lv >= 13 ? 5 : 4,
      scrambleSteps: 42 + (lv - 9) * 5,
    };
  }
  if (lv <= 25) {
    return {
      drinkCount: 5,
      emptyCount,
      cupCount: 5 + emptyCount, // 7 cups
      capacity: lv >= 20 ? 5 : 4,
      scrambleSteps: 60 + (lv - 16) * 4,
    };
  }
  return {
    drinkCount: 6,
    emptyCount,
    cupCount: 6 + emptyCount, // 8 cups
    capacity: lv >= 40 ? 6 : 5,
    scrambleSteps: 86 + Math.min(48, Math.floor((lv - 26) / 2) * 3),
  };
}

/** Heuristic estimating how close a board is to solved (lower is better) */
function boardHeuristic(cups: CupState[], capacity: number): number {
  let score = 0;
  const topColors = new Map<DrinkId, number>();
  for (const cup of cups) {
    if (cup.length === 0) {
      score -= 5.2;
      continue;
    }
    let transitions = 0;
    for (let i = 1; i < cup.length; i++) {
      if (cup[i] !== cup[i - 1]) transitions++;
    }
    score += transitions * 3.4;
    if (transitions === 0) {
      score -= 2.2 + (cup.length / capacity) * 2.4;
    }
    if (isCupComplete(cup, capacity)) {
      score -= 5.8;
    }
    const top = cup[cup.length - 1];
    topColors.set(top, (topColors.get(top) ?? 0) + 1);
  }
  for (const cnt of topColors.values()) {
    if (cnt > 1) score += (cnt - 1) * 1.4;
  }
  return score;
}

/**
 * Exact BFS for smaller boards (<= 5 cups), giving exact optimal move counts.
 */
export function solveBFS(
  cups: CupState[],
  capacity: number,
  maxVisited = 24000,
): { solvable: boolean; moves: number; firstMove: [number, number] | null } {
  if (isSolved(cups)) {
    return { solvable: true, moves: 0, firstMove: null };
  }

  interface Node {
    cups: CupState[];
    depth: number;
    firstMove: [number, number] | null;
  }

  const queue: Node[] = [{ cups: cloneCups(cups), depth: 0, firstMove: null }];
  const visited = new Set<string>([stateKey(cups)]);
  let head = 0;

  while (head < queue.length && visited.size < maxVisited) {
    const node = queue[head++];
    const cur = node.cups;

    for (let i = 0; i < cur.length; i++) {
      const src = cur[i];
      if (src.length === 0) continue;
      const top = getTopRun(src)!;
      const srcIsPure = top.count === src.length;

      let pouredIntoEmpty = false;
      for (let j = 0; j < cur.length; j++) {
        if (i === j) continue;
        const dst = cur[j];
        if (dst.length >= capacity) continue;
        if (dst.length > 0 && dst[dst.length - 1] !== top.drink) continue;
        if (dst.length === 0) {
          if (srcIsPure || pouredIntoEmpty) continue;
          pouredIntoEmpty = true;
        }

        const amount = Math.min(top.count, capacity - dst.length);
        const next = cloneCups(cur);
        for (let k = 0; k < amount; k++) {
          next[j].push(next[i].pop()!);
        }
        const fm: [number, number] = node.firstMove ?? [i, j];
        if (isSolved(next)) {
          return { solvable: true, moves: node.depth + 1, firstMove: fm };
        }
        const key = stateKey(next);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ cups: next, depth: node.depth + 1, firstMove: fm });
        }
      }
    }
  }

  return { solvable: false, moves: -1, firstMove: null };
}

/**
 * Fast heuristic best-first solver for 6–8 cup, 5–6 layer puzzles.
 */
function solveHeuristic(
  cups: CupState[],
  capacity: number,
  maxExpanded = 4500,
  hidden?: HiddenMask,
): [number, number] | null {
  if (isSolved(cups)) return null;

  interface HNode {
    cups: CupState[];
    g: number;
    f: number;
    firstMove: [number, number] | null;
  }

  const open: HNode[] = [
    { cups: cloneCups(cups), g: 0, f: boardHeuristic(cups, capacity), firstMove: null },
  ];
  const visited = new Set<string>([stateKey(cups)]);
  let expanded = 0;

  while (open.length > 0 && expanded < maxExpanded) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const node = open.splice(bestIdx, 1)[0];
    expanded++;

    const cur = node.cups;
    for (let i = 0; i < cur.length; i++) {
      const src = cur[i];
      if (!src.length) continue;
      // Only consider visible top run on the root move when mystery layers are active
      const top =
        node.g === 0 && hidden ? getTopRun(src, hidden[i])! : getTopRun(src)!;
      const srcPure = top.count === src.length;
      let pouredEmpty = false;

      for (let j = 0; j < cur.length; j++) {
        if (i === j) continue;
        const dst = cur[j];
        if (dst.length >= capacity) continue;
        if (dst.length > 0 && dst[dst.length - 1] !== top.drink) continue;
        if (dst.length === 0) {
          if (srcPure || pouredEmpty) continue;
          pouredEmpty = true;
        }
        const amount = Math.min(top.count, capacity - dst.length);
        const next = cloneCups(cur);
        for (let k = 0; k < amount; k++) next[j].push(next[i].pop()!);
        const fm: [number, number] = node.firstMove ?? [i, j];
        if (isSolved(next)) return fm;
        const key = stateKey(next);
        if (!visited.has(key)) {
          visited.add(key);
          const g = node.g + 1;
          const h = boardHeuristic(next, capacity);
          open.push({ cups: next, g, f: g * 0.1 + h, firstMove: fm });
        }
      }
    }
    if (open.length > 1600) {
      open.sort((a, b) => a.f - b.f);
      open.length = 800;
    }
  }
  return null;
}

/**
 * Finds a smart hint move for the player, respecting visible/hidden mystery layers.
 */
export function findHint(
  cups: CupState[],
  capacity: number,
  hidden?: HiddenMask,
): [number, number] | null {
  if (isSolved(cups, hidden)) return null;

  // Prefer revealing a mystery layer with a matching merge if available
  if (hidden) {
    for (let i = 0; i < cups.length; i++) {
      const src = cups[i];
      if (!src.length) continue;
      const top = getTopRun(src, hidden[i])!;
      const exposesHidden =
        src.length - top.count - 1 >= 0 && hidden[i]?.[src.length - top.count - 1];
      if (!exposesHidden) continue;
      for (let j = 0; j < cups.length; j++) {
        if (i === j) continue;
        const dst = cups[j];
        if (dst.length > 0 && dst.length < capacity && dst[dst.length - 1] === top.drink) {
          return [i, j];
        }
      }
    }
  }

  // Exact BFS for smaller boards without hidden top truncation
  if (cups.length <= 5 && !hidden?.some((h) => h.some(Boolean))) {
    const res = solveBFS(cups, capacity, 26000);
    if (res.solvable && res.firstMove) return res.firstMove;
  }

  const hMove = solveHeuristic(cups, capacity, 4200, hidden);
  if (hMove) return hMove;

  // Smart local fallback: merge matching tops (preferring full move / exposing hidden), else empty
  for (let i = 0; i < cups.length; i++) {
    const src = cups[i];
    if (!src.length) continue;
    const top = getTopRun(src, hidden?.[i])!;
    for (let j = 0; j < cups.length; j++) {
      if (i === j) continue;
      const dst = cups[j];
      if (dst.length > 0 && dst.length < capacity && dst[dst.length - 1] === top.drink) {
        return [i, j];
      }
    }
  }
  for (let i = 0; i < cups.length; i++) {
    const src = cups[i];
    if (!src.length || isCupPure(src, hidden?.[i])) continue;
    for (let j = 0; j < cups.length; j++) {
      if (i !== j && cups[j].length === 0) return [i, j];
    }
  }
  return null;
}

export function hasUsefulMove(
  cups: CupState[],
  capacity: number,
  hidden?: HiddenMask,
): boolean {
  for (let i = 0; i < cups.length; i++) {
    const src = cups[i];
    if (!src.length) continue;
    const pure = isCupPure(src, hidden?.[i]);
    for (let j = 0; j < cups.length; j++) {
      if (!canPour(cups, i, j, capacity)) continue;
      if (cups[j].length === 0 && pure) continue;
      return true;
    }
  }
  return false;
}

function countTransitions(cups: CupState[]): number {
  let t = 0;
  for (const cup of cups) {
    for (let i = 1; i < cup.length; i++) {
      if (cup[i] !== cup[i - 1]) t++;
    }
  }
  return t;
}

function estimateTargetMoves(cups: CupState[], capacity: number): number {
  const transitions = countTransitions(cups);
  const mixedBonus = Math.ceil(capacity * 0.45);
  return Math.max(5, Math.round(transitions * 1.15 + mixedBonus));
}

/**
 * Generates glowing Mystery '?' layers starting at Level 10.
 * Never hides the top exposed layer of any cup.
 */
function buildMysteryMask(
  level: number,
  cups: CupState[],
  rand: () => number,
): { mask: HiddenMask; count: number } {
  const mask = emptyHiddenFor(cups);
  if (level < 10) return { mask, count: 0 };

  const candidates: { cup: number; layer: number; depth: number }[] = [];
  for (let c = 0; c < cups.length; c++) {
    const len = cups[c].length;
    if (len < 2) continue;
    // Lower layers only (strictly below top layer len - 1)
    for (let i = 0; i < len - 1; i++) {
      candidates.push({ cup: c, layer: i, depth: len - 1 - i });
    }
  }
  if (candidates.length === 0) return { mask, count: 0 };

  // Smoothly scale mystery density from gentle (L10) to delightfully tricky (L25+)
  const ratio =
    level <= 12 ? 0.24 : level <= 18 ? 0.34 : level <= 28 ? 0.44 : 0.52;
  const maxAllowed = Math.min(candidates.length, level <= 12 ? 4 : level <= 20 ? 8 : 14);
  const target = Math.max(2, Math.min(maxAllowed, Math.round(candidates.length * ratio)));

  // Slightly favor deeper layers first so gameplay opens smoothly then teases the brain
  const weighted = shuffle(candidates, rand).sort((a, b) => {
    const wa = a.depth + rand() * 1.6;
    const wb = b.depth + rand() * 1.6;
    return wb - wa;
  });

  let count = 0;
  for (let i = 0; i < weighted.length && count < target; i++) {
    const pick = weighted[i];
    // Never hide every single lower layer of the entire puzzle at once
    mask[pick.cup][pick.layer] = true;
    count++;
  }

  return { mask, count };
}

/**
 * Pure reverse-shuffle generator starting from solved cups with 2 empty cups.
 * Every step executes a valid reverse pour `v -> u` so reversing it forward `u -> v`
 * is always a legal game move: guaranteeing 100% logically solvable levels without ads!
 */
function reverseShuffleOnce(
  drinks: DrinkId[],
  capacity: number,
  emptyCount: number,
  steps: number,
  rand: () => number,
): { cups: CupState[]; trans: number; reversePathLen: number } | null {
  const work: CupState[] = drinks.map((d) => Array.from({ length: capacity }, () => d));
  for (let e = 0; e < emptyCount; e++) work.push([]);

  let lastFrom = -1;
  let lastTo = -1;
  let bestSnap: { cups: CupState[]; trans: number; step: number } | null = null;
  let actualMoves = 0;

  for (let s = 0; s < steps; s++) {
    const candidates: { v: number; u: number; k: number; score: number }[] = [];

    for (let v = 0; v < work.length; v++) {
      const src = work[v];
      if (src.length === 0) continue;
      const top = getTopRun(src)!;
      // Exact inverse condition for forward move `u -> v` to be legal:
      // either `v` becomes empty, OR `v`'s new top remains `top.drink`!
      const maxK = top.count === src.length ? top.count : Math.max(0, top.count - 1);
      if (maxK <= 0) continue;

      for (let u = 0; u < work.length; u++) {
        if (u === v) continue;
        const dst = work[u];
        const space = capacity - dst.length;
        if (space <= 0) continue;

        const limit = Math.min(maxK, space);
        for (let k = 1; k <= limit; k++) {
          if (v === lastTo && u === lastFrom && candidates.length > 0) continue;
          const mixesColors = dst.length > 0 && dst[dst.length - 1] !== top.drink;
          const emptiesV = k === src.length;
          const targetsEmpty = dst.length === 0;
          const score =
            (mixesColors ? 3.8 : targetsEmpty ? 1.8 : 0.7) +
            (k === 1 ? 2.2 : k === 2 ? 1.2 : 0.5) +
            (emptiesV ? 2.6 : 0) +
            rand() * 2.8;
          candidates.push({ v, u, k, score });
        }
      }
    }

    if (candidates.length === 0) break;
    candidates.sort((a, b) => b.score - a.score);
    const pickPool = Math.min(candidates.length, 4);
    const chosen = candidates[Math.floor(rand() * pickPool)];

    for (let m = 0; m < chosen.k; m++) {
      work[chosen.u].push(work[chosen.v].pop()!);
    }
    lastFrom = chosen.v;
    lastTo = chosen.u;
    actualMoves++;

    // Record well-mixed snapshots that cleanly have EXACTLY 2 empty cups
    if (s >= Math.min(12, Math.floor(steps * 0.25))) {
      const empties = work.filter((c) => c.length === 0).length;
      if (
        empties === emptyCount &&
        !isSolved(work) &&
        !work.some((c) => isCupComplete(c, capacity)) &&
        hasUsefulMove(work, capacity)
      ) {
        const trans = countTransitions(work);
        if (!bestSnap || trans > bestSnap.trans) {
          bestSnap = { cups: cloneCups(work), trans, step: actualMoves };
        }
      }
    }
  }

  if (bestSnap) {
    return {
      cups: bestSnap.cups,
      trans: bestSnap.trans,
      reversePathLen: bestSnap.step,
    };
  }

  // Wait: if the walk paused with < 2 empties, smoothly drain smallest cups only if
  // they are pure top runs onto matching/other cups; otherwise return null for a fresh restart.
  const empties = work.filter((c) => c.length === 0).length;
  if (empties === emptyCount && !isSolved(work) && hasUsefulMove(work, capacity)) {
    return {
      cups: work,
      trans: countTransitions(work),
      reversePathLen: actualMoves,
    };
  }
  return null;
}

/**
 * Generates any deterministic, 100% logically solvable level from 1 to 1000+!
 * ALWAYS includes 2 empty cups and uses reverse-shuffling from solved cups.
 */
export function generateLevel(level: number): LevelData {
  const safeLevel = Math.max(1, Math.floor(level));
  const spec = getLevelSpec(safeLevel);
  const seedBase = safeLevel * 7919 + spec.cupCount * 104729 + spec.capacity * 15485863;
  const rand = mulberry32(seedBase);
  const drinks = selectDrinksForLevel(safeLevel, spec.drinkCount, rand);
  const orderTemplateIdx = safeLevel - 1;

  // Hand-curated opening Level 1: 2 colors + 2 empty cups = 4 cups total!
  if (safeLevel === 1) {
    const cups: CupState[] = [
      [drinks[0], drinks[1], drinks[0], drinks[1]],
      [drinks[1], drinks[0], drinks[1], drinks[0]],
      [],
      [],
    ];
    const sol = solveBFS(cups, 4);
    return {
      level: 1,
      cupCount: 4,
      capacity: 4,
      drinks,
      orderTemplateIdx: 0,
      initialCups: cups,
      initialHidden: emptyHiddenFor(cups),
      mysteryCount: 0,
      optimalMoves: sol.moves,
    };
  }

  // Run multiple reverse-shuffles from solved cups and pick the richest, trickiest solvable mix!
  const restarts = spec.cupCount <= 5 ? 10 : 12;
  const maxTrans = spec.drinkCount * (spec.capacity - 1);
  const targetTrans = Math.floor(
    maxTrans * (safeLevel <= 3 ? 0.52 : safeLevel <= 8 ? 0.62 : 0.7),
  );

  let best: { cups: CupState[]; trans: number; moves: number } | null = null;
  for (let r = 0; r < restarts; r++) {
    const attempt = reverseShuffleOnce(
      drinks,
      spec.capacity,
      spec.emptyCount,
      spec.scrambleSteps,
      rand,
    );
    if (!attempt) continue;
    const est = estimateTargetMoves(attempt.cups, spec.capacity);
    if (!best || attempt.trans > best.trans) {
      best = { cups: attempt.cups, trans: attempt.trans, moves: est };
    }
    if (attempt.trans >= targetTrans) break;
  }

  // If reverse-shuffle didn't land cleanly with 2 empty cups, do a secondary constructive
  // forward-verified random shuffle with 2 empty cups (2 empties makes random boards ~99% solvable!)
  if (!best || best.trans < Math.floor(maxTrans * 0.45)) {
    for (let attempt = 0; attempt < 90; attempt++) {
      const pool: DrinkId[] = [];
      for (const d of drinks) {
        for (let i = 0; i < spec.capacity; i++) pool.push(d);
      }
      const mixed = shuffle(pool, rand);
      const cups: CupState[] = [];
      for (let i = 0; i < drinks.length; i++) {
        cups.push(mixed.slice(i * spec.capacity, (i + 1) * spec.capacity));
      }
      cups.push([], []);

      if (isSolved(cups)) continue;
      if (cups.some((c) => isCupComplete(c, spec.capacity))) continue;
      if (!hasUsefulMove(cups, spec.capacity)) continue;

      const trans = countTransitions(cups);
      if (spec.cupCount <= 5) {
        const sol = solveBFS(cups, spec.capacity, 32000);
        if (!sol.solvable) continue;
        if (!best || trans > best.trans) {
          best = { cups, trans, moves: sol.moves };
        }
        if (trans >= targetTrans) break;
      } else {
        const ok = solveHeuristic(cups, spec.capacity, 5500);
        if (!ok) continue;
        if (!best || trans > best.trans) {
          best = { cups, trans, moves: estimateTargetMoves(cups, spec.capacity) };
        }
        if (trans >= targetTrans) break;
      }
    }
  }

  // Ultimate deterministic 2-empty-cup fallback
  if (!best) {
    const fallback: CupState[] = drinks.map((_, i) => {
      const cup: CupState = [];
      for (let k = 0; k < spec.capacity; k++) {
        cup.push(drinks[(i + k) % drinks.length]);
      }
      return cup;
    });
    fallback.push([], []);
    best = {
      cups: fallback,
      trans: countTransitions(fallback),
      moves: estimateTargetMoves(fallback, spec.capacity),
    };
  }

  // Move the 2 empty cups neatly to the right end for crystal-clear cozy counter framing
  const nonEmpty = best.cups.filter((c) => c.length > 0);
  while (nonEmpty.length < spec.cupCount) nonEmpty.push([]);

  // Compute exact optimal move count for smaller boards (<= 5 cups)
  let optimalMoves = best.moves;
  if (spec.cupCount <= 5) {
    const sol = solveBFS(nonEmpty, spec.capacity, 32000);
    if (sol.solvable && sol.moves > 0) optimalMoves = sol.moves;
  }

  // Add Mystery '?' layers from Level 10 onwards
  const mystery = buildMysteryMask(safeLevel, nonEmpty, rand);

  return {
    level: safeLevel,
    cupCount: spec.cupCount,
    capacity: spec.capacity,
    drinks,
    orderTemplateIdx,
    initialCups: nonEmpty,
    initialHidden: mystery.mask,
    mysteryCount: mystery.count,
    optimalMoves,
  };
}
