import type { DecorId } from './decor';
import { DRINKS, type DrinkDef, type DrinkId } from './drinks';
import { type CupState, type HiddenMask, isCupComplete, canPour, isSolved } from './puzzle';
import { WORLD_THEMES, type WorldThemeDef, getWorldThemeIndex } from './worldThemes';

export const BACKDROP_WIDE = WORLD_THEMES[0].backdropWide;
export const BACKDROP_MOBILE = WORLD_THEMES[0].backdropMobile ?? WORLD_THEMES[0].backdropWide;

export interface CupLayout {
  x: number; // center x on wooden counter
  baseY: number; // resting bottom y (coaster top)
  width: number; // top outer width
  bottomWidth: number; // bottom outer width
  height: number; // total outer height
  innerPadX: number;
  baseGlass: number; // thick glass bottom slab height
  row: number; // 0 = front counter, 1 = upper shelf
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface RainStreak {
  x: number; // normalized 0..1 across window zone
  y: number; // normalized 0..1
  len: number;
  speed: number;
  alpha: number;
  width: number;
}

interface WindowDrop {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

interface SkyStar {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  cross: boolean;
}

interface BokehOrb {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  warm: boolean;
}

interface ThemeImageSlot {
  wide: HTMLImageElement;
  wideLoaded: boolean;
  mobile: HTMLImageElement | null;
  mobileLoaded: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'drop' | 'sparkle' | 'steam' | 'petal' | 'confetti';
  rot: number;
  vrot: number;
  tilt?: number;
  vtilt?: number;
}

interface PourAnimation {
  from: number;
  to: number;
  drink: DrinkId;
  amount: number;
  srcBeforeLen: number;
  dstBeforeLen: number;
  elapsed: number;
  totalDuration: number;
  dir: 1 | -1; // 1 = pour right, -1 = pour left
  streamStarted: boolean;
  finished: boolean;
  splashTimer: number;
  completesDst: boolean;
}

export interface RenderCallbacks {
  onPourCommit: (from: number, to: number, completesCup: boolean) => void;
  onPourStartSound: (durationSec: number, fillStart: number, fillEnd: number) => void;
  onPutDownSound: () => void;
}

interface CupMotion {
  lift: number; // 0 resting, 1 selected
  liftVel: number;
  slosh: number; // surface wave tilt
  sloshVel: number;
  shake: number; // invalid tap shake timer
  bounce: number; // landing bounce timer
  glow: number; // completion glow timer
  pulse: number; // subtle hover/selection factor
}

export interface SceneSnapshot {
  cups: CupState[];
  hidden?: HiddenMask;
  capacity: number;
  selected: number | null;
  hovered: number | null;
  hint: [number, number] | null;
  won: boolean;
  introActive: boolean;
  reducedMotion: boolean;
  activeDecor: DecorId[];
  appTitle: string;
  tutorialMove?: [number, number] | null;
  level?: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/** Deterministic pseudo-random helper for stable liquid flecks */
function hashNum(seed: number): number {
  let x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export class CafeRenderer {
  private themeImages: ThemeImageSlot[] = [];
  private currentThemeIdx = 0;
  private prevThemeIdx: number | null = null;
  private themeBlend = 1;
  private themeInitialized = false;

  private width = 800;
  private height = 600;
  private dpr = 1;
  private time = 0;

  private layouts: CupLayout[] = [];
  private counterTopY = 460;
  private upperShelfY: number | null = null;
  private radioBounds: { x: number; y: number; w: number; h: number } | null = null;
  private motions: CupMotion[] = [];
  private dust: DustMote[] = [];
  private rain: RainStreak[] = [];
  private windowDrops: WindowDrop[] = [];
  private stars: SkyStar[] = [];
  private bokeh: BokehOrb[] = [];
  private particles: Particle[] = [];
  private pourAnim: PourAnimation | null = null;
  private winBurstDone = false;
  private steamTimer = 0;

  constructor() {
    // Preload all 5 cozy cafe location backdrops silently
    this.themeImages = WORLD_THEMES.map((theme) => {
      const slot: ThemeImageSlot = {
        wide: new Image(),
        wideLoaded: false,
        mobile: theme.backdropMobile ? new Image() : null,
        mobileLoaded: false,
      };
      slot.wide.decoding = 'async';
      slot.wide.onload = () => {
        slot.wideLoaded = true;
      };
      slot.wide.src = theme.backdropWide;

      if (slot.mobile && theme.backdropMobile) {
        slot.mobile.decoding = 'async';
        slot.mobile.onload = () => {
          slot.mobileLoaded = true;
        };
        slot.mobile.src = theme.backdropMobile;
      }
      return slot;
    });

    for (let i = 0; i < 28; i++) {
      this.dust.push({
        x: Math.random(),
        y: Math.random() * 0.78,
        r: 1.0 + Math.random() * 2.2,
        vx: (Math.random() - 0.35) * 0.0085,
        vy: -0.0035 - Math.random() * 0.006,
        alpha: 0.16 + Math.random() * 0.32,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Gentle window rain streaks for Rainy Window Cafe (L6-10)
    for (let i = 0; i < 58; i++) {
      this.rain.push({
        x: Math.random() * 0.62,
        y: Math.random() * 0.85,
        len: 16 + Math.random() * 24,
        speed: 0.48 + Math.random() * 0.38,
        alpha: 0.14 + Math.random() * 0.22,
        width: 0.9 + Math.random() * 0.9,
      });
    }

    // Delicate droplets sliding down rain-streaked glass
    for (let i = 0; i < 16; i++) {
      this.windowDrops.push({
        x: 0.02 + Math.random() * 0.5,
        y: Math.random() * 0.68,
        r: 1.4 + Math.random() * 2.0,
        speed: 0.014 + Math.random() * 0.018,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Twinkling stars for Starry Night Rooftop Lounge (L21+)
    for (let i = 0; i < 42; i++) {
      this.stars.push({
        x: 0.04 + Math.random() * 0.92,
        y: 0.04 + Math.random() * 0.44,
        r: 0.9 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        speed: 1.1 + Math.random() * 2.1,
        cross: i % 6 === 0,
      });
    }

    // Soft floating bokeh orbs for Evening Fairy-Light Bistro (L11-15)
    for (let i = 0; i < 18; i++) {
      this.bokeh.push({
        x: Math.random(),
        y: 0.12 + Math.random() * 0.6,
        r: 5 + Math.random() * 13,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.003 - Math.random() * 0.004,
        phase: Math.random() * Math.PI * 2,
        warm: i % 4 !== 0,
      });
    }
  }

  public resize(width: number, height: number, dpr: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(360, height);
    this.dpr = clamp(dpr || 1, 1, 2.5);
  }

  public resetEffects(cupCount: number): void {
    this.pourAnim = null;
    this._pendingCallbacks = null;
    this.particles = [];
    this.winBurstDone = false;
    this.motions = Array.from({ length: cupCount }, () => ({
      lift: 0,
      liftVel: 0,
      slosh: 0,
      sloshVel: 0,
      shake: 0,
      bounce: 0,
      glow: 0,
      pulse: 0,
    }));
  }

  private ensureMotions(count: number): void {
    while (this.motions.length < count) {
      this.motions.push({
        lift: 0,
        liftVel: 0,
        slosh: 0,
        sloshVel: 0,
        shake: 0,
        bounce: 0,
        glow: 0,
        pulse: 0,
      });
    }
    if (this.motions.length > count) {
      this.motions.length = count;
    }
  }

  public isPouring(): boolean {
    return this.pourAnim !== null;
  }

  public triggerInvalid(cupIdx: number): void {
    const m = this.motions[cupIdx];
    if (m) {
      m.shake = 0.34;
      m.sloshVel += (Math.random() > 0.5 ? 1 : -1) * 5.2;
    }
  }

  public triggerSlosh(cupIdx: number, impulse: number): void {
    const m = this.motions[cupIdx];
    if (m) m.sloshVel += impulse;
  }

  public triggerCupBounce(cupIdx: number): void {
    const m = this.motions[cupIdx];
    if (m) {
      m.bounce = 0.28;
      m.sloshVel += (Math.random() > 0.5 ? 1 : -1) * 2.4;
    }
  }

  public triggerWinCelebration(): void {
    if (this.winBurstDone) return;
    this.winBurstDone = true;
    const confettiColors = [
      '#FFD166',
      '#FF6B6B',
      '#4ECDC4',
      '#FFE8A3',
      '#F4A261',
      '#9B7EDE',
      '#84CC16',
      '#FFF5DC',
      '#F472B6',
    ];
    const w = this.width;
    const h = this.height;

    // Left & right side party cannons sweeping across the whole screen
    for (let side = 0; side < 2; side++) {
      const originX = side === 0 ? -10 : w + 10;
      const dirX = side === 0 ? 1 : -1;
      for (let i = 0; i < 38; i++) {
        const speed = 260 + Math.random() * 340;
        const angle = -0.35 - Math.random() * 0.92;
        this.particles.push({
          x: originX,
          y: h * (0.28 + Math.random() * 0.42),
          vx: Math.cos(angle) * speed * dirX,
          vy: Math.sin(angle) * speed - 40,
          r: 5 + Math.random() * 5,
          color: confettiColors[(i + side * 3) % confettiColors.length],
          alpha: 1,
          life: 0,
          maxLife: 2.3 + Math.random() * 1.4,
          kind: i % 5 === 0 ? 'sparkle' : 'confetti',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9,
          tilt: Math.random() * Math.PI * 2,
          vtilt: 5 + Math.random() * 7,
        });
      }
    }

    // Center-top golden sparkle & confetti shower
    for (let i = 0; i < 36; i++) {
      this.particles.push({
        x: w * (0.1 + Math.random() * 0.8),
        y: -14 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 140,
        vy: 85 + Math.random() * 150,
        r: 4.5 + Math.random() * 5,
        color: confettiColors[i % confettiColors.length],
        alpha: 1,
        life: 0,
        maxLife: 2.4 + Math.random() * 1.5,
        kind: i % 3 === 0 ? 'sparkle' : 'confetti',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7.5,
        tilt: Math.random() * Math.PI * 2,
        vtilt: 4 + Math.random() * 6,
      });
    }
  }

  /** Joyful golden sparkle & confetti pop when claiming the Daily Reward gift box */
  public triggerGiftBurst(): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.54;
    const palette = ['#FFE99E', '#FFD166', '#FFF8E6', '#FF6B6B', '#F4A261', '#4ECDC4'];
    for (let i = 0; i < 64; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 140 + Math.random() * 290;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 120,
        r: i % 2 === 0 ? 4 + Math.random() * 4.5 : 5 + Math.random() * 4.5,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0,
        maxLife: 1.5 + Math.random() * 1.1,
        kind: i % 2 === 0 ? 'sparkle' : 'confetti',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        tilt: Math.random() * Math.PI * 2,
        vtilt: 5 + Math.random() * 7,
      });
    }
  }

  /** Plays a joyful sparkle & blossom burst around a newly unlocked cafe decoration */
  public triggerDecorCelebration(id: DecorId): void {
    const w = this.width;
    const h = this.height;
    const isPortrait = h > w * 1.08;
    let originX = w * 0.5;
    let originY = h * 0.25;
    let spreadX = w * 0.7;

    if (id === 'fairy_lights' || id === 'paper_lanterns') {
      originY = Math.max(85, h * 0.14);
      spreadX = w * 0.85;
    } else if (id === 'hanging_plants') {
      originY = Math.max(120, h * 0.2);
      spreadX = w * 0.86;
    } else if (id === 'vintage_radio') {
      originX = isPortrait ? 52 : Math.max(86, w * 0.1);
      originY = this.counterTopY - 48;
      spreadX = 95;
    } else if (id === 'pastry_dome') {
      originX = isPortrait ? w * 0.26 : Math.max(140, w * 0.15);
      originY = this.counterTopY - 36;
      spreadX = 110;
    } else if (id === 'flower_vase') {
      originX = isPortrait ? w - 42 : Math.min(w - 64, w * 0.91);
      originY = this.counterTopY - 56;
      spreadX = 95;
    } else if (id === 'signboard' || id === 'grand_sign') {
      originX = w * 0.5;
      originY = Math.max(104, h * 0.16);
      spreadX = Math.min(340, w * 0.6);
    }

    const palette = ['#FFE99E', '#FFD166', '#FFF8E6', '#F4A261', '#E88DA0', '#B6DA7A'];
    for (let i = 0; i < 42; i++) {
      const px =
        id === 'hanging_plants'
          ? (i % 2 === 0 ? w * 0.1 : w * 0.9) + (Math.random() - 0.5) * 90
          : originX + (Math.random() - 0.5) * spreadX;
      const py = originY + (Math.random() - 0.5) * 52;
      this.particles.push({
        x: clamp(px, 24, w - 24),
        y: clamp(py, 24, h - 24),
        vx: (Math.random() - 0.5) * 145,
        vy: -55 - Math.random() * 140,
        r: 3.2 + Math.random() * 4.4,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.85,
        kind: i % 2 === 0 ? 'sparkle' : 'petal',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
      });
    }
  }

  public startPour(
    from: number,
    to: number,
    cups: CupState[],
    capacity: number,
    reducedMotion: boolean,
    callbacks: RenderCallbacks,
    hidden?: HiddenMask,
  ): boolean {
    this._activeHidden = hidden ?? null;
    if (this.pourAnim || !canPour(cups, from, to, capacity)) return false;
    const src = cups[from];
    const dst = cups[to];
    const drink = src[src.length - 1];
    let run = 0;
    for (let i = src.length - 1; i >= 0 && src[i] === drink; i--) {
      if (i < src.length - 1 && this._activeHidden?.[from]?.[i]) break;
      run++;
    }
    const amount = Math.min(run, capacity - dst.length);
    if (amount <= 0) return false;

    const dstAfterLen = dst.length + amount;
    const dstPureAfter = dst.every((d) => d === drink);
    const dstHasHidden = this._activeHidden?.[to]?.some(Boolean) ?? false;
    const completesDst = dstAfterLen === capacity && dstPureAfter && !dstHasHidden;

    const baseDur = reducedMotion ? 0.32 : 0.72 + amount * 0.14;
    this.pourAnim = {
      from,
      to,
      drink,
      amount,
      srcBeforeLen: src.length,
      dstBeforeLen: dst.length,
      elapsed: 0,
      totalDuration: baseDur,
      dir: to > from ? 1 : -1,
      streamStarted: false,
      finished: false,
      splashTimer: 0,
      completesDst,
    };

    const m = this.motions[from];
    if (m) m.sloshVel += (to > from ? 1 : -1) * 2.8;

    // Slight preview call happens when stream starts in update()
    this._pendingCallbacks = callbacks;
    return true;
  }

  private _pendingCallbacks: RenderCallbacks | null = null;
  private _activeHidden: HiddenMask | null = null;

  public getCupLayouts(): CupLayout[] {
    return this.layouts;
  }

  public getCupCenter(cupIdx: number): { x: number; y: number } | null {
    const l = this.layouts[cupIdx];
    if (!l) return null;
    return { x: l.x, y: l.baseY - l.height * 0.52 };
  }

  /** Plays a crisp crystalline burst when a Mystery '?' layer reveals its true drink color */
  public triggerMysteryReveal(cupIdx: number, layerIdx: number, capacity: number): void {
    const l = this.layouts[cupIdx];
    if (!l) return;
    const innerTopY = l.baseY - l.height + l.height * 0.085;
    const innerBotY = l.baseY - l.baseGlass;
    const unitH = (innerBotY - innerTopY) / capacity;
    const py = innerBotY - (layerIdx + 0.5) * unitH;
    const palette = ['#FFF8D6', '#FFE08A', '#D8B4FE', '#FDE68A', '#FFFFFF'];
    for (let i = 0; i < 20; i++) {
      const ang = (Math.PI * 2 * i) / 20 + Math.random() * 0.25;
      const spd = 65 + Math.random() * 115;
      this.particles.push({
        x: l.x + (Math.random() - 0.5) * l.width * 0.35,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 3 + Math.random() * 3.6,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35,
        kind: 'sparkle',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
    const m = this.motions[cupIdx];
    if (m) {
      m.bounce = 0.24;
      m.glow = Math.max(m.glow, 0.75);
    }
  }

  /** Hit-tests pointer coordinates against generous cup touch rectangles */
  public hitTestCup(px: number, py: number): number | null {
    let bestIdx: number | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.layouts.length; i++) {
      const l = this.layouts[i];
      const padX = Math.max(16, l.width * 0.2);
      const liftOffset = (this.motions[i]?.lift ?? 0) * (l.height * 0.16);
      const left = l.x - l.width * 0.5 - padX;
      const right = l.x + l.width * 0.5 + padX;
      const top = l.baseY - l.height - liftOffset - 26;
      const bottom = l.baseY + 26;
      if (px >= left && px <= right && py >= top && py <= bottom) {
        const dist = Math.abs(px - l.x);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
    }
    return bestIdx;
  }

  public hitTestRadio(px: number, py: number): boolean {
    const rb = this.radioBounds;
    if (!rb) return false;
    return px >= rb.x && px <= rb.x + rb.w && py >= rb.y && py <= rb.y + rb.h;
  }

  private computeLayouts(count: number, capacity: number): void {
    const w = this.width;
    const h = this.height;
    const isPortrait = h > w * 1.08;
    this.counterTopY = isPortrait ? h * 0.8 : h * 0.825;

    // Decide whether to split 6–10 cups into two balanced, thumb-friendly rows
    const useTwoRows =
      (count >= 6 && w < 860) || (count >= 7 && w < 1040) || count >= 9;

    this.layouts = [];
    this.upperShelfY = null;

    if (!useTwoRows) {
      const sideMargin = isPortrait ? Math.max(18, w * 0.055) : Math.max(36, w * 0.075);
      const maxUsable = count <= 4 ? 780 : count <= 6 ? 940 : 1080;
      const usableW = Math.min(isPortrait ? w - sideMargin * 2 : maxUsable, w - sideMargin * 2);

      const gapRatio = count <= 3 ? 0.52 : count === 4 ? 0.36 : count === 5 ? 0.28 : 0.2;
      const maxCupW =
        count <= 3
          ? isPortrait ? 114 : 136
          : count === 4
            ? 112
            : count === 5
              ? 98
              : count === 6
                ? 92
                : 82;
      const rawW = usableW / (count + (count - 1) * gapRatio);
      const cupW = clamp(rawW, 50, maxCupW);
      const gap = Math.min(
        count <= 3 ? (isPortrait ? 52 : 96) : count <= 5 ? 46 : 26,
        (usableW - cupW * count) / Math.max(1, count - 1),
      );

      const maxAllowedH = h * (isPortrait ? 0.35 : 0.41);
      const aspect = capacity >= 6 ? 2.18 : capacity >= 5 ? 2.0 : 1.72;
      const cupH = clamp(cupW * aspect, 120, maxAllowedH);

      const totalSpan = cupW * count + gap * (count - 1);
      const startX = (w - totalSpan) * 0.5 + cupW * 0.5;

      for (let i = 0; i < count; i++) {
        this.layouts.push({
          x: startX + i * (cupW + gap),
          baseY: this.counterTopY,
          width: cupW,
          bottomWidth: cupW * 0.78,
          height: cupH,
          innerPadX: clamp(cupW * 0.075, 4.5, 10),
          baseGlass: clamp(cupH * 0.085, 10, 18),
          row: 0,
        });
      }
      return;
    }

    // Two cozy rows: upper row sits cleanly above front row on a wooden cafe ledge
    const topCount = Math.ceil(count / 2);
    const botCount = count - topCount;
    const sideMargin = Math.max(16, w * 0.05);
    const usableW = Math.min(720, w - sideMargin * 2);
    const maxCols = Math.max(topCount, botCount);
    const gapRatio = 0.24;
    const maxCupW = isPortrait ? 82 : 92;
    const cupW = clamp(usableW / (maxCols + (maxCols - 1) * gapRatio), 50, maxCupW);
    const gap = Math.min(28, (usableW - cupW * maxCols) / Math.max(1, maxCols - 1));

    const availBandH = this.counterTopY - Math.max(115, h * 0.22);
    const aspect = capacity >= 6 ? 2.06 : capacity >= 5 ? 1.92 : 1.72;
    const rowGap = clamp(h * 0.045, 28, 44);
    const cupH = clamp(Math.min(cupW * aspect, (availBandH - rowGap) * 0.48), 96, 178);

    const botY = this.counterTopY;
    const topY = botY - cupH - rowGap;
    this.upperShelfY = topY + 6;

    const topSpan = cupW * topCount + gap * (topCount - 1);
    const topStartX = (w - topSpan) * 0.5 + cupW * 0.5;
    for (let i = 0; i < topCount; i++) {
      this.layouts.push({
        x: topStartX + i * (cupW + gap),
        baseY: topY,
        width: cupW,
        bottomWidth: cupW * 0.78,
        height: cupH,
        innerPadX: clamp(cupW * 0.075, 4, 9),
        baseGlass: clamp(cupH * 0.085, 9, 15),
        row: 1,
      });
    }

    const botSpan = cupW * botCount + gap * (botCount - 1);
    const botStartX = (w - botSpan) * 0.5 + cupW * 0.5;
    for (let i = 0; i < botCount; i++) {
      this.layouts.push({
        x: botStartX + i * (cupW + gap),
        baseY: botY,
        width: cupW,
        bottomWidth: cupW * 0.78,
        height: cupH,
        innerPadX: clamp(cupW * 0.075, 4, 9),
        baseGlass: clamp(cupH * 0.085, 9, 15),
        row: 0,
      });
    }
  }

  public update(dt: number, snap: SceneSnapshot): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += safeDt;
    this.ensureMotions(snap.cups.length);
    this.computeLayouts(snap.cups.length, snap.capacity);

    // Sync cafe location theme automatically every 5 levels with smooth cross-fade
    const targetThemeIdx = getWorldThemeIndex(snap.level ?? 1);
    if (!this.themeInitialized) {
      this.themeInitialized = true;
      this.currentThemeIdx = targetThemeIdx;
      this.prevThemeIdx = null;
      this.themeBlend = 1;
    } else if (targetThemeIdx !== this.currentThemeIdx) {
      this.prevThemeIdx = this.currentThemeIdx;
      this.currentThemeIdx = targetThemeIdx;
      this.themeBlend = snap.reducedMotion ? 1 : 0;
    }
    if (this.themeBlend < 1) {
      this.themeBlend = Math.min(1, this.themeBlend + safeDt / 1.15);
      if (this.themeBlend >= 1) {
        this.prevThemeIdx = null;
      }
    }

    const motionScale = snap.reducedMotion ? 0.25 : 1;

    // Update drifting sunlit dust motes / fireflies
    for (const d of this.dust) {
      d.x += d.vx * safeDt * motionScale;
      d.y += d.vy * safeDt * motionScale;
      if (d.y < -0.02) {
        d.y = 0.78;
        d.x = Math.random();
      }
      if (d.x > 1.04) d.x = -0.04;
      if (d.x < -0.04) d.x = 1.04;
    }

    // Update gentle window rain streaks & sliding drops
    if (this.isThemeVisible('rainy_window')) {
      for (const r of this.rain) {
        r.y += r.speed * safeDt * motionScale;
        r.x -= r.speed * 0.22 * safeDt * motionScale;
        if (r.y > 0.86 || r.x < -0.05) {
          r.y = -0.06 - Math.random() * 0.12;
          r.x = 0.05 + Math.random() * 0.62;
        }
      }
      for (const drop of this.windowDrops) {
        drop.y += drop.speed * safeDt * motionScale;
        drop.x += Math.sin(this.time * 1.4 + drop.phase) * 0.002 * safeDt;
        if (drop.y > 0.74) {
          drop.y = 0.02 + Math.random() * 0.1;
          drop.x = 0.02 + Math.random() * 0.5;
        }
      }
    }

    // Update warm bokeh orbs for Evening Bistro
    if (this.isThemeVisible('evening_bistro')) {
      for (const b of this.bokeh) {
        b.x += b.vx * safeDt * motionScale;
        b.y += b.vy * safeDt * motionScale;
        if (b.y < 0.06) {
          b.y = 0.72;
          b.x = Math.random();
        }
        if (b.x > 1.04) b.x = -0.04;
        if (b.x < -0.04) b.x = 1.04;
      }
    }

    // Update spring motion for each glass cup
    for (let i = 0; i < snap.cups.length; i++) {
      const m = this.motions[i];
      const isSelected = snap.selected === i && !this.pourAnim;
      const targetLift = isSelected ? 1 : 0;
      const stiffness = snap.reducedMotion ? 260 : 170;
      const damping = snap.reducedMotion ? 26 : 16;
      const liftAcc = (targetLift - m.lift) * stiffness - m.liftVel * damping;
      m.liftVel += liftAcc * safeDt;
      m.lift += m.liftVel * safeDt;

      // Damped liquid slosh spring
      const sloshAcc = -m.slosh * 48 - m.sloshVel * 4.5;
      m.sloshVel += sloshAcc * safeDt;
      m.slosh = clamp(m.slosh + m.sloshVel * safeDt, -0.35, 0.35);

      const targetPulse = snap.hovered === i || isSelected ? 1 : 0;
      m.pulse = lerp(m.pulse, targetPulse, Math.min(1, safeDt * 12));

      if (m.shake > 0) m.shake = Math.max(0, m.shake - safeDt);
      if (m.bounce > 0) m.bounce = Math.max(0, m.bounce - safeDt);
      if (m.glow > 0) m.glow = Math.max(0, m.glow - safeDt);
    }

    // Emit cozy rising steam wisps from hot drinks (extra gentle visibility on cooler/night scenes)
    const activeTheme = WORLD_THEMES[this.currentThemeIdx];
    this.steamTimer += safeDt;
    if (this.steamTimer > 0.24) {
      this.steamTimer = 0;
      for (let i = 0; i < snap.cups.length; i++) {
        const cup = snap.cups[i];
        if (cup.length === 0 || !this.layouts[i]) continue;
        const topDrink = DRINKS[cup[cup.length - 1]];
        if (!topDrink.isHot) continue;
        const complete = isCupComplete(cup, snap.capacity, snap.hidden?.[i]);
        const chance = complete ? 0.72 : 0.36;
        if (Math.random() < chance) {
          const l = this.layouts[i];
          const liftY = (this.motions[i]?.lift ?? 0) * l.height * 0.16;
          this.particles.push({
            x: l.x + (Math.random() - 0.5) * l.width * 0.42,
            y: l.baseY - l.height - liftY - 6,
            vx: (Math.random() - 0.5) * 12,
            vy: -21 - Math.random() * 19,
            r: complete ? 6.5 + Math.random() * 8.5 : 4.8 + Math.random() * 5.8,
            color: '#FFF8EA',
            alpha: Math.min(0.4, (complete ? 0.28 : 0.18) * activeTheme.steamOpacityBoost),
            life: 0,
            maxLife: 2.0 + Math.random() * 0.95,
            kind: 'steam',
            rot: Math.random() * Math.PI * 2,
            vrot: 0,
          });
        }
      }
    }

    // Advance pouring animation state machine
    if (this.pourAnim) {
      const p = this.pourAnim;
      p.elapsed += safeDt;
      const t = clamp(p.elapsed / p.totalDuration, 0, 1);

      const moveInEnd = 0.26;
      const pourEnd = 0.72;

      if (t >= moveInEnd && !p.streamStarted) {
        p.streamStarted = true;
        const fillStart = p.dstBeforeLen / snap.capacity;
        const fillEnd = (p.dstBeforeLen + p.amount) / snap.capacity;
        const streamDur = p.totalDuration * (pourEnd - moveInEnd);
        this._pendingCallbacks?.onPourStartSound(streamDur, fillStart, fillEnd);
      }

      if (t >= moveInEnd && t <= pourEnd) {
        const pourFrac = (t - moveInEnd) / (pourEnd - moveInEnd);
        const dstLayout = this.layouts[p.to];
        const drinkDef = DRINKS[p.drink];

        // Dynamic sloshing inside both glasses
        this.motions[p.to].sloshVel += Math.sin(this.time * 26) * safeDt * 18;
        this.motions[p.from].sloshVel += Math.cos(this.time * 18) * safeDt * 8;

        // Splash droplets & micro bubbles inside receiving cup
        p.splashTimer += safeDt;
        if (dstLayout && p.splashTimer > 0.042) {
          p.splashTimer = 0;
          const surfaceLevel = p.dstBeforeLen + p.amount * pourFrac;
          const innerTop = dstLayout.baseY - dstLayout.height + dstLayout.height * 0.06;
          const innerBottom = dstLayout.baseY - dstLayout.baseGlass;
          const surfaceY = lerp(
            innerBottom,
            innerTop + 8,
            surfaceLevel / snap.capacity,
          );
          for (let s = 0; s < 2; s++) {
            this.particles.push({
              x: dstLayout.x + (Math.random() - 0.5) * 14,
              y: surfaceY,
              vx: (Math.random() - 0.5) * 85,
              vy: -45 - Math.random() * 65,
              r: 1.8 + Math.random() * 2.5,
              color: s === 0 ? drinkDef.highlight : drinkDef.light,
              alpha: 0.92,
              life: 0,
              maxLife: 0.34 + Math.random() * 0.16,
              kind: 'drop',
              rot: 0,
              vrot: 0,
            });
          }
        }
      }

      if (t >= pourEnd && !p.finished) {
        p.finished = true;
        // Commit logical pour right as the source cup lifts upright back home
        this._pendingCallbacks?.onPourCommit(p.from, p.to, p.completesDst);
        this.motions[p.to].sloshVel += (p.dir === 1 ? -1 : 1) * 3.8;
        if (p.completesDst) {
          this.motions[p.to].glow = 1.35;
          this.motions[p.to].bounce = 0.36;
          const dstL = this.layouts[p.to];
          if (dstL) {
            const goldPalette = ['#FFF7C2', '#FFD166', '#FFE58F', '#F5A623', DRINKS[p.drink].highlight];
            for (let k = 0; k < 32; k++) {
              const isFountain = k < 14;
              const ang = isFountain
                ? -Math.PI * 0.5 + (Math.random() - 0.5) * 1.15
                : (Math.PI * 2 * k) / 18 + Math.random() * 0.25;
              const spd = isFountain ? 140 + Math.random() * 150 : 85 + Math.random() * 115;
              this.particles.push({
                x: dstL.x + (Math.random() - 0.5) * dstL.width * 0.42,
                y: isFountain ? dstL.baseY - dstL.height + 6 : dstL.baseY - dstL.height * 0.52,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - (isFountain ? 45 : 30),
                r: 3.4 + Math.random() * 4.2,
                color: goldPalette[k % goldPalette.length],
                alpha: 1,
                life: 0,
                maxLife: 0.8 + Math.random() * 0.45,
                kind: 'sparkle',
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 7.5,
              });
            }
          }
        }
      }

      if (t >= 1) {
        const fromIdx = p.from;
        this.pourAnim = null;
        this.triggerCupBounce(fromIdx);
        this._pendingCallbacks?.onPutDownSound();
        this._pendingCallbacks = null;
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += safeDt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const pFrac = pt.life / pt.maxLife;
      if (pt.kind === 'drop') {
        pt.vy += 380 * safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.alpha = 1 - pFrac;
      } else if (pt.kind === 'sparkle') {
        pt.vy += 120 * safeDt;
        pt.vx *= 0.96;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.rot += pt.vrot * safeDt;
        pt.alpha = 1 - pFrac * pFrac;
      } else if (pt.kind === 'petal') {
        pt.vy += 160 * safeDt;
        pt.vx += Math.sin(this.time * 4 + i) * 25 * safeDt;
        pt.vx *= 0.985;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.rot += pt.vrot * safeDt;
        pt.alpha = pFrac < 0.7 ? 1 : (1 - pFrac) / 0.3;
      } else if (pt.kind === 'confetti') {
        pt.vy += 245 * safeDt;
        pt.vx *= 0.978;
        pt.vx += Math.sin(this.time * 5.2 + i) * 42 * safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.rot += pt.vrot * safeDt;
        pt.tilt = (pt.tilt ?? 0) + (pt.vtilt ?? 5) * safeDt;
        pt.alpha = pFrac < 0.72 ? 1 : (1 - pFrac) / 0.28;
      } else if (pt.kind === 'steam') {
        pt.x += Math.sin(this.time * 2 + pt.rot) * 10 * safeDt + pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.r += 11 * safeDt;
        pt.alpha = Math.sin(pFrac * Math.PI) * 0.2;
      }
    }

    if (snap.won && !this.winBurstDone) {
      this.triggerWinCelebration();
    }
    if (!snap.won && this.winBurstDone && !isSolved(snap.cups)) {
      this.winBurstDone = false;
    }
  }

  public render(ctx: CanvasRenderingContext2D, snap: SceneSnapshot): void {
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawBackdrop(ctx, snap.reducedMotion);
    this.drawThemeAtmosphere(ctx, snap.reducedMotion);

    // Draw unlocked & active cafe decorations behind the glasses
    this.drawCafeDecorations(ctx, snap.activeDecor, snap.appTitle);

    // Subtle floating wooden shelf bar when rendering 2 rows (6–8 cups on compact screens)
    if (this.upperShelfY !== null) {
      this.drawUpperShelfLedge(ctx, this.upperShelfY);
    }

    // Draw cork coasters & contact shadows for every cup slot
    for (let i = 0; i < this.layouts.length; i++) {
      const l = this.layouts[i];
      const isSourcePouring = this.pourAnim?.from === i;
      const liftFrac = isSourcePouring ? 1 : this.motions[i]?.lift ?? 0;
      const isValidTarget =
        snap.selected !== null &&
        snap.selected !== i &&
        !this.pourAnim &&
        canPour(snap.cups, snap.selected, i, snap.capacity);
      this.drawCoaster(ctx, l, liftFrac, isValidTarget, snap.selected === i && !this.pourAnim);
    }

    // Draw gentle golden steam behind garnishes
    this.drawParticlesByKind(ctx, 'steam');

    // Draw upper row cups first so front row overlaps naturally when pouring
    const drawOrder = [...snap.cups.keys()].sort(
      (a, b) => (this.layouts[b]?.row ?? 0) - (this.layouts[a]?.row ?? 0),
    );
    for (const i of drawOrder) {
      if (this.pourAnim && this.pourAnim.from === i) continue;
      this.drawStaticOrReceivingCup(ctx, i, snap);
    }

    // Draw active pouring stream & animated tilted glass on top
    if (this.pourAnim) {
      this.drawPouringSequence(ctx, snap);
    }

    // Draw animated Hint arc if requested
    if (snap.hint && !this.pourAnim && !snap.won) {
      const [hFrom, hTo] = snap.hint;
      if (this.layouts[hFrom] && this.layouts[hTo]) {
        this.drawHintArc(ctx, this.layouts[hFrom], this.layouts[hTo]);
      }
    }

    // Subtle Level 1 tutorial hand animation guiding player from one cup to another
    if (snap.tutorialMove && !this.pourAnim && !snap.won) {
      const [tFrom, tTo] = snap.tutorialMove;
      if (this.layouts[tFrom] && this.layouts[tTo]) {
        this.drawTutorialHand(
          ctx,
          this.layouts[tFrom],
          this.layouts[tTo],
          snap.selected === tFrom,
          snap.reducedMotion,
        );
      }
    }

    // Foreground droplets, sparkles, petals, confetti
    this.drawParticlesByKind(ctx, 'drop');
    this.drawParticlesByKind(ctx, 'confetti');
    this.drawParticlesByKind(ctx, 'sparkle');
    this.drawParticlesByKind(ctx, 'petal');

    ctx.restore();
  }

  private isThemeVisible(id: WorldThemeDef['id']): boolean {
    if (WORLD_THEMES[this.currentThemeIdx]?.id === id) return true;
    if (this.prevThemeIdx !== null && WORLD_THEMES[this.prevThemeIdx]?.id === id) return true;
    return false;
  }

  private drawSingleThemeBackdrop(
    ctx: CanvasRenderingContext2D,
    themeIdx: number,
    alpha: number,
  ): void {
    const theme = WORLD_THEMES[themeIdx] ?? WORLD_THEMES[0];
    const slot = this.themeImages[themeIdx];
    const w = this.width;
    const h = this.height;
    const isPortrait = h > w * 1.08;

    const img = slot
      ? isPortrait
        ? slot.mobileLoaded && slot.mobile
          ? slot.mobile
          : slot.wideLoaded
            ? slot.wide
            : null
        : slot.wideLoaded
          ? slot.wide
          : slot.mobileLoaded && slot.mobile
            ? slot.mobile
            : null
      : null;

    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // Painted themed fallback cafe backdrop underneath (zero broken-image risk)
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    wallGrad.addColorStop(0, theme.wallTop);
    wallGrad.addColorStop(0.55, theme.wallMid);
    wallGrad.addColorStop(1, theme.wallBot);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    const counterY = this.counterTopY - h * 0.08;
    const woodGrad = ctx.createLinearGradient(0, counterY, 0, h);
    woodGrad.addColorStop(0, theme.woodTop);
    woodGrad.addColorStop(0.45, theme.woodMid);
    woodGrad.addColorStop(1, theme.woodBot);
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, counterY, w, h - counterY);

    if (img) {
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const canvasAspect = w / h;
      let drawW = w;
      let drawH = h;
      let drawX = 0;
      let drawY = 0;

      if (canvasAspect > imgAspect) {
        drawW = w;
        drawH = w / imgAspect;
        drawX = 0;
        // Anchor toward bottom so wooden counter aligns smoothly under the coasters
        drawY = h - drawH;
      } else {
        drawH = h;
        drawW = h * imgAspect;
        drawX = (w - drawW) * 0.5;
        drawY = 0;
      }
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }

    // Gentle living atmosphere wash
    ctx.fillStyle = theme.atmosphereWashRgba;
    ctx.fillRect(0, 0, w, h);

    // Soft warm stage glow behind cups so liquids stay crisp on every background
    const stageGlow = ctx.createRadialGradient(
      w * 0.5,
      this.counterTopY - h * 0.16,
      20,
      w * 0.5,
      this.counterTopY - h * 0.16,
      Math.max(w * 0.48, 280),
    );
    stageGlow.addColorStop(0, theme.stageGlowRgba);
    stageGlow.addColorStop(1, 'rgba(255, 224, 168, 0)');
    ctx.fillStyle = stageGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, reducedMotion: boolean): void {
    const w = this.width;
    const h = this.height;
    const easedBlend = reducedMotion ? 1 : easeInOutCubic(this.themeBlend);

    if (this.prevThemeIdx !== null && easedBlend < 1) {
      this.drawSingleThemeBackdrop(ctx, this.prevThemeIdx, 1);
      this.drawSingleThemeBackdrop(ctx, this.currentThemeIdx, easedBlend);
    } else {
      this.drawSingleThemeBackdrop(ctx, this.currentThemeIdx, 1);
    }

    // Subtle soft breathing lighting pulse for living warmth
    if (!reducedMotion) {
      const breathe = 0.025 + 0.02 * Math.sin(this.time * 0.72);
      ctx.save();
      ctx.fillStyle = `rgba(255, 226, 178, ${breathe.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h * 0.8);
      ctx.restore();
    }

    // Subtle atmospheric vignette so top header stays crisp across all 5 locations
    const topScrim = ctx.createLinearGradient(0, 0, 0, 128);
    topScrim.addColorStop(0, 'rgba(20, 13, 9, 0.58)');
    topScrim.addColorStop(0.65, 'rgba(20, 13, 9, 0.22)');
    topScrim.addColorStop(1, 'rgba(20, 13, 9, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, w, 128);

    // Subtle lower wood apron shading for clean drink legend & toolbar contrast
    const botScrim = ctx.createLinearGradient(0, this.counterTopY + 12, 0, h);
    botScrim.addColorStop(0, 'rgba(18, 10, 6, 0)');
    botScrim.addColorStop(0.6, 'rgba(18, 10, 6, 0.44)');
    botScrim.addColorStop(1, 'rgba(15, 8, 4, 0.74)');
    ctx.fillStyle = botScrim;
    ctx.fillRect(0, this.counterTopY + 12, w, h - (this.counterTopY + 12));
  }

  private drawThemeAtmosphere(ctx: CanvasRenderingContext2D, reducedMotion: boolean): void {
    const easedBlend = reducedMotion ? 1 : easeInOutCubic(this.themeBlend);
    if (this.prevThemeIdx !== null && easedBlend < 1) {
      this.drawSingleThemeEffects(ctx, WORLD_THEMES[this.prevThemeIdx], 1 - easedBlend, reducedMotion);
      this.drawSingleThemeEffects(ctx, WORLD_THEMES[this.currentThemeIdx], easedBlend, reducedMotion);
    } else {
      this.drawSingleThemeEffects(ctx, WORLD_THEMES[this.currentThemeIdx], 1, reducedMotion);
    }
  }

  private drawSingleThemeEffects(
    ctx: CanvasRenderingContext2D,
    theme: WorldThemeDef,
    alpha: number,
    reducedMotion: boolean,
  ): void {
    if (alpha <= 0.01) return;
    const w = this.width;
    const h = this.height;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);

    if (theme.id === 'sunny_morning') {
      // Warm golden morning sunlight rays gently pulsing through the left window
      const pulse = reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(this.time * 0.9);
      const beam = ctx.createLinearGradient(0, 0, w * 0.65, h * 0.86);
      beam.addColorStop(0, `rgba(255, 236, 178, ${(0.14 * pulse).toFixed(3)})`);
      beam.addColorStop(0.55, `rgba(255, 222, 148, ${(0.055 * pulse).toFixed(3)})`);
      beam.addColorStop(1, 'rgba(255, 220, 148, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.44, 0);
      ctx.lineTo(w * 0.8, h * 0.88);
      ctx.lineTo(w * 0.08, h * 0.88);
      ctx.closePath();
      ctx.fill();

      // Secondary crisp shaft
      ctx.beginPath();
      ctx.moveTo(w * 0.08, 0);
      ctx.lineTo(w * 0.24, 0);
      ctx.lineTo(w * 0.56, h * 0.84);
      ctx.lineTo(w * 0.34, h * 0.84);
      ctx.closePath();
      ctx.fillStyle = `rgba(255, 245, 206, ${(0.065 * pulse).toFixed(3)})`;
      ctx.fill();

      this.drawMotes(ctx, theme.moteRgb, 1, false);
    } else if (theme.id === 'rainy_window') {
      // Soft diagonal rain streaks drifting across the window area (left ~56% on wide, full upper on portrait)
      const isPortrait = h > w * 1.08;
      const winRight = isPortrait ? w : w * 0.56;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, winRight, this.counterTopY - 8);
      ctx.clip();

      ctx.strokeStyle = 'rgba(218, 236, 255, 0.32)';
      ctx.lineCap = 'round';
      for (const r of this.rain) {
        const rx = (r.x / 0.62) * winRight;
        const ry = r.y * this.counterTopY;
        ctx.globalAlpha = clamp(alpha * r.alpha * 1.5, 0, 0.42);
        ctx.lineWidth = r.width;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - r.len * 0.24, ry + r.len);
        ctx.stroke();
      }

      // Soft glistening condensation drops sliding gently down the glass
      for (const drop of this.windowDrops) {
        const dx = (drop.x / 0.52) * winRight;
        const dy = drop.y * this.counterTopY;
        ctx.globalAlpha = clamp(alpha * 0.28, 0, 0.32);
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.ellipse(dx, dy, drop.r * 0.72, drop.r * 1.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Subtle cool mist vs warm cozy counter balance
      const lampGlow = ctx.createRadialGradient(
        w * 0.72,
        this.counterTopY - h * 0.38,
        10,
        w * 0.72,
        this.counterTopY - h * 0.38,
        w * 0.38,
      );
      lampGlow.addColorStop(0, 'rgba(255, 206, 128, 0.14)');
      lampGlow.addColorStop(1, 'rgba(255, 198, 110, 0)');
      ctx.fillStyle = lampGlow;
      ctx.fillRect(0, 0, w, this.counterTopY);

      this.drawMotes(ctx, theme.moteRgb, 0.55, false);
    } else if (theme.id === 'evening_bistro') {
      // Twinkling warm twilight string lights draped delicately across the ceiling
      const topY = Math.max(46, h * 0.068);
      const sag = clamp(h * 0.055, 24, 48);
      const count = w < 520 ? 8 : 13;

      ctx.strokeStyle = 'rgba(28, 18, 16, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, topY - 4);
      ctx.quadraticCurveTo(w * 0.25, topY + sag, w * 0.5, topY + 6);
      ctx.quadraticCurveTo(w * 0.75, topY + sag, w + 6, topY - 4);
      ctx.stroke();

      for (let i = 1; i < count; i++) {
        const u = i / count;
        const seg = u < 0.5 ? u * 2 : (u - 0.5) * 2;
        const x = u * w;
        const p0y = u < 0.5 ? topY - 4 : topY + 6;
        const p1y = topY + sag;
        const p2y = u < 0.5 ? topY + 6 : topY - 4;
        const y = (1 - seg) * (1 - seg) * p0y + 2 * (1 - seg) * seg * p1y + seg * seg * p2y;

        const twinkle = reducedMotion ? 0.9 : 0.72 + 0.28 * Math.sin(this.time * 2.6 + i * 1.41);
        const halo = ctx.createRadialGradient(x, y + 4, 1, x, y + 4, 28 * twinkle);
        halo.addColorStop(0, `rgba(255, 234, 164, ${(0.55 * alpha).toFixed(3)})`);
        halo.addColorStop(0.42, `rgba(255, 192, 88, ${(0.24 * alpha).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(255, 192, 88, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y + 4, 28 * twinkle, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 248, 212, ${(0.86 * twinkle * alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y + 4, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft warm drifting twilight bokeh orbs
      for (const b of this.bokeh) {
        const pulse = reducedMotion ? 0.8 : 0.55 + 0.45 * Math.sin(this.time * 1.3 + b.phase);
        ctx.globalAlpha = clamp(alpha * 0.14 * pulse, 0, 0.2);
        ctx.fillStyle = b.warm ? '#FFD890' : '#E9D5FF';
        ctx.beginPath();
        ctx.arc(b.x * w, b.y * h, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = clamp(alpha, 0, 1);
      this.drawMotes(ctx, theme.moteRgb, 0.95, true);
    } else if (theme.id === 'sunset_beach') {
      // Soft pink-orange sunset sun-glow pulsing over the horizon
      const pulse = reducedMotion ? 1 : 0.88 + 0.12 * Math.sin(this.time * 0.85);
      const sunGlow = ctx.createRadialGradient(
        w * 0.5,
        this.counterTopY - h * 0.34,
        12,
        w * 0.5,
        this.counterTopY - h * 0.34,
        w * 0.46,
      );
      sunGlow.addColorStop(0, `rgba(255, 208, 138, ${(0.22 * pulse).toFixed(3)})`);
      sunGlow.addColorStop(0.45, `rgba(255, 132, 118, ${(0.1 * pulse).toFixed(3)})`);
      sunGlow.addColorStop(1, 'rgba(255, 128, 114, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, this.counterTopY);

      // Gentle shimmering golden glints across the ocean horizon band
      const horizonY = this.counterTopY - h * 0.16;
      for (let i = 0; i < 12; i++) {
        const sx = w * (0.28 + (i / 11) * 0.44) + Math.sin(this.time * 0.9 + i) * 8;
        const sy = horizonY + (i % 3) * 14;
        const shimmer = reducedMotion ? 0.5 : 0.25 + 0.75 * Math.max(0, Math.sin(this.time * 2.2 + i * 1.7));
        ctx.fillStyle = `rgba(255, 240, 198, ${(0.36 * shimmer).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 14 + (i % 3) * 6, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gently swaying palm leaf silhouettes framing upper left & right corners
      this.drawSwayingPalmFrond(ctx, -10, -8, 1, reducedMotion);
      this.drawSwayingPalmFrond(ctx, w + 10, -8, -1, reducedMotion);

      this.drawMotes(ctx, theme.moteRgb, 0.9, false);
    } else if (theme.id === 'starry_rooftop') {
      // Twinkling night sky stars across the upper rooftop sky
      for (const s of this.stars) {
        const twinkle = reducedMotion ? 0.75 : 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
        const sx = s.x * w;
        const sy = s.y * h;
        ctx.fillStyle = `rgba(240, 246, 255, ${(0.82 * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r * (0.75 + twinkle * 0.3), 0, Math.PI * 2);
        ctx.fill();

        if (s.cross && twinkle > 0.72) {
          ctx.strokeStyle = `rgba(255, 250, 232, ${((twinkle - 0.72) * 2.2).toFixed(3)})`;
          ctx.lineWidth = 1;
          const arm = s.r * 3.4;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }

      // Rare subtle shooting star gliding calmly across the sky every ~11s
      if (!reducedMotion) {
        const cycle = this.time % 11.5;
        if (cycle < 1.1) {
          const p = cycle / 1.1;
          const x1 = lerp(w * 0.78, w * 0.36, p);
          const y1 = lerp(h * 0.08, h * 0.25, p);
          const fade = Math.sin(p * Math.PI);
          const tailGrad = ctx.createLinearGradient(x1, y1, x1 + 68, y1 - 28);
          tailGrad.addColorStop(0, `rgba(255, 252, 236, ${(0.82 * fade).toFixed(3)})`);
          tailGrad.addColorStop(1, 'rgba(255, 252, 236, 0)');
          ctx.strokeStyle = tailGrad;
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x1 + 68, y1 - 28);
          ctx.stroke();
        }
      }

      // Warm softly glowing floating fireflies drifting over the rooftop lounge
      this.drawMotes(ctx, theme.moteRgb, 1.35, true);
    }

    ctx.restore();
  }

  private drawSwayingPalmFrond(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    anchorY: number,
    side: 1 | -1,
    reducedMotion: boolean,
  ): void {
    const w = this.width;
    const isPortrait = this.height > w * 1.08;
    const reach = clamp(w * (isPortrait ? 0.34 : 0.22), 115, 240);
    const sway = reducedMotion ? 0 : Math.sin(this.time * 0.85 + side) * 0.045;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(side, 1);
    ctx.rotate(0.42 + sway);

    // Soft silhouetted palm spine
    ctx.strokeStyle = 'rgba(42, 28, 22, 0.56)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(reach * 0.52, -reach * 0.08, reach, reach * 0.22);
    ctx.stroke();

    // Soft individual fronds sweeping gently downward
    const leafCount = 9;
    ctx.fillStyle = 'rgba(48, 34, 24, 0.44)';
    for (let i = 1; i <= leafCount; i++) {
      const t = i / (leafCount + 0.4);
      const bx = t * reach;
      const by = (1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * (-reach * 0.08) + t * t * (reach * 0.22);
      const leafLen = (1 - Math.abs(t - 0.5) * 0.85) * reach * 0.36;
      const droop = 0.55 + t * 0.48 + (reducedMotion ? 0 : Math.sin(this.time * 1.2 + i * 0.5) * 0.04);

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(droop);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(leafLen * 0.45, -7, leafLen, 2);
      ctx.quadraticCurveTo(leafLen * 0.45, 9, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawMotes(
    ctx: CanvasRenderingContext2D,
    rgb: string,
    intensity: number,
    isFirefly: boolean,
  ): void {
    const w = this.width;
    const h = this.height;
    for (const d of this.dust) {
      const twinkle = 0.48 + 0.52 * Math.sin(this.time * (isFirefly ? 2.4 : 1.8) + d.phase);
      const mx = d.x * w + (isFirefly ? Math.sin(this.time * 0.9 + d.phase) * 9 : 0);
      const my = d.y * h + (isFirefly ? Math.cos(this.time * 0.75 + d.phase) * 6 : 0);

      if (isFirefly) {
        const glowR = d.r * 5.2;
        const glow = ctx.createRadialGradient(mx, my, 0.5, mx, my, glowR);
        glow.addColorStop(0, `rgba(${rgb}, ${(clamp(d.alpha * twinkle * intensity * 1.35, 0, 0.85)).toFixed(3)})`);
        glow.addColorStop(0.4, `rgba(${rgb}, ${(clamp(d.alpha * twinkle * intensity * 0.42, 0, 0.35)).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mx, my, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = `rgba(${rgb}, ${(clamp(d.alpha * twinkle * intensity, 0, 0.92)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, isFirefly ? d.r * 0.85 : d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCoaster(
    ctx: CanvasRenderingContext2D,
    l: CupLayout,
    liftFrac: number,
    isValidTarget: boolean,
    isSelected: boolean,
  ): void {
    const rx = l.bottomWidth * 0.64;
    const ry = clamp(l.bottomWidth * 0.14, 9, 15);
    const cy = l.baseY + 2;

    ctx.save();
    // Soft ambient coaster shadow on wood
    ctx.fillStyle = 'rgba(20, 9, 4, 0.45)';
    ctx.beginPath();
    ctx.ellipse(l.x + 2, cy + 5, rx * 1.07, ry * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cork coaster side thickness
    ctx.fillStyle = '#734B2E';
    ctx.beginPath();
    ctx.ellipse(l.x, cy + 3.5, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cork coaster top surface
    const corkGrad = ctx.createRadialGradient(
      l.x - rx * 0.2,
      cy - ry * 0.2,
      2,
      l.x,
      cy,
      rx,
    );
    corkGrad.addColorStop(0, '#B98A5C');
    corkGrad.addColorStop(0.75, '#9A6C43');
    corkGrad.addColorStop(1, '#7D532F');
    ctx.fillStyle = corkGrad;
    ctx.beginPath();
    ctx.ellipse(l.x, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle inset ring on coaster
    ctx.strokeStyle = 'rgba(65, 36, 16, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(l.x, cy, rx * 0.84, ry * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Glass contact shadow on top of coaster (shrinks/softens when lifted)
    const shScale = lerp(1, 0.62, clamp(liftFrac, 0, 1));
    const shAlpha = lerp(0.38, 0.14, clamp(liftFrac, 0, 1));
    ctx.fillStyle = `rgba(22, 10, 4, ${shAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(l.x, cy - 0.5, l.bottomWidth * 0.49 * shScale, ry * 0.68 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Valid target soft golden invitation ring
    if (isValidTarget) {
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 5.2);
      ctx.strokeStyle = `rgba(255, 224, 138, ${(0.55 + pulse * 0.35).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(l.x, cy, rx * (1.06 + pulse * 0.04), ry * (1.14 + pulse * 0.06), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isSelected) {
      ctx.strokeStyle = 'rgba(255, 232, 168, 0.68)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(l.x, cy, rx * 1.05, ry * 1.1, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawStaticOrReceivingCup(
    ctx: CanvasRenderingContext2D,
    idx: number,
    snap: SceneSnapshot,
  ): void {
    const l = this.layouts[idx];
    if (!l) return;
    const m = this.motions[idx];
    const cup = snap.cups[idx];

    const shakeX =
      m.shake > 0
        ? Math.sin(m.shake * 52) * Math.min(1, m.shake * 3.2) * 8
        : 0;
    const bounceFrac = m.bounce > 0 ? Math.sin((1 - m.bounce / 0.28) * Math.PI) : 0;
    const scaleX = 1 + bounceFrac * 0.032;
    const scaleY = 1 - bounceFrac * 0.028;

    const liftY = m.lift * l.height * 0.16;
    const centerX = l.x + shakeX;
    const bottomY = l.baseY - liftY;

    // If this cup is actively receiving liquid right now, animate rising top layer
    let extraLayer: { drink: DrinkId; frac: number } | null = null;
    if (this.pourAnim && this.pourAnim.to === idx) {
      const t = clamp(this.pourAnim.elapsed / this.pourAnim.totalDuration, 0, 1);
      const moveInEnd = 0.26;
      const pourEnd = 0.72;
      if (t >= moveInEnd && t < pourEnd) {
        const pf = (t - moveInEnd) / (pourEnd - moveInEnd);
        extraLayer = {
          drink: this.pourAnim.drink,
          frac: this.pourAnim.amount * pf,
        };
      }
    }

    const isSelected = snap.selected === idx && !this.pourAnim;
    const isValidTarget =
      snap.selected !== null &&
      snap.selected !== idx &&
      !this.pourAnim &&
      canPour(snap.cups, snap.selected, idx, snap.capacity);
    const complete = isCupComplete(cup, snap.capacity, snap.hidden?.[idx]);

    ctx.save();
    ctx.translate(centerX, bottomY);
    ctx.scale(scaleX, scaleY);

    // Subtle celebratory aura behind pure completed cup
    if (complete || m.glow > 0) {
      const glowStrength = complete ? 0.28 + 0.08 * Math.sin(this.time * 2.8 + idx) : 0;
      const burst = m.glow > 0 ? m.glow * 0.35 : 0;
      const halo = ctx.createRadialGradient(
        0,
        -l.height * 0.5,
        l.width * 0.15,
        0,
        -l.height * 0.5,
        l.height * 0.7,
      );
      const d = DRINKS[cup[0]];
      halo.addColorStop(0, d.highlight);
      halo.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.globalAlpha = Math.min(0.65, glowStrength + burst);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -l.height * 0.5, l.height * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    this.drawGlassCupBody(ctx, l, cup, snap.capacity, {
      slosh: m.slosh,
      seedIdx: idx,
      selected: isSelected,
      validTarget: isValidTarget,
      hovered: snap.hovered === idx && !this.pourAnim,
      extraLayer,
      drainTop: null,
      tiltRad: 0,
      showGarnish: complete && !extraLayer,
      hidden: snap.hidden?.[idx],
    });

    ctx.restore();
  }

  private drawPouringSequence(ctx: CanvasRenderingContext2D, snap: SceneSnapshot): void {
    const p = this.pourAnim!;
    const srcL = this.layouts[p.from];
    const dstL = this.layouts[p.to];
    if (!srcL || !dstL) return;

    const t = clamp(p.elapsed / p.totalDuration, 0, 1);
    const moveInEnd = 0.26;
    const pourEnd = 0.72;

    const isPouringStream = t >= moveInEnd && t <= pourEnd;
    const pourFrac = isPouringStream
      ? (t - moveInEnd) / (pourEnd - moveInEnd)
      : t > pourEnd
        ? 1
        : 0;

    // Position the tilted source glass above the destination rim
    const hoverX = dstL.x - p.dir * (dstL.width * 0.58 + srcL.height * 0.25);
    const hoverY = dstL.baseY - dstL.height - srcL.width * 0.42;
    const maxTilt = p.dir * 1.18; // ~67 deg toward target

    let curX = srcL.x;
    let curY = srcL.baseY - srcL.height * 0.16;
    let tilt = 0;

    if (t < moveInEnd) {
      const k = easeInOutCubic(t / moveInEnd);
      curX = lerp(srcL.x, hoverX, k);
      curY = lerp(srcL.baseY - srcL.height * 0.16, hoverY, k) - Math.sin(k * Math.PI) * 34;
      tilt = lerp(0, maxTilt * 0.85, easeOutCubic(t / moveInEnd));
    } else if (t <= pourEnd) {
      // Tip slightly deeper as liquid drains out
      curX = hoverX + p.dir * pourFrac * 6;
      curY = hoverY + pourFrac * 8;
      tilt = maxTilt * lerp(0.85, 1.12, pourFrac);
    } else {
      const k = easeInOutCubic((t - pourEnd) / (1 - pourEnd));
      curX = lerp(hoverX + p.dir * 6, srcL.x, k);
      curY = lerp(hoverY + 8, srcL.baseY, k) - Math.sin(k * Math.PI) * 28;
      tilt = lerp(maxTilt * 1.12, 0, easeOutCubic((t - pourEnd) / (1 - pourEnd)));
    }

    // Pivot near the pouring lip so the stream originates reliably above target
    const srcCup = snap.cups[p.from];
    const drainAmount = p.finished ? 0 : p.amount * pourFrac;
    const effectiveCup = p.finished
      ? srcCup
      : srcCup;

    // Compute world coordinates of the source cup's pouring lip edge
    const lipLocalX = p.dir * (srcL.width * 0.48);
    const lipLocalY = -srcL.height + 4;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const lipWorldX = curX + lipLocalX * cosT - lipLocalY * sinT;
    const lipWorldY = curY + lipLocalX * sinT + lipLocalY * cosT;

    // Draw liquid stream BEHIND the tilted lip & into destination surface
    if (isPouringStream) {
      const drinkDef = DRINKS[p.drink];
      const dstTopY = dstL.baseY - dstL.height + dstL.height * 0.06;
      const dstBotY = dstL.baseY - dstL.baseGlass;
      const fillUnits = p.dstBeforeLen + p.amount * pourFrac;
      const surfaceY = lerp(dstBotY, dstTopY + 10, fillUnits / snap.capacity);
      const targetX = dstL.x - p.dir * 4;

      const taper =
        pourFrac < 0.08
          ? clamp(pourFrac / 0.08, 0, 1)
          : pourFrac > 0.9
            ? clamp((1 - pourFrac) / 0.1, 0, 1)
            : 1;
      const streamWidth = Math.max(0, clamp(srcL.width * 0.11, 7, 13) * taper);

      ctx.save();
      const sGrad = ctx.createLinearGradient(lipWorldX, lipWorldY, targetX, surfaceY);
      sGrad.addColorStop(0, drinkDef.light);
      sGrad.addColorStop(0.55, drinkDef.mid);
      sGrad.addColorStop(1, drinkDef.dark);

      // Glossy main liquid stream ribbon
      ctx.strokeStyle = sGrad;
      ctx.lineWidth = Math.max(2, streamWidth);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lipWorldX, lipWorldY);
      ctx.quadraticCurveTo(
        lerp(lipWorldX, targetX, 0.72),
        lipWorldY + 14,
        targetX,
        surfaceY + 2,
      );
      ctx.stroke();

      // Inner bright specular filament running down the stream
      ctx.strokeStyle = drinkDef.highlight;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = Math.max(1.2, streamWidth * 0.28);
      ctx.beginPath();
      ctx.moveTo(lipWorldX - p.dir * 1.5, lipWorldY);
      ctx.quadraticCurveTo(
        lerp(lipWorldX, targetX, 0.68) - p.dir * 1.5,
        lipWorldY + 12,
        targetX - p.dir * 1.2,
        surfaceY + 1,
      );
      ctx.stroke();

      // Impact foam ring at surface contact point
      const foamRx = Math.max(1, streamWidth * 1.05 + Math.sin(this.time * 28) * 1.6);
      const foamRy = Math.max(1, 3.8 * Math.max(0.3, taper));
      ctx.globalAlpha = 0.85 * Math.max(0.25, taper);
      ctx.fillStyle = drinkDef.highlight;
      ctx.beginPath();
      ctx.ellipse(
        targetX,
        surfaceY + 1,
        foamRx,
        foamRy,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();
    }

    // Draw the animated source glass cup
    ctx.save();
    ctx.translate(curX, curY);
    ctx.rotate(tilt);

    this.drawGlassCupBody(ctx, srcL, effectiveCup, snap.capacity, {
      slosh: this.motions[p.from]?.slosh ?? 0,
      seedIdx: p.from,
      selected: false,
      validTarget: false,
      hovered: false,
      extraLayer: null,
      drainTop: p.finished ? null : drainAmount,
      tiltRad: tilt,
      showGarnish: false,
      hidden: snap.hidden?.[p.from],
    });

    ctx.restore();
  }

  private traceCupOuterPath(ctx: CanvasRenderingContext2D, l: CupLayout): void {
    const hwTop = l.width * 0.5;
    const hwBot = l.bottomWidth * 0.5;
    const r = clamp(l.bottomWidth * 0.16, 10, 16);
    ctx.beginPath();
    ctx.moveTo(-hwTop, -l.height);
    ctx.lineTo(hwTop, -l.height);
    ctx.lineTo(hwBot, -r);
    ctx.quadraticCurveTo(hwBot, 0, hwBot - r, 0);
    ctx.lineTo(-hwBot + r, 0);
    ctx.quadraticCurveTo(-hwBot, 0, -hwBot, -r);
    ctx.closePath();
  }

  private traceCupInnerPath(ctx: CanvasRenderingContext2D, l: CupLayout): void {
    const pad = l.innerPadX;
    const hwTop = l.width * 0.5 - pad;
    const hwBot = l.bottomWidth * 0.5 - pad;
    const botY = -l.baseGlass;
    const topY = -l.height + 5;
    const r = clamp(l.bottomWidth * 0.1, 6, 11);
    ctx.beginPath();
    ctx.moveTo(-hwTop, topY);
    ctx.lineTo(hwTop, topY);
    ctx.lineTo(hwBot, botY - r);
    ctx.quadraticCurveTo(hwBot, botY, hwBot - r, botY);
    ctx.lineTo(-hwBot + r, botY);
    ctx.quadraticCurveTo(-hwBot, botY, -hwBot, botY - r);
    ctx.closePath();
  }

  private drawGlassCupBody(
    ctx: CanvasRenderingContext2D,
    l: CupLayout,
    cup: CupState,
    capacity: number,
    opts: {
      slosh: number;
      seedIdx: number;
      selected: boolean;
      validTarget: boolean;
      hovered: boolean;
      extraLayer: { drink: DrinkId; frac: number } | null;
      drainTop: number | null;
      tiltRad: number;
      showGarnish: boolean;
      hidden?: boolean[];
    },
  ): void {
    const innerTopY = -l.height + l.height * 0.085;
    const innerBotY = -l.baseGlass;
    const usableH = innerBotY - innerTopY;
    const unitH = usableH / capacity;

    // 1. Back translucent glass tint
    ctx.save();
    this.traceCupOuterPath(ctx, l);
    const backGrad = ctx.createLinearGradient(-l.width * 0.5, 0, l.width * 0.5, 0);
    backGrad.addColorStop(0, 'rgba(255, 250, 240, 0.24)');
    backGrad.addColorStop(0.22, 'rgba(244, 248, 246, 0.08)');
    backGrad.addColorStop(0.75, 'rgba(244, 248, 246, 0.07)');
    backGrad.addColorStop(1, 'rgba(255, 248, 232, 0.22)');
    ctx.fillStyle = backGrad;
    ctx.fill();
    ctx.restore();

    // 2. Back half of the top rim ellipse
    const rimRx = l.width * 0.5;
    const rimRy = clamp(l.width * 0.1, 6, 11);
    ctx.save();
    ctx.strokeStyle = opts.selected
      ? 'rgba(255, 235, 166, 0.85)'
      : 'rgba(255, 252, 245, 0.45)';
    ctx.lineWidth = opts.selected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -l.height, rimRx, rimRy, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Build effective visible liquid layers (supports continuous drain, rise & mystery '?')
    const layers: { drink: DrinkId; units: number; mystery: boolean }[] = [];
    for (let i = 0; i < cup.length; i++) {
      layers.push({
        drink: cup[i],
        units: 1,
        mystery: Boolean(opts.hidden && opts.hidden[i]),
      });
    }
    if (opts.drainTop && opts.drainTop > 0) {
      let rem = opts.drainTop;
      while (rem > 0 && layers.length > 0) {
        const last = layers[layers.length - 1];
        if (last.units <= rem) {
          rem -= last.units;
          layers.pop();
        } else {
          last.units -= rem;
          rem = 0;
        }
      }
    }
    if (opts.extraLayer && opts.extraLayer.frac > 0) {
      layers.push({
        drink: opts.extraLayer.drink,
        units: opts.extraLayer.frac,
        mystery: false,
      });
    }

    // 4. Draw layered liquids clipped smoothly inside inner glass walls
    if (layers.length > 0) {
      ctx.save();
      this.traceCupInnerPath(ctx, l);
      ctx.clip();

      // Subtle counter-tilt for natural gravity feel while pouring
      const sloshWave = opts.slosh * l.width * 0.42 - Math.sin(opts.tiltRad) * l.width * 0.16;

      let cursorY = innerBotY;
      for (let i = 0; i < layers.length; i++) {
        const seg = layers[i];
        const segH = seg.units * unitH;
        const topY = cursorY - segH;
        const isTopLayer = i === layers.length - 1;
        const d = DRINKS[seg.drink];

        const nextIsSame =
          i < layers.length - 1 &&
          !seg.mystery &&
          !layers[i + 1].mystery &&
          layers[i + 1].drink === seg.drink;

        const wLeft = -l.width * 0.56;
        const wRight = l.width * 0.56;

        if (seg.mystery) {
          // Mystery '?' layer: cozy smoked plum-amber velvet veil with shimmering golden '?'
          const mg = ctx.createLinearGradient(-l.width * 0.45, topY, l.width * 0.45, cursorY);
          mg.addColorStop(0, '#5A3A63');
          mg.addColorStop(0.5, '#3E2547');
          mg.addColorStop(1, '#26152E');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.moveTo(wLeft, topY - 1);
          ctx.lineTo(wRight, topY - 1);
          ctx.lineTo(wRight, cursorY + 2.5);
          ctx.lineTo(wLeft, cursorY + 2.5);
          ctx.closePath();
          ctx.fill();

          // Soft traveling golden shimmer sheen inside the mystery band
          const shimmerX = ((this.time * 0.55 + opts.seedIdx * 0.27 + i * 0.19) % 1.4 - 0.2) * l.width - l.width * 0.5;
          const sheen = ctx.createLinearGradient(shimmerX - 16, topY, shimmerX + 16, cursorY);
          sheen.addColorStop(0, 'rgba(255,228,150,0)');
          sheen.addColorStop(0.5, 'rgba(255,228,150,0.22)');
          sheen.addColorStop(1, 'rgba(255,228,150,0)');
          ctx.fillStyle = sheen;
          ctx.fillRect(wLeft, topY, wRight - wLeft, segH + 1);

          // Glowing '?' badge centered cleanly inside layer
          const qPulse = 0.8 + 0.2 * Math.sin(this.time * 3.8 + opts.seedIdx + i * 1.3);
          const qSize = clamp(Math.min(segH * 0.72, l.width * 0.34), 13, 24);
          ctx.save();
          ctx.globalAlpha = qPulse;
          ctx.shadowColor = 'rgba(255, 214, 102, 0.85)';
          ctx.shadowBlur = 9;
          ctx.fillStyle = '#FFE89E';
          ctx.font = `800 ${qSize.toFixed(0)}px "Fraunces", Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?', 0, (topY + cursorY) * 0.5 + 1);
          ctx.restore();

          if (!isTopLayer) {
            ctx.strokeStyle = 'rgba(255, 224, 148, 0.45)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(wLeft, topY);
            ctx.quadraticCurveTo(0, topY + 2.2, wRight, topY);
            ctx.stroke();
          }
        } else {
          // Vertical + slightly lit horizontal shading inside glass
          const lg = ctx.createLinearGradient(-l.width * 0.45, topY, l.width * 0.45, cursorY);
          lg.addColorStop(0, d.light);
          lg.addColorStop(0.28, d.mid);
          lg.addColorStop(0.76, d.mid);
          lg.addColorStop(1, d.dark);
          ctx.fillStyle = lg;

          ctx.beginPath();
          if (isTopLayer) {
            ctx.moveTo(wLeft, topY - sloshWave * 0.55);
            ctx.quadraticCurveTo(
              0,
              topY + Math.sin(this.time * 4 + opts.seedIdx) * 1.4,
              wRight,
              topY + sloshWave * 0.55,
            );
          } else {
            ctx.moveTo(wLeft, topY - 1);
            ctx.lineTo(wRight, topY - 1);
          }
          ctx.lineTo(wRight, cursorY + 2.5);
          ctx.lineTo(wLeft, cursorY + 2.5);
          ctx.closePath();
          ctx.fill();

          // Subtle tactile texture specks / pulp / bubbles inside liquid for accessibility & richness
          this.drawLiquidTexture(ctx, d, l, topY, cursorY, opts.seedIdx * 100 + i * 17);

          // Crisp subtle boundary seam between distinct flavors
          if (!isTopLayer && !nextIsSame) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(wLeft, topY);
            ctx.quadraticCurveTo(0, topY + 2.5, wRight, topY);
            ctx.stroke();
          }
        }

        // Top glossy meniscus ellipse on the exposed surface
        if (isTopLayer) {
          ctx.save();
          const midTilt = -sloshWave * 0.008;
          ctx.translate(0, topY);
          ctx.rotate(clamp(midTilt, -0.25, 0.25));
          const menGrad = ctx.createLinearGradient(-l.width * 0.4, 0, l.width * 0.4, 0);
          menGrad.addColorStop(0, d.highlight);
          menGrad.addColorStop(0.55, d.light);
          menGrad.addColorStop(1, d.mid);
          ctx.fillStyle = menGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, l.width * 0.46, clamp(l.width * 0.075, 4, 8), 0, 0, Math.PI * 2);
          ctx.fill();

          // Soft froth/rim shine line
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, l.width * 0.39, clamp(l.width * 0.055, 3, 6), 0, 0.2, Math.PI - 0.2);
          ctx.stroke();
          ctx.restore();
        }

        cursorY = topY;
      }

      // Soft curved shading inside left & right glass edges for cylindrical volume
      const cylGrad = ctx.createLinearGradient(-l.width * 0.48, 0, l.width * 0.48, 0);
      cylGrad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
      cylGrad.addColorStop(0.16, 'rgba(255, 255, 255, 0)');
      cylGrad.addColorStop(0.84, 'rgba(0, 0, 0, 0)');
      cylGrad.addColorStop(1, 'rgba(20, 8, 2, 0.24)');
      ctx.fillStyle = cylGrad;
      ctx.fillRect(-l.width * 0.5, -l.height, l.width, l.height);

      ctx.restore();

      // Refractive color bounce inside the thick glass base slab!
      const bottomLayer = layers[0];
      const baseBounce = ctx.createLinearGradient(0, -l.baseGlass - 2, 0, 0);
      if (bottomLayer.mystery) {
        baseBounce.addColorStop(0, '#5A3A63');
        baseBounce.addColorStop(0.55, '#8A6394');
        baseBounce.addColorStop(1, 'rgba(255, 236, 178, 0.32)');
      } else {
        const bottomDrink = DRINKS[bottomLayer.drink];
        baseBounce.addColorStop(0, bottomDrink.mid);
        baseBounce.addColorStop(0.55, bottomDrink.light);
        baseBounce.addColorStop(1, 'rgba(255, 252, 245, 0.45)');
      }
      ctx.save();
      this.traceCupOuterPath(ctx, l);
      ctx.clip();
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = baseBounce;
      ctx.fillRect(-l.width * 0.5, -l.baseGlass, l.width, l.baseGlass + 2);
      ctx.restore();
    }

    // 5. Thick glass base highlight band
    ctx.save();
    this.traceCupOuterPath(ctx, l);
    ctx.clip();
    const baseGlassGrad = ctx.createLinearGradient(0, -l.baseGlass, 0, 0);
    baseGlassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    baseGlassGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.34)');
    baseGlassGrad.addColorStop(1, 'rgba(255, 255, 255, 0.52)');
    ctx.fillStyle = baseGlassGrad;
    ctx.fillRect(-l.bottomWidth * 0.55, -l.baseGlass, l.bottomWidth * 1.1, l.baseGlass + 2);
    ctx.restore();

    // 6. Delicate café measurement ticks etched on the right edge
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 252, 245, 0.22)';
    ctx.lineWidth = 1;
    for (let u = 1; u < capacity; u++) {
      const ty = innerBotY - u * unitH;
      const fracH = (innerBotY - ty) / l.height;
      const halfWAtY = lerp(l.bottomWidth * 0.5, l.width * 0.5, clamp(fracH, 0, 1));
      ctx.beginPath();
      ctx.moveTo(halfWAtY - 12, ty);
      ctx.lineTo(halfWAtY - 5, ty);
      ctx.stroke();
    }
    ctx.restore();

    // 7. Vertical crisp glass reflections (left main streak + right subtle rim)
    ctx.save();
    const refTopX = -l.width * 0.34;
    const refBotX = -l.bottomWidth * 0.32;
    const refGrad = ctx.createLinearGradient(0, -l.height + 10, 0, -l.baseGlass);
    refGrad.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
    refGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.26)');
    refGrad.addColorStop(1, 'rgba(255, 255, 255, 0.5)');
    ctx.strokeStyle = refGrad;
    ctx.lineWidth = clamp(l.width * 0.055, 4, 7.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(refTopX, -l.height + 14);
    ctx.lineTo(refBotX, -l.baseGlass - 4);
    ctx.stroke();

    // Secondary delicate specular glint
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-l.width * 0.23, -l.height + 22);
    ctx.lineTo(-l.bottomWidth * 0.21, -l.height * 0.55);
    ctx.stroke();

    // Right soft glass edge rim
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(l.width * 0.39, -l.height + 16);
    ctx.lineTo(l.bottomWidth * 0.37, -l.baseGlass - 4);
    ctx.stroke();
    ctx.restore();

    // 8. Outer crisp glass outline + front top lip ellipse
    ctx.save();
    this.traceCupOuterPath(ctx, l);
    ctx.strokeStyle = opts.selected
      ? 'rgba(255, 232, 152, 0.95)'
      : opts.validTarget
        ? 'rgba(255, 240, 185, 0.85)'
        : opts.hovered
          ? 'rgba(255, 252, 244, 0.82)'
          : 'rgba(255, 250, 240, 0.58)';
    ctx.lineWidth = opts.selected ? 3 : opts.validTarget ? 2.4 : 1.75;
    ctx.stroke();

    // Front lip arc
    ctx.strokeStyle = opts.selected
      ? 'rgba(255, 244, 198, 0.96)'
      : 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = opts.selected ? 2.8 : 2;
    ctx.beginPath();
    ctx.ellipse(0, -l.height, rimRx, rimRy, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    // 9. Playful cafe garnish perched on the rim once a cup is cleanly completed!
    if (opts.showGarnish && cup.length > 0) {
      this.drawGarnish(ctx, l, DRINKS[cup[0]]);
    }
  }

  private drawLiquidTexture(
    ctx: CanvasRenderingContext2D,
    d: DrinkDef,
    l: CupLayout,
    topY: number,
    botY: number,
    seed: number,
  ): void {
    const h = Math.max(4, botY - topY);
    const count = Math.min(9, Math.max(4, Math.floor(h / 7)));
    ctx.save();
    for (let i = 0; i < count; i++) {
      const rx = (hashNum(seed + i * 3.1) - 0.5) * l.bottomWidth * 0.76;
      const ry = topY + 6 + hashNum(seed + i * 7.7) * Math.max(2, h - 11);
      const sz = 1.1 + hashNum(seed + i * 11.3) * 1.9;

      if (d.texture === 'spice' || d.texture === 'leaf') {
        ctx.fillStyle = d.accent;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.ellipse(rx, ry, sz * 1.2, sz * 0.75, hashNum(seed + i) * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.texture === 'foam') {
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(rx, ry, sz * 1.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = d.accent;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else if (d.texture === 'crema') {
        ctx.strokeStyle = d.accent;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(rx, ry, sz * 1.1, 0, Math.PI * 2);
        ctx.stroke();
      } else if (d.texture === 'pulp') {
        ctx.fillStyle = d.highlight;
        ctx.globalAlpha = 0.38;
        ctx.beginPath();
        ctx.ellipse(rx, ry, sz * 1.6, sz * 0.65, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.texture === 'seeds') {
        ctx.fillStyle = d.accent;
        ctx.globalAlpha = 0.34;
        ctx.beginPath();
        ctx.arc(rx, ry, sz * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawGarnish(
    ctx: CanvasRenderingContext2D,
    l: CupLayout,
    d: DrinkDef,
  ): void {
    ctx.save();
    const pop = easeOutBack(Math.min(1, this.time % 1000));
    void pop;
    if (d.garnish === 'cinnamon') {
      // Cozy cinnamon stick resting diagonally from the rim
      ctx.translate(l.width * 0.16, -l.height + 2);
      ctx.rotate(0.46);
      ctx.fillStyle = '#7C3E1D';
      ctx.beginPath();
      ctx.roundRect(-4.5, -24, 9, 44, 3);
      ctx.fill();
      ctx.fillStyle = '#A86137';
      ctx.fillRect(-2.2, -23, 2.2, 42);
      ctx.strokeStyle = '#4B220C';
      ctx.lineWidth = 1;
      ctx.strokeRect(-4.5, -24, 9, 44);
    } else if (d.garnish === 'citrus') {
      // Bright orange/mango slice wheel perched on rim
      ctx.translate(l.width * 0.38, -l.height + 2);
      ctx.rotate(0.25);
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF0B8';
      ctx.beginPath();
      ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFB703';
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 10.6, a + 0.12, a + 0.88);
        ctx.closePath();
        ctx.fill();
      }
    } else if (d.garnish === 'leaf') {
      // Fresh twin matcha mint leaves
      ctx.translate(-l.width * 0.08, -l.height - 1);
      for (const ang of [-0.55, 0.4]) {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = '#6FB04D';
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.quadraticCurveTo(-8, -10, 0, -20);
        ctx.quadraticCurveTo(8, -10, 0, 2);
        ctx.fill();
        ctx.strokeStyle = '#3F6F26';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.lineTo(0, -15);
        ctx.stroke();
        ctx.restore();
      }
    } else if (d.garnish === 'berry') {
      // Twin glossy berries perched on right rim
      ctx.translate(l.width * 0.28, -l.height - 1);
      [[-5, -2, 7.5], [5, -6, 6.5]].forEach(([bx, by, br]) => {
        ctx.fillStyle = '#9D174D';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F9A8D4';
        ctx.beginPath();
        ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.28, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (d.garnish === 'bean') {
      // Two roasted coffee beans floating on espresso crema
      ctx.translate(0, -l.height + 16);
      [[-7, 0, 0.4], [7, -2, -0.35]].forEach(([bx, by, ba]) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(ba);
        ctx.fillStyle = '#3B1F11';
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8C5E3C';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.quadraticCurveTo(0, 1.4, 4, 0);
        ctx.stroke();
        ctx.restore();
      });
    } else if (d.garnish === 'foam-cap') {
      // Velvety steamed milk foam puff
      ctx.translate(0, -l.height + 14);
      ctx.fillStyle = '#FFFDF7';
      [[-10, 2, 10], [0, -2, 13], [11, 2, 10]].forEach(([fx, fy, fr]) => {
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      });
      // Tiny warm cinnamon dust heart dot
      ctx.fillStyle = 'rgba(181, 114, 58, 0.42)';
      ctx.beginPath();
      ctx.arc(-2, -3, 2, 0, Math.PI * 2);
      ctx.arc(3, -1, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawHintArc(
    ctx: CanvasRenderingContext2D,
    from: CupLayout,
    to: CupLayout,
  ): void {
    const startX = from.x;
    const startY = from.baseY - from.height - 20;
    const endX = to.x;
    const endY = to.baseY - to.height - 20;
    const midX = (startX + endX) * 0.5;
    const midY = Math.min(startY, endY) - 52 - Math.abs(endX - startX) * 0.1;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -this.time * 36;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();

    // Crisp pulsing ring on source & arrow tip on target
    ctx.setLineDash([]);
    ctx.fillStyle = '#FFE082';
    ctx.beginPath();
    ctx.arc(startX, startY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Arrowhead pointing down into destination cup
    const angle = Math.atan2(endY - midY, endX - midX);
    ctx.translate(endX, endY);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Subtle warm pointing hand animation for Level 1 showing tap-to-pour visually */
  private drawTutorialHand(
    ctx: CanvasRenderingContext2D,
    from: CupLayout,
    to: CupLayout,
    sourceSelected: boolean,
    reducedMotion: boolean,
  ): void {
    const startX = from.x;
    const startY = from.baseY - from.height * 0.56;
    const endX = to.x;
    const endY = to.baseY - to.height * 0.56;
    const midX = (startX + endX) * 0.5;
    const midY = Math.min(startY, endY) - Math.max(48, Math.abs(endX - startX) * 0.22);

    ctx.save();

    // Soft dashed warm guide arc from source cup to target cup
    if (!sourceSelected) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 168, 0.58)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = reducedMotion ? 0 : -this.time * 28;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, from.baseY - from.height - 12);
      ctx.quadraticCurveTo(
        midX,
        Math.min(from.baseY - from.height, to.baseY - to.height) - 46,
        endX,
        to.baseY - to.height - 12,
      );
      ctx.stroke();
      ctx.restore();
    }

    // 2.3s gentle loop: tap source -> glide -> tap target -> soft fade
    const cycle = reducedMotion ? 0.55 : (this.time % 2.3) / 2.3;
    let hx = endX;
    let hy = endY;
    let press = 0; // 0 idle, 1 tapping down
    let alpha = 0.96;
    let rippleX = endX;
    let rippleY = endY;
    let rippleProg = -1;

    if (sourceSelected) {
      // Source cup already picked! Gently tap-pulse directly on target cup
      const p = reducedMotion ? 0.2 : (this.time % 1.15) / 1.15;
      hx = endX;
      hy = endY - Math.sin(p * Math.PI) * 8;
      press = p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : 0;
      if (p < 0.55) {
        rippleX = endX;
        rippleY = endY;
        rippleProg = p / 0.55;
      }
    } else if (cycle < 0.22) {
      // Appear & tap source cup
      const k = cycle / 0.22;
      alpha = clamp(k / 0.4, 0, 1);
      hx = startX;
      hy = startY;
      press = Math.sin(k * Math.PI);
      rippleX = startX;
      rippleY = startY;
      rippleProg = k;
    } else if (cycle < 0.64) {
      // Glide smoothly along curved arc toward target cup
      const k = easeInOutCubic((cycle - 0.22) / 0.42);
      const inv = 1 - k;
      hx = inv * inv * startX + 2 * inv * k * midX + k * k * endX;
      hy = inv * inv * startY + 2 * inv * k * midY + k * k * endY;
      alpha = 0.98;
    } else if (cycle < 0.88) {
      // Tap target cup
      const k = (cycle - 0.64) / 0.24;
      hx = endX;
      hy = endY;
      press = Math.sin(k * Math.PI);
      rippleX = endX;
      rippleY = endY;
      rippleProg = k;
      alpha = 0.98;
    } else {
      // Fade out gently before next cycle
      const k = (cycle - 0.88) / 0.12;
      hx = endX;
      hy = endY;
      alpha = 1 - k;
    }

    // Expanding soft golden tap ripple ring
    if (rippleProg >= 0 && rippleProg <= 1) {
      const rr = 10 + rippleProg * 28;
      ctx.save();
      ctx.globalAlpha = (1 - rippleProg) * 0.72 * alpha;
      ctx.strokeStyle = '#FFE8A3';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(rippleX, rippleY, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Friendly stylized pointing hand (fingertip positioned cleanly at (hx, hy))
    const scale = clamp(from.width / 82, 0.78, 1.08) * (1 - press * 0.1);
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.translate(hx + press * 2, hy + press * 5);
    ctx.rotate(-0.28);
    ctx.scale(scale, scale);

    // Soft grounded shadow under hand
    ctx.shadowColor = 'rgba(20, 9, 3, 0.5)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 6;

    // Hand silhouette (index finger tip anchored right at origin (0, 0))
    ctx.fillStyle = '#FFF3DC';
    ctx.strokeStyle = '#3C2111';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    // Index finger tip -> right side
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -1, 7, 6);
    ctx.lineTo(7, 21);
    // Middle finger knuckle bump
    ctx.quadraticCurveTo(13, 18, 16, 23);
    ctx.lineTo(16, 27);
    // Ring finger knuckle bump
    ctx.quadraticCurveTo(22, 23, 25, 28);
    ctx.lineTo(25, 34);
    // Pinky knuckle bump
    ctx.quadraticCurveTo(30, 31, 31, 37);
    ctx.lineTo(31, 43);
    // Outer palm curving down to wrist
    ctx.quadraticCurveTo(31, 56, 17, 58);
    ctx.lineTo(4, 58);
    // Inner palm curving up to thumb
    ctx.quadraticCurveTo(-7, 56, -11, 45);
    ctx.lineTo(-16, 36);
    ctx.quadraticCurveTo(-19, 29, -13, 27);
    ctx.quadraticCurveTo(-8, 27, -6, 32);
    // Left side of index finger back to tip
    ctx.lineTo(-6, 6);
    ctx.quadraticCurveTo(-6, -1, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle warm cuff / sleeve detail
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#E89B48';
    ctx.strokeStyle = '#3C2111';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(1, 54, 22, 10, 4);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  private drawParticlesByKind(
    ctx: CanvasRenderingContext2D,
    kind: Particle['kind'],
  ): void {
    ctx.save();
    for (const pt of this.particles) {
      if (pt.kind !== kind) continue;
      ctx.globalAlpha = clamp(pt.alpha, 0, 1);
      ctx.fillStyle = pt.color;
      if (kind === 'drop' || kind === 'steam') {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'sparkle') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.beginPath();
        for (let s = 0; s < 4; s++) {
          const a = (Math.PI / 2) * s;
          ctx.lineTo(Math.cos(a) * pt.r * 1.4, Math.sin(a) * pt.r * 1.4);
          ctx.lineTo(
            Math.cos(a + Math.PI / 4) * pt.r * 0.45,
            Math.sin(a + Math.PI / 4) * pt.r * 0.45,
          );
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (kind === 'petal') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.r * 1.25, pt.r * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (kind === 'confetti') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        const flip = Math.max(0.2, Math.abs(Math.cos(pt.tilt ?? pt.rot)));
        ctx.scale(flip, 1);
        const w = pt.r * 1.85;
        const h = pt.r * 0.92;
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawUpperShelfLedge(ctx: CanvasRenderingContext2D, shelfY: number): void {
    const upper = this.layouts.filter((l) => l.row === 1);
    if (upper.length === 0) return;
    const minX = Math.min(...upper.map((l) => l.x - l.width * 0.65));
    const maxX = Math.max(...upper.map((l) => l.x + l.width * 0.65));
    const pad = 18;
    const x = Math.max(12, minX - pad);
    const w = Math.min(this.width - 24, maxX - minX + pad * 2);

    ctx.save();
    // Drop shadow onto cafe wall
    ctx.fillStyle = 'rgba(18, 9, 4, 0.36)';
    ctx.beginPath();
    ctx.roundRect(x, shelfY + 6, w, 14, 6);
    ctx.fill();

    // Warm walnut wooden shelf board
    const sg = ctx.createLinearGradient(0, shelfY - 4, 0, shelfY + 12);
    sg.addColorStop(0, '#B8804C');
    sg.addColorStop(0.45, '#8A542A');
    sg.addColorStop(1, '#583217');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.roundRect(x, shelfY - 4, w, 14, 5);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 226, 178, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 6, shelfY - 2.5);
    ctx.lineTo(x + w - 6, shelfY - 2.5);
    ctx.stroke();
    ctx.restore();
  }

  private drawCafeDecorations(
    ctx: CanvasRenderingContext2D,
    activeDecor: DecorId[],
    appTitle: string,
  ): void {
    this.radioBounds = null;
    if (!activeDecor || activeDecor.length === 0) return;
    const has = (id: DecorId) => activeDecor.includes(id);

    if (has('fairy_lights')) {
      this.drawFairyLights(ctx);
    }
    if (has('paper_lanterns')) {
      this.drawPaperLanterns(ctx);
    }
    if (has('hanging_plants')) {
      this.drawHangingPlants(ctx);
    }
    if (has('grand_sign')) {
      this.drawSignboard(ctx, appTitle, true);
    } else if (has('signboard')) {
      this.drawSignboard(ctx, appTitle, false);
    }
    if (has('pastry_dome')) {
      this.drawPastryDome(ctx, has('vintage_radio'));
    }
    if (has('vintage_radio')) {
      this.drawVintageRadio(ctx);
    }
    if (has('flower_vase')) {
      this.drawFlowerVase(ctx);
    }
  }

  private drawFairyLights(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const topY = Math.max(54, this.height * 0.082);
    const sag = clamp(this.height * 0.075, 34, 62);
    const count = w < 520 ? 9 : 14;

    ctx.save();
    // Draping dark bronze wire
    ctx.strokeStyle = 'rgba(38, 24, 15, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, topY - 4);
    ctx.quadraticCurveTo(w * 0.25, topY + sag, w * 0.5, topY + 6);
    ctx.quadraticCurveTo(w * 0.75, topY + sag, w + 8, topY - 4);
    ctx.stroke();

    // Twinkling warm bulbs
    for (let i = 1; i < count; i++) {
      const u = i / count;
      const seg = u < 0.5 ? u * 2 : (u - 0.5) * 2;
      const x = u * w;
      const p0y = u < 0.5 ? topY - 4 : topY + 6;
      const p1y = topY + sag;
      const p2y = u < 0.5 ? topY + 6 : topY - 4;
      const y = (1 - seg) * (1 - seg) * p0y + 2 * (1 - seg) * seg * p1y + seg * seg * p2y;

      const twinkle = 0.72 + 0.28 * Math.sin(this.time * 3.1 + i * 1.37);
      const glow = ctx.createRadialGradient(x, y + 6, 1, x, y + 6, 34 * twinkle);
      glow.addColorStop(0, 'rgba(255, 238, 174, 0.85)');
      glow.addColorStop(0.38, 'rgba(255, 202, 92, 0.36)');
      glow.addColorStop(1, 'rgba(255, 198, 92, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y + 6, 34 * twinkle, 0, Math.PI * 2);
      ctx.fill();

      // Tiny socket cap + warm glowing bulb filament
      ctx.fillStyle = '#5B3D24';
      ctx.fillRect(x - 2, y - 1, 4, 4);
      ctx.fillStyle = `rgba(255, 248, 214, ${(0.88 + twinkle * 0.12).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y + 6, 4.7, 0, Math.PI * 2);
      ctx.fill();

      // Soft twinkling star glint on bright peak
      if (twinkle > 0.9) {
        ctx.save();
        ctx.translate(x, y + 6);
        ctx.strokeStyle = `rgba(255, 252, 232, ${((twinkle - 0.9) * 7.5).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.moveTo(0, -8);
        ctx.lineTo(0, 8);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawPaperLanterns(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const baseY = Math.max(82, this.height * 0.13);
    const positions = w < 520 ? [0.16, 0.5, 0.84] : [0.14, 0.32, 0.68, 0.86];
    const r = clamp(w * 0.025, 14, 22);

    ctx.save();
    for (let i = 0; i < positions.length; i++) {
      const cx = w * positions[i];
      const sway = Math.sin(this.time * 1.3 + i * 1.9) * 3;
      const cy = baseY + (i % 2 === 0 ? 10 : 0);

      // Cord
      ctx.strokeStyle = 'rgba(42, 26, 16, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx + sway, cy - r);
      ctx.stroke();

      // Outer golden lantern halo
      const halo = ctx.createRadialGradient(cx + sway, cy, 4, cx + sway, cy, r * 2.5);
      halo.addColorStop(0, 'rgba(255, 202, 108, 0.42)');
      halo.addColorStop(1, 'rgba(255, 180, 72, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx + sway, cy, r * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      const lg = ctx.createRadialGradient(
        cx + sway - r * 0.2,
        cy - r * 0.2,
        2,
        cx + sway,
        cy,
        r,
      );
      lg.addColorStop(0, '#FFF1C2');
      lg.addColorStop(0.55, i % 2 === 0 ? '#F3A952' : '#E87E52');
      lg.addColorStop(1, '#A44F22');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(cx + sway, cy, r * 1.08, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();

      // Paper ribs
      ctx.strokeStyle = 'rgba(112, 48, 18, 0.32)';
      ctx.lineWidth = 1;
      for (const offset of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.ellipse(cx + sway + offset * r * 0.4, cy, Math.abs(offset) * r + 4, r * 0.86, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Wooden caps & tassel
      ctx.fillStyle = '#4B2B17';
      ctx.fillRect(cx + sway - 7, cy - r * 0.92, 14, 4);
      ctx.fillRect(cx + sway - 6, cy + r * 0.8, 12, 4);
      ctx.strokeStyle = '#E0923E';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + sway, cy + r * 0.86);
      ctx.lineTo(cx + sway + sway * 0.4, cy + r * 1.45);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawHangingPlants(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const clusters = w < 520 ? [0.1, 0.9] : [0.08, 0.92];
    const sway = Math.sin(this.time * 1.2) * 3.5;

    ctx.save();
    for (let c = 0; c < clusters.length; c++) {
      const px = w * clusters[c];
      const py = Math.max(108, this.height * 0.16);
      const dir = c === 0 ? 1 : -1;

      // Macrame cords
      ctx.strokeStyle = 'rgba(218, 198, 165, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px + sway * 0.5 - 16, py - 2);
      ctx.moveTo(px, 0);
      ctx.lineTo(px + sway * 0.5 + 16, py - 2);
      ctx.stroke();

      // Trailing vines behind & below pot
      for (let v = 0; v < 4; v++) {
        const vx = px + sway * 0.6 + (v - 1.5) * 9;
        const len = 54 + ((v * 23 + c * 11) % 38);
        ctx.strokeStyle = '#4B7736';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vx, py + 8);
        ctx.quadraticCurveTo(
          vx + dir * (6 + v * 3) + sway,
          py + len * 0.55,
          vx + sway * 1.4,
          py + len,
        );
        ctx.stroke();

        // Lush leaves along vine
        for (let lf = 1; lf <= 4; lf++) {
          const t = lf / 4;
          const lx = lerp(vx, vx + sway * 1.4, t) + Math.sin(lf * 2.1 + v) * 5;
          const ly = py + 12 + t * (len - 10);
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate((lf % 2 === 0 ? 0.5 : -0.5) + sway * 0.02);
          ctx.fillStyle = lf % 2 === 0 ? '#74A951' : '#55873B';
          ctx.beginPath();
          ctx.ellipse(0, 0, 8, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Terracotta pot
      const potX = px + sway * 0.5;
      const pg = ctx.createLinearGradient(potX - 18, py, potX + 18, py + 24);
      pg.addColorStop(0, '#D48A5E');
      pg.addColorStop(0.55, '#B3673D');
      pg.addColorStop(1, '#7D4123');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(potX - 18, py);
      ctx.lineTo(potX + 18, py);
      ctx.lineTo(potX + 13, py + 24);
      ctx.lineTo(potX - 13, py + 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#C97B4F';
      ctx.beginPath();
      ctx.roundRect(potX - 20, py - 4, 40, 7, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSignboard(
    ctx: CanvasRenderingContext2D,
    appTitle: string,
    grand: boolean,
  ): void {
    const w = this.width;
    const isPortrait = this.height > w * 1.08;
    const signW = clamp(w * (isPortrait ? 0.54 : 0.24), 160, grand ? 275 : 230);
    const signH = grand ? 58 : 48;
    const cx = w * 0.5;
    const cy = Math.max(92, this.height * (isPortrait ? 0.165 : 0.145));
    const sway = Math.sin(this.time * 1.05) * 0.014;

    ctx.save();
    ctx.translate(cx, cy - signH * 0.5);
    ctx.rotate(sway);

    // Brass chains up to top
    ctx.strokeStyle = '#CFA15B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-signW * 0.36, -60);
    ctx.lineTo(-signW * 0.36, 4);
    ctx.moveTo(signW * 0.36, -60);
    ctx.lineTo(signW * 0.36, 4);
    ctx.stroke();

    // Soft drop shadow
    ctx.fillStyle = 'rgba(18, 9, 4, 0.38)';
    ctx.beginPath();
    ctx.roundRect(-signW * 0.5 + 3, 5, signW, signH, 10);
    ctx.fill();

    // Outer oak frame
    const fg = ctx.createLinearGradient(0, 0, 0, signH);
    fg.addColorStop(0, grand ? '#D9A762' : '#A97240');
    fg.addColorStop(1, grand ? '#8A5623' : '#5E381A');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.roundRect(-signW * 0.5, 0, signW, signH, 10);
    ctx.fill();

    // Inner dark chalkboard panel
    ctx.fillStyle = grand ? '#231A14' : '#2C221A';
    ctx.beginPath();
    ctx.roundRect(-signW * 0.5 + 6, 6, signW - 12, signH - 12, 6);
    ctx.fill();

    // Warm marquee bulbs on Grand Sign
    if (grand) {
      const bulbCount = 10;
      for (let i = 0; i < bulbCount; i++) {
        const bx = -signW * 0.44 + (i / (bulbCount - 1)) * (signW * 0.88);
        for (const by of [3.5, signH - 3.5]) {
          const pulse = 0.72 + 0.28 * Math.sin(this.time * 4 + i * 0.8);
          ctx.fillStyle = `rgba(255, 236, 170, ${pulse.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Crisp warm gold cafe name
    ctx.fillStyle = grand ? '#FFE8AA' : '#F8E3B5';
    ctx.font = `700 ${grand ? 21 : 18}px "Fraunces", "Noto Sans Devanagari", "Noto Sans Arabic", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(appTitle, 0, signH * 0.5 + 1);
    ctx.restore();
  }

  private drawVintageRadio(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const isPortrait = this.height > w * 1.08;
    const rw = clamp(w * (isPortrait ? 0.22 : 0.105), 68, 120);
    const rh = rw * 0.62;
    const rx = isPortrait ? 12 : Math.max(24, w * 0.045);
    const ry = this.counterTopY - rh + 6;
    this.radioBounds = { x: rx, y: ry, w: rw, h: rh };

    ctx.save();
    // Grounded contact shadow on wooden counter
    ctx.fillStyle = 'rgba(20, 9, 4, 0.45)';
    ctx.beginPath();
    ctx.ellipse(rx + rw * 0.5, this.counterTopY + 5, rw * 0.54, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small brass feet
    ctx.fillStyle = '#B88948';
    ctx.fillRect(rx + 8, ry + rh - 3, 9, 5);
    ctx.fillRect(rx + rw - 17, ry + rh - 3, 9, 5);

    // Classic curved walnut cabinet
    const rg = ctx.createLinearGradient(rx, ry, rx, ry + rh);
    rg.addColorStop(0, '#9E6135');
    rg.addColorStop(0.5, '#72411F');
    rg.addColorStop(1, '#472610');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 10);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 172, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Speaker cloth grille (left)
    ctx.fillStyle = '#C9AE82';
    ctx.beginPath();
    ctx.roundRect(rx + rw * 0.09, ry + rh * 0.2, rw * 0.48, rh * 0.62, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 42, 18, 0.35)';
    ctx.lineWidth = 1.2;
    for (let s = 1; s <= 4; s++) {
      const sy = ry + rh * 0.2 + (s / 5) * rh * 0.62;
      ctx.beginPath();
      ctx.moveTo(rx + rw * 0.12, sy);
      ctx.lineTo(rx + rw * 0.54, sy);
      ctx.stroke();
    }

    // Glowing amber tuning dial (right top)
    ctx.fillStyle = '#332012';
    ctx.beginPath();
    ctx.roundRect(rx + rw * 0.63, ry + rh * 0.2, rw * 0.28, rh * 0.26, 3);
    ctx.fill();
    const dialGlow = 0.72 + 0.18 * Math.sin(this.time * 3.1);
    ctx.fillStyle = `rgba(255, 206, 110, ${dialGlow.toFixed(2)})`;
    ctx.fillRect(rx + rw * 0.66, ry + rh * 0.26, rw * 0.22, rh * 0.14);
    ctx.fillStyle = '#C6402B';
    ctx.fillRect(rx + rw * 0.76, ry + rh * 0.24, 2, rh * 0.18);

    // Brass rotary knobs
    ctx.fillStyle = '#D9A75E';
    ctx.beginPath();
    ctx.arc(rx + rw * 0.7, ry + rh * 0.68, rw * 0.068, 0, Math.PI * 2);
    ctx.arc(rx + rw * 0.85, ry + rh * 0.68, rw * 0.055, 0, Math.PI * 2);
    ctx.fill();

    // Gentle floating golden musical note above radio
    const notePhase = (this.time * 0.45) % 1;
    const ny = ry - 8 - notePhase * 34;
    const nx = rx + rw * 0.52 + Math.sin(notePhase * Math.PI * 2) * 8;
    ctx.globalAlpha = Math.sin(notePhase * Math.PI) * 0.8;
    ctx.fillStyle = '#FFE4A0';
    ctx.font = '600 15px Georgia, serif';
    ctx.fillText('♪', nx, ny);
    ctx.restore();
  }

  private drawFlowerVase(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const isPortrait = this.height > w * 1.08;
    const cx = isPortrait ? w - 34 : Math.min(w - 58, w * 0.92);
    const by = this.counterTopY + 2;
    const scale = isPortrait ? 0.78 : 1;

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(scale, scale);

    // Ground shadow
    ctx.fillStyle = 'rgba(20, 9, 4, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Green stems
    const sway = Math.sin(this.time * 1.6) * 2.5;
    ctx.strokeStyle = '#538239';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-3, -44);
    ctx.quadraticCurveTo(-12, -72, -14 + sway, -92);
    ctx.moveTo(4, -44);
    ctx.quadraticCurveTo(10, -68, 13 + sway, -82);
    ctx.stroke();

    // Sunflowers
    const drawFlower = (fx: number, fy: number, r: number) => {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.fillStyle = '#F5B82E';
      for (let p = 0; p < 10; p++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * p) / 10);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.9, r * 0.34, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#5A3214';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawFlower(-14 + sway, -92, 13);
    drawFlower(13 + sway, -82, 10);

    // Brass vase body
    const vg = ctx.createLinearGradient(-16, -48, 16, 0);
    vg.addColorStop(0, '#E3B970');
    vg.addColorStop(0.45, '#BA883E');
    vg.addColorStop(1, '#734B18');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.moveTo(-10, -48);
    ctx.lineTo(10, -48);
    ctx.quadraticCurveTo(20, -24, 13, 0);
    ctx.lineTo(-13, 0);
    ctx.quadraticCurveTo(-20, -24, -10, -48);
    ctx.closePath();
    ctx.fill();

    // Rim highlight
    ctx.fillStyle = '#F3D496';
    ctx.beginPath();
    ctx.ellipse(0, -48, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPastryDome(ctx: CanvasRenderingContext2D, shiftRightForRadio: boolean): void {
    const w = this.width;
    const isPortrait = this.height > w * 1.08;
    const cx = shiftRightForRadio
      ? isPortrait ? w * 0.32 : Math.max(198, w * 0.19)
      : isPortrait ? 46 : Math.max(82, w * 0.085);
    const by = this.counterTopY - (isPortrait ? 42 : 6);
    const scale = isPortrait ? 0.68 : 0.9;

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(20, 9, 4, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 42, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm oak cake plate
    ctx.fillStyle = '#8F5A31';
    ctx.beginPath();
    ctx.ellipse(0, 0, 40, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden croissant inside dome
    ctx.fillStyle = '#D98E3F';
    ctx.beginPath();
    ctx.ellipse(-6, -12, 22, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F0B363';
    ctx.beginPath();
    ctx.ellipse(8, -14, 15, 9, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Clear glass cloche dome
    const dg = ctx.createRadialGradient(-12, -28, 4, 0, -18, 40);
    dg.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    dg.addColorStop(0.7, 'rgba(255, 250, 240, 0.12)');
    dg.addColorStop(1, 'rgba(255, 252, 245, 0.28)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(0, 0, 35, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 252, 244, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Little glass knob handle on top
    ctx.fillStyle = 'rgba(255, 252, 244, 0.72)';
    ctx.beginPath();
    ctx.arc(0, -39, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
