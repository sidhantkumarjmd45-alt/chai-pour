import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Flower2,
  Gift,
  Globe,
  Home,
  Lamp,
  Lightbulb,
  Map as MapIcon,
  Palette,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Signpost,
  Sparkles,
  Star,
  Store,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ChaiPourLogo } from './components/ChaiPourLogo';
import { FlyingStars, type FlyingStarItem } from './components/FlyingStars';
import {
  LevelsMapModal,
  MysteryChestModal,
  RecipesBookModal,
} from './components/GameModals';
import { RecipeArt } from './components/RecipeArt';
import { cafeAudio } from './game/audio';
import {
  cgGameplayStart,
  cgGameplayStop,
  cgHappyTime,
  cgLoadingStart,
  cgLoadingStop,
  initCrazyGames,
  requestMidgameAd,
  requestRewardedAd,
} from './game/crazygames';
import { DECOR_CATALOG, type DecorId } from './game/decor';
import { DRINKS } from './game/drinks';
import {
  getLangDir,
  type LangCode,
  LANGUAGES,
  TRANSLATIONS,
} from './game/i18n';
import {
  applyMove,
  calculateStarRating,
  canPour,
  cloneCups,
  cloneHidden,
  type CupState,
  findHint,
  generateLevel,
  getTodayDateKey,
  hasUsefulMove,
  type HiddenMask,
  isSolved,
  type LevelData,
  loadProgress,
  saveProgress,
} from './game/puzzle';
import { getRecipeCopy } from './game/recipeCopy';
import {
  getRecipeUnlockedAtLevel,
  getUnlockedRecipesForLevel,
  RECIPE_CATALOG,
  type RecipeDef,
} from './game/recipes';
import { CafeRenderer } from './game/renderer';
import { getWorldTheme, type WorldThemeId } from './game/worldThemes';

const LEO_PORTRAIT = '/src/assets/images/leo_cafe_owner_1797924876994.jpg';

function triggerHaptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported vibration API errors
  }
}

interface HistoryEntry {
  cups: CupState[];
  hidden: HiddenMask;
}

interface ComboPopup {
  id: number;
  streak: number;
  xPercent: number;
  yPercent: number;
}

interface ChestState {
  milestoneLevel: number;
  bonusStars: number;
  opened: boolean;
}

interface GameSnapshot {
  levelData: LevelData;
  cups: CupState[];
  hidden: HiddenMask;
  history: HistoryEntry[];
  moves: number;
  combo: number;
  selected: number | null;
  hovered: number | null;
  hint: [number, number] | null;
  won: boolean;
  deadEnd: boolean;
  hasMadeFirstMove: boolean;
  reducedMotion: boolean;
  activeDecor: DecorId[];
  appTitle: string;
  showTitle: boolean;
  hasAnyModal: boolean;
}

function DecorIcon({ id }: { id: DecorId }) {
  const cls = 'h-5 w-5';
  switch (id) {
    case 'fairy_lights':
      return <Sparkles className={cls} />;
    case 'hanging_plants':
      return <Flower2 className={cls} />;
    case 'vintage_radio':
      return <Radio className={cls} />;
    case 'signboard':
      return <Signpost className={cls} />;
    case 'flower_vase':
      return <Flower2 className={cls} />;
    case 'paper_lanterns':
      return <Lamp className={cls} />;
    case 'pastry_dome':
      return <Store className={cls} />;
    case 'grand_sign':
      return <Signpost className={cls} />;
  }
}

export default function App() {
  const initialProgress = useRef(loadProgress());
  const initialLevel = useRef(generateLevel(initialProgress.current.level));

  const [lang, setLang] = useState<LangCode>(
    () => initialProgress.current.language ?? 'en',
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadPercent, setLoadPercent] = useState(0);
  const [showTitle, setShowTitle] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [showDecorModal, setShowDecorModal] = useState(false);
  const [showLevelsModal, setShowLevelsModal] = useState(false);
  const [showRecipesModal, setShowRecipesModal] = useState(false);
  const [pendingChest, setPendingChest] = useState<ChestState | null>(null);
  const [newRecipePopup, setNewRecipePopup] = useState<RecipeDef | null>(null);
  const hasEnteredTitleRef = useRef(false);

  const [levelData, setLevelData] = useState<LevelData>(initialLevel.current);
  const [cups, setCups] = useState<CupState[]>(() =>
    cloneCups(initialLevel.current.initialCups),
  );
  const [hiddenMask, setHiddenMask] = useState<HiddenMask>(() =>
    cloneHidden(initialLevel.current.initialHidden),
  );
  const [historyLen, setHistoryLen] = useState(0);
  const [moves, setMoves] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [winStarsEarned, setWinStarsEarned] = useState<1 | 2 | 3>(3);
  const [starAwardedThisWin, setStarAwardedThisWin] = useState(false);
  const [deadEnd, setDeadEnd] = useState(false);
  const [muted, setMuted] = useState(() => cafeAudio.isMuted());
  const [showTip, setShowTip] = useState(true);
  const [leoImgError, setLeoImgError] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [extraCupsAdded, setExtraCupsAdded] = useState(0);
  const [undoCharges, setUndoCharges] = useState(2);
  const [hintCharges, setHintCharges] = useState(2);
  const [refillToast, setRefillToast] = useState<string | null>(null);
  const refillToastTimerRef = useRef<number | null>(null);
  const [locationToast, setLocationToast] = useState<WorldThemeId | null>(null);
  const locationToastTimerRef = useRef<number | null>(null);
  const [storyDecor, setStoryDecor] = useState<DecorId | null>(null);
  const [dailyClaimedDate, setDailyClaimedDate] = useState<string | null>(
    () => initialProgress.current.lastDailyClaimDate,
  );
  const [dailyToast, setDailyToast] = useState(false);

  // Juicy combo streaks & flying golden stars
  const [comboPopup, setComboPopup] = useState<ComboPopup | null>(null);
  const [flyingStars, setFlyingStars] = useState<FlyingStarItem[]>([]);
  const [starBump, setStarBump] = useState(false);
  const starIdRef = useRef(1);
  const comboIdRef = useRef(1);
  const starBadgeTitleRef = useRef<HTMLDivElement | null>(null);
  const starBadgeHudRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const storyTimerRef = useRef<number | null>(null);
  const dailyToastTimerRef = useRef<number | null>(null);
  const comboTimerRef = useRef<number | null>(null);
  const starBumpTimerRef = useRef<number | null>(null);

  const [stars, setStars] = useState<number>(() => initialProgress.current.stars);
  const [highestLevel, setHighestLevel] = useState<number>(
    () => initialProgress.current.highestLevel,
  );
  const [completedLevels, setCompletedLevels] = useState<number[]>(
    () => initialProgress.current.completedLevels,
  );
  const [levelStarsMap, setLevelStarsMap] = useState<Record<string, number>>(
    () => initialProgress.current.levelStars,
  );
  const [unlockedDecor, setUnlockedDecor] = useState<DecorId[]>(
    () => initialProgress.current.unlockedDecor,
  );
  const [activeDecor, setActiveDecor] = useState<DecorId[]>(
    () => initialProgress.current.activeDecor,
  );
  const [bestMovesMap, setBestMovesMap] = useState<Record<string, number>>(
    () => initialProgress.current.bestMoves,
  );

  const progressRef = useRef(initialProgress.current);
  const t = TRANSLATIONS[lang];
  const dir = getLangDir(lang);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CafeRenderer | null>(null);
  const stateRef = useRef<GameSnapshot>({
    levelData: initialLevel.current,
    cups: cloneCups(initialLevel.current.initialCups),
    hidden: cloneHidden(initialLevel.current.initialHidden),
    history: [],
    moves: 0,
    combo: 0,
    selected: null,
    hovered: null,
    hint: null,
    won: false,
    deadEnd: false,
    hasMadeFirstMove: false,
    reducedMotion: false,
    activeDecor: initialProgress.current.activeDecor,
    appTitle: TRANSLATIONS[initialProgress.current.language ?? 'en'].appTitle,
    showTitle: false,
    hasAnyModal: false,
  });

  // Launch animated golden stars straight into the visible Star Counter badge
  const launchFlyingStars = useCallback((count: number, origin?: { x: number; y: number }) => {
    const targetEl =
      starBadgeHudRef.current?.getBoundingClientRect().width
        ? starBadgeHudRef.current
        : starBadgeTitleRef.current;
    const frameRect = frameRef.current?.getBoundingClientRect();
    const startX =
      origin?.x ?? (frameRect ? frameRect.left + frameRect.width * 0.5 : window.innerWidth * 0.5);
    const startY =
      origin?.y ?? (frameRect ? frameRect.top + frameRect.height * 0.48 : window.innerHeight * 0.48);

    const targetRect = targetEl?.getBoundingClientRect();
    const targetX = targetRect
      ? targetRect.left + targetRect.width * 0.5
      : window.innerWidth * 0.85;
    const targetY = targetRect ? targetRect.top + targetRect.height * 0.5 : 36;

    const batch: FlyingStarItem[] = [];
    const safeCount = Math.max(1, Math.min(8, count));
    for (let i = 0; i < safeCount; i++) {
      batch.push({
        id: starIdRef.current++,
        startX: startX + (Math.random() - 0.5) * 44,
        startY: startY + (Math.random() - 0.5) * 32,
        targetX,
        targetY,
        delayMs: i * 95,
      });
    }
    setFlyingStars((prev) => [...prev, ...batch]);
  }, []);

  const handleFlyingStarDone = useCallback((id: number) => {
    setFlyingStars((prev) => prev.filter((item) => item.id !== id));
    setStarBump(false);
    requestAnimationFrame(() => setStarBump(true));
    if (starBumpTimerRef.current !== null) {
      window.clearTimeout(starBumpTimerRef.current);
    }
    starBumpTimerRef.current = window.setTimeout(() => {
      setStarBump(false);
      starBumpTimerRef.current = null;
    }, 360);
  }, []);

  // Initialize CrazyGames SDK v3 & run smooth 1.5s startup loading bar (0% -> 100%)
  useEffect(() => {
    void initCrazyGames().then(() => {
      cgLoadingStart();
    });

    const durationMs = 1500;
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setLoadPercent(pct);

      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(tick);
      } else {
        setLoadPercent(100);
        setIsLoading(false);
        cgLoadingStop();
        if (progressRef.current.language === null) {
          setShowLangModal(true);
        } else {
          hasEnteredTitleRef.current = true;
          setShowTitle(true);
        }
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (storyTimerRef.current !== null) window.clearTimeout(storyTimerRef.current);
      if (dailyToastTimerRef.current !== null) window.clearTimeout(dailyToastTimerRef.current);
      if (comboTimerRef.current !== null) window.clearTimeout(comboTimerRef.current);
      if (starBumpTimerRef.current !== null) window.clearTimeout(starBumpTimerRef.current);
      if (refillToastTimerRef.current !== null) window.clearTimeout(refillToastTimerRef.current);
      if (locationToastTimerRef.current !== null) window.clearTimeout(locationToastTimerRef.current);
      cafeAudio.setAdMuted(false);
      cgGameplayStop();
    };
  }, []);

  const hasAnyModal =
    showLangModal ||
    showDecorModal ||
    showLevelsModal ||
    showRecipesModal ||
    pendingChest !== null;

  // Keep CrazyGames gameplayStart/gameplayStop strictly aligned with active play state
  useEffect(() => {
    stateRef.current.showTitle = isLoading || showTitle;
    stateRef.current.hasAnyModal = hasAnyModal;
    if (!isLoading && !showTitle && !hasAnyModal && !won && !adBusy) {
      cgGameplayStart();
    } else {
      cgGameplayStop();
    }
  }, [isLoading, showTitle, hasAnyModal, won, adBusy]);

  // Sync live language title & active decorations into canvas snapshot ref
  useEffect(() => {
    stateRef.current.appTitle = t.appTitle;
    stateRef.current.activeDecor = activeDecor;
  }, [t.appTitle, activeDecor]);

  // Sync document direction & title for accessibility and clean localization
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.title = t.appTitle;
  }, [lang, dir, t.appTitle]);

  const persist = useCallback((patch: Partial<typeof progressRef.current>) => {
    progressRef.current = { ...progressRef.current, ...patch };
    saveProgress(progressRef.current);
  }, []);

  const handleSelectLanguage = useCallback(
    (code: LangCode) => {
      cafeAudio.unlock();
      cafeAudio.playSoftTick();
      triggerHaptic(10);
      setLang(code);
      persist({ language: code });
      setShowLangModal(false);
      if (!hasEnteredTitleRef.current) {
        hasEnteredTitleRef.current = true;
        setShowTitle(true);
      }
    },
    [persist],
  );

  const handlePlayFromTitle = useCallback(() => {
    cafeAudio.unlock();
    cafeAudio.playSoftTick();
    triggerHaptic(18);
    setShowTitle(false);
    if (!stateRef.current.won) {
      cgGameplayStart();
    }
  }, []);

  const handleClaimDailyReward = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      cafeAudio.unlock();
      const today = getTodayDateKey();
      if (progressRef.current.lastDailyClaimDate === today) {
        cafeAudio.playSoftTick();
        triggerHaptic(8);
        return;
      }
      const btnRect = e.currentTarget.getBoundingClientRect();
      const nextStars = progressRef.current.stars + 2;
      const nextTotal = progressRef.current.totalStarsEarned + 2;
      persist({
        stars: nextStars,
        totalStarsEarned: nextTotal,
        lastDailyClaimDate: today,
      });
      setStars(nextStars);
      setDailyClaimedDate(today);
      setDailyToast(true);
      launchFlyingStars(2, {
        x: btnRect.left + btnRect.width * 0.5,
        y: btnRect.top + btnRect.height * 0.5,
      });
      rendererRef.current?.triggerGiftBurst();
      cafeAudio.playDailyGift();
      triggerHaptic([20, 40, 30, 40, 50]);
      cgHappyTime();

      if (dailyToastTimerRef.current !== null) {
        window.clearTimeout(dailyToastTimerRef.current);
      }
      dailyToastTimerRef.current = window.setTimeout(() => {
        setDailyToast(false);
        dailyToastTimerRef.current = null;
      }, 3600);
    },
    [launchFlyingStars, persist],
  );

  const loadLevel = useCallback(
    (nextLevel: number) => {
      const safeLv = Math.max(1, Math.floor(nextLevel));
      const prevThemeId = getWorldTheme(stateRef.current.levelData.level).id;
      const nextThemeId = getWorldTheme(safeLv).id;
      const data = generateLevel(safeLv);
      const freshCups = cloneCups(data.initialCups);
      const freshHidden = cloneHidden(data.initialHidden);

      stateRef.current = {
        ...stateRef.current,
        levelData: data,
        cups: freshCups,
        hidden: freshHidden,
        history: [],
        moves: 0,
        combo: 0,
        selected: null,
        hovered: null,
        hint: null,
        won: false,
        deadEnd: false,
      };

      rendererRef.current?.resetEffects(data.cupCount);

      if (nextThemeId !== prevThemeId) {
        setLocationToast(nextThemeId);
        if (locationToastTimerRef.current !== null) {
          window.clearTimeout(locationToastTimerRef.current);
        }
        locationToastTimerRef.current = window.setTimeout(() => {
          setLocationToast(null);
          locationToastTimerRef.current = null;
        }, 2800);
      }

      setLevelData(data);
      setCups(freshCups);
      setHiddenMask(freshHidden);
      setHistoryLen(0);
      setMoves(0);
      setSelected(null);
      setWon(false);
      setStarAwardedThisWin(false);
      setDeadEnd(false);
      setExtraCupsAdded(0);
      setUndoCharges(2);
      setHintCharges(2);
      setNewRecipePopup(null);
      setComboPopup(null);

      const highest = Math.max(progressRef.current.highestLevel, safeLv);
      persist({ level: safeLv, highestLevel: highest });
      setHighestLevel(highest);
      cgGameplayStart();
    },
    [persist],
  );

  const commitWin = useCallback(
    (finalMoves: number) => {
      const ld = stateRef.current.levelData;
      const key = `L_${ld.level}`;
      const prevBest = progressRef.current.bestMoves[key];
      const nextBest = prevBest === undefined ? finalMoves : Math.min(prevBest, finalMoves);
      const updatedBest = { ...progressRef.current.bestMoves, [key]: nextBest };

      const rating = calculateStarRating(finalMoves, ld.optimalMoves);
      const prevRating = progressRef.current.levelStars[key] ?? 0;
      const updatedLevelStars = {
        ...progressRef.current.levelStars,
        [key]: Math.max(prevRating, rating),
      };

      const alreadyCompleted = progressRef.current.completedLevels.includes(ld.level);
      const nextCompleted = alreadyCompleted
        ? progressRef.current.completedLevels
        : [...progressRef.current.completedLevels, ld.level];
      const earnedStar = !alreadyCompleted;
      const nextStars = progressRef.current.stars + (earnedStar ? 1 : 0);
      const nextTotalEarned =
        progressRef.current.totalStarsEarned + (earnedStar ? 1 : 0);
      const nextHighest = Math.max(progressRef.current.highestLevel, ld.level + 1);

      const nextLevelsSinceAd = earnedStar
        ? progressRef.current.levelsSinceAd + 1
        : progressRef.current.levelsSinceAd;

      persist({
        level: ld.level,
        highestLevel: nextHighest,
        stars: nextStars,
        totalStarsEarned: nextTotalEarned,
        completedLevels: nextCompleted,
        bestMoves: updatedBest,
        levelStars: updatedLevelStars,
        levelsSinceAd: nextLevelsSinceAd,
      });

      setBestMovesMap(updatedBest);
      setLevelStarsMap(updatedLevelStars);
      setCompletedLevels(nextCompleted);
      setHighestLevel(nextHighest);
      setStars(nextStars);
      setWinStarsEarned(rating);
      setStarAwardedThisWin(earnedStar);

      // Check if this level unlocks a brand new collectible Recipe card!
      const unlockedRecipe = earnedStar ? getRecipeUnlockedAtLevel(ld.level) : null;
      setNewRecipePopup(unlockedRecipe);

      // Check if this win hits a Mystery Gift Chest milestone (every 5th level!)
      if (
        earnedStar &&
        ld.level % 5 === 0 &&
        !progressRef.current.claimedChests.includes(ld.level)
      ) {
        const bonusStars = ld.level % 10 === 0 ? 5 : 3;
        window.setTimeout(() => {
          setPendingChest({
            milestoneLevel: ld.level,
            bonusStars,
            opened: false,
          });
        }, 720);
      }

      stateRef.current.won = true;
      stateRef.current.hint = null;
      setWon(true);
      rendererRef.current?.triggerWinCelebration();
      if (earnedStar) {
        launchFlyingStars(1);
      }
      cafeAudio.playWin();
      triggerHaptic([30, 45, 30, 45, 65]);
      cgGameplayStop();
      cgHappyTime();
    },
    [launchFlyingStars, persist],
  );

  const attemptPour = useCallback(
    (from: number, to: number) => {
      const renderer = rendererRef.current;
      const st = stateRef.current;
      if (!renderer || renderer.isPouring() || st.won) return;

      if (!canPour(st.cups, from, to, st.levelData.capacity)) {
        renderer.triggerInvalid(to);
        st.combo = 0;
        cafeAudio.playInvalid();
        triggerHaptic([16, 36, 16]);
        if (st.cups[to] && st.cups[to].length > 0 && from !== to) {
          st.selected = to;
          st.hint = null;
          setSelected(to);
        } else {
          st.selected = null;
          setSelected(null);
        }
        return;
      }

      const prevSnapshot: HistoryEntry = {
        cups: cloneCups(st.cups),
        hidden: cloneHidden(st.hidden),
      };
      const targetWasNonEmpty = st.cups[to].length > 0;
      st.selected = null;
      st.hint = null;
      st.hasMadeFirstMove = true;
      setSelected(null);
      setShowTip(false);

      renderer.startPour(
        from,
        to,
        st.cups,
        st.levelData.capacity,
        st.reducedMotion,
        {
          onPourStartSound: (dur, fillStart, fillEnd) => {
            cafeAudio.playPour(dur, fillStart, fillEnd);
          },
          onPutDownSound: () => {
            cafeAudio.playPutDown();
          },
          onPourCommit: (srcIdx, dstIdx, completesCup) => {
            const cur = stateRef.current;
            const res = applyMove(
              cur.cups,
              srcIdx,
              dstIdx,
              cur.levelData.capacity,
              cur.hidden,
            );
            if (!res) return;

            cur.history.push(prevSnapshot);
            cur.cups = res.nextCups;
            cur.hidden = res.nextHidden;
            cur.moves += 1;

            setCups(cloneCups(res.nextCups));
            setHiddenMask(cloneHidden(res.nextHidden));
            setHistoryLen(cur.history.length);
            setMoves(cur.moves);

            // Trigger Mystery '?' reveal chime & crystalline sparkle burst
            if (res.revealedIndices.length > 0) {
              for (const layerIdx of res.revealedIndices) {
                rendererRef.current?.triggerMysteryReveal(
                  srcIdx,
                  layerIdx,
                  cur.levelData.capacity,
                );
              }
              cafeAudio.playMysteryReveal();
              triggerHaptic([14, 24, 18]);
            }

            // Track smart pour COMBO streaks!
            const isSmartMove =
              targetWasNonEmpty || completesCup || res.revealedIndices.length > 0;
            if (isSmartMove) {
              cur.combo += 1;
              if (cur.combo >= 2 && !isSolved(res.nextCups, res.nextHidden)) {
                const pos = rendererRef.current?.getCupCenter(dstIdx);
                const canvasRect = canvasRef.current?.getBoundingClientRect();
                const xPercent =
                  pos && canvasRect
                    ? Math.max(18, Math.min(82, (pos.x / canvasRect.width) * 100))
                    : 50;
                const yPercent =
                  pos && canvasRect
                    ? Math.max(22, Math.min(62, ((pos.y - 68) / canvasRect.height) * 100))
                    : 34;
                setComboPopup({
                  id: comboIdRef.current++,
                  streak: cur.combo,
                  xPercent,
                  yPercent,
                });
                cafeAudio.playCombo(cur.combo);
                if (comboTimerRef.current !== null) {
                  window.clearTimeout(comboTimerRef.current);
                }
                comboTimerRef.current = window.setTimeout(() => {
                  setComboPopup(null);
                  comboTimerRef.current = null;
                }, 1150);
              }
            } else {
              cur.combo = 0;
            }

            if (isSolved(res.nextCups, res.nextHidden)) {
              commitWin(cur.moves);
            } else {
              if (completesCup) {
                cafeAudio.playCupComplete();
                triggerHaptic([22, 35, 30]);
                const pos = rendererRef.current?.getCupCenter(dstIdx);
                const cRect = canvasRef.current?.getBoundingClientRect();
                if (pos && cRect) {
                  launchFlyingStars(1, { x: cRect.left + pos.x, y: cRect.top + pos.y });
                }
              }
              const stuck = !hasUsefulMove(
                res.nextCups,
                cur.levelData.capacity,
                res.nextHidden,
              );
              cur.deadEnd = stuck;
              setDeadEnd(stuck);
            }
          },
        },
        st.hidden,
      );
    },
    [commitWin, launchFlyingStars],
  );

  const handleCupTap = useCallback(
    (idx: number | null) => {
      cafeAudio.unlock();
      const renderer = rendererRef.current;
      const st = stateRef.current;
      if (!renderer || renderer.isPouring() || st.won) return;

      if (idx === null) {
        if (st.selected !== null) {
          st.selected = null;
          setSelected(null);
          cafeAudio.playPutDown();
        }
        return;
      }

      if (st.selected === null) {
        if (st.cups[idx].length === 0) {
          renderer.triggerInvalid(idx);
          cafeAudio.playInvalid();
          triggerHaptic([14, 30, 14]);
          return;
        }
        st.selected = idx;
        st.hint = null;
        setSelected(idx);
        renderer.triggerSlosh(idx, (Math.random() > 0.5 ? 1 : -1) * 3.1);
        cafeAudio.playPickup();
        triggerHaptic(12);
        return;
      }

      if (st.selected === idx) {
        st.selected = null;
        setSelected(null);
        renderer.triggerCupBounce(idx);
        cafeAudio.playPutDown();
        triggerHaptic(8);
        return;
      }

      triggerHaptic(10);
      attemptPour(st.selected, idx);
    },
    [attemptPour],
  );

  const pauseAudioForAd = useCallback(() => {
    cafeAudio.setAdMuted(true);
    cgGameplayStop();
  }, []);

  const resumeAudioAfterAd = useCallback(() => {
    cafeAudio.setAdMuted(false);
    setMuted(cafeAudio.isMuted());
  }, []);

  const showRefillToast = useCallback((label: string) => {
    setRefillToast(label);
    if (refillToastTimerRef.current !== null) {
      window.clearTimeout(refillToastTimerRef.current);
    }
    refillToastTimerRef.current = window.setTimeout(() => {
      setRefillToast(null);
      refillToastTimerRef.current = null;
    }, 1800);
  }, []);

  const handleUndo = useCallback(async () => {
    cafeAudio.unlock();
    const renderer = rendererRef.current;
    const st = stateRef.current;
    if (!renderer || renderer.isPouring() || st.won || adBusy) {
      return;
    }
    if (undoCharges <= 0) {
      setAdBusy(true);
      const rewarded = await requestRewardedAd(pauseAudioForAd, resumeAudioAfterAd);
      setAdBusy(false);
      cgGameplayStart();
      if (rewarded) {
        setUndoCharges(2);
        cafeAudio.playDecorUnlock();
        triggerHaptic([14, 24, 18]);
        showRefillToast(`${t.undo} ${t.powerUpRefilled}`);
      }
      return;
    }
    if (st.history.length === 0) {
      return;
    }
    const prev = st.history.pop()!;
    st.cups = prev.cups;
    st.hidden = prev.hidden;
    st.moves = Math.max(0, st.moves - 1);
    st.combo = 0;
    st.selected = null;
    st.hint = null;
    st.deadEnd = false;

    setCups(cloneCups(prev.cups));
    setHiddenMask(cloneHidden(prev.hidden));
    setHistoryLen(st.history.length);
    setMoves(st.moves);
    setUndoCharges((c) => Math.max(0, c - 1));
    setSelected(null);
    setDeadEnd(false);
    setComboPopup(null);
    cafeAudio.playUndo();
  }, [adBusy, undoCharges, pauseAudioForAd, resumeAudioAfterAd, showRefillToast, t.undo, t.powerUpRefilled]);

  const handleRestart = useCallback(() => {
    cafeAudio.unlock();
    const st = stateRef.current;
    const fresh = cloneCups(st.levelData.initialCups);
    const freshHidden = cloneHidden(st.levelData.initialHidden);
    st.cups = fresh;
    st.hidden = freshHidden;
    st.history = [];
    st.moves = 0;
    st.combo = 0;
    st.selected = null;
    st.hint = null;
    st.won = false;
    st.deadEnd = false;

    rendererRef.current?.resetEffects(st.levelData.cupCount);
    setCups(fresh);
    setHiddenMask(freshHidden);
    setHistoryLen(0);
    setMoves(0);
    setSelected(null);
    setWon(false);
    setStarAwardedThisWin(false);
    setDeadEnd(false);
    setExtraCupsAdded(0);
    setUndoCharges(2);
    setHintCharges(2);
    setNewRecipePopup(null);
    setComboPopup(null);
    cafeAudio.playSoftTick();
    cgGameplayStart();
  }, []);

  const handleHint = useCallback(async () => {
    cafeAudio.unlock();
    const renderer = rendererRef.current;
    const st = stateRef.current;
    if (!renderer || renderer.isPouring() || st.won || adBusy) return;

    if (hintCharges <= 0) {
      setAdBusy(true);
      const rewarded = await requestRewardedAd(pauseAudioForAd, resumeAudioAfterAd);
      setAdBusy(false);
      cgGameplayStart();
      if (rewarded) {
        setHintCharges(2);
        cafeAudio.playDecorUnlock();
        triggerHaptic([14, 24, 18]);
        showRefillToast(`${t.hint} ${t.powerUpRefilled}`);
      }
      return;
    }

    const hintMove = findHint(st.cups, st.levelData.capacity, st.hidden);
    if (hintMove) {
      st.hint = hintMove;
      st.selected = null;
      setSelected(null);
      setHintCharges((c) => Math.max(0, c - 1));
      cafeAudio.playSoftTick();
      triggerHaptic(10);
    } else {
      st.deadEnd = true;
      setDeadEnd(true);
      cafeAudio.playInvalid();
    }
  }, [adBusy, hintCharges, pauseAudioForAd, resumeAudioAfterAd, showRefillToast, t.hint, t.powerUpRefilled]);

  const handleNextLevel = useCallback(async () => {
    if (adBusy) return;
    cafeAudio.unlock();
    cafeAudio.playSoftTick();
    const nextLv = stateRef.current.levelData.level + 1;

    if (progressRef.current.levelsSinceAd >= 3) {
      persist({ levelsSinceAd: 0 });
      setAdBusy(true);
      await requestMidgameAd(pauseAudioForAd, resumeAudioAfterAd);
      setAdBusy(false);
    }
    loadLevel(nextLv);
  }, [adBusy, loadLevel, persist, pauseAudioForAd, resumeAudioAfterAd]);

  const handleSelectLevelFromMap = useCallback(
    (lv: number) => {
      cafeAudio.unlock();
      cafeAudio.playSoftTick();
      triggerHaptic(12);
      setShowLevelsModal(false);
      setShowTitle(false);
      loadLevel(lv);
    },
    [loadLevel],
  );

  const handleOpenChest = useCallback(() => {
    if (!pendingChest || pendingChest.opened) return;
    cafeAudio.unlock();
    cafeAudio.playChestOpen();
    rendererRef.current?.triggerGiftBurst();
    rendererRef.current?.triggerWinCelebration();
    triggerHaptic([24, 40, 32, 40, 60]);
    cgHappyTime();
    setPendingChest({ ...pendingChest, opened: true });
  }, [pendingChest]);

  const handleClaimChest = useCallback(() => {
    if (!pendingChest) return;
    const { milestoneLevel, bonusStars } = pendingChest;
    const nextStars = progressRef.current.stars + bonusStars;
    const nextTotal = progressRef.current.totalStarsEarned + bonusStars;
    const nextClaimed = progressRef.current.claimedChests.includes(milestoneLevel)
      ? progressRef.current.claimedChests
      : [...progressRef.current.claimedChests, milestoneLevel];

    persist({
      stars: nextStars,
      totalStarsEarned: nextTotal,
      claimedChests: nextClaimed,
    });
    setStars(nextStars);
    launchFlyingStars(bonusStars);
    cafeAudio.playDailyGift();
    triggerHaptic([18, 30, 26]);
    setPendingChest(null);
  }, [launchFlyingStars, pendingChest, persist]);

  const handleAddCupAd = useCallback(async () => {
    if (adBusy || won) return;
    const st = stateRef.current;
    if (st.cups.length >= 10 || extraCupsAdded >= 2) return;
    cafeAudio.unlock();

    setAdBusy(true);
    const rewarded = await requestRewardedAd(pauseAudioForAd, resumeAudioAfterAd);
    setAdBusy(false);
    cgGameplayStart();

    if (!rewarded) return;
    const renderer = rendererRef.current;
    if (renderer?.isPouring()) return;

    const updatedCups = [...st.cups.map((c) => c.slice()), []];
    const updatedHidden = [...cloneHidden(st.hidden), []];
    const updatedLevelData: LevelData = {
      ...st.levelData,
      cupCount: updatedCups.length,
    };

    st.cups = updatedCups;
    st.hidden = updatedHidden;
    st.levelData = updatedLevelData;
    st.hint = null;
    st.deadEnd = false;

    setCups(updatedCups);
    setHiddenMask(updatedHidden);
    setLevelData(updatedLevelData);
    setDeadEnd(false);
    setExtraCupsAdded((n) => n + 1);
    cafeAudio.playDecorUnlock();
  }, [adBusy, won, extraCupsAdded, pauseAudioForAd, resumeAudioAfterAd]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = cafeAudio.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleUnlockOrToggleDecor = useCallback(
    (id: DecorId, cost: number) => {
      cafeAudio.unlock();
      const isOwned = progressRef.current.unlockedDecor.includes(id);
      if (isOwned) {
        const isActive = progressRef.current.activeDecor.includes(id);
        const nextActive = isActive
          ? progressRef.current.activeDecor.filter((x) => x !== id)
          : [...progressRef.current.activeDecor, id];
        persist({ activeDecor: nextActive });
        setActiveDecor(nextActive);
        if (!isActive && id === 'vintage_radio') {
          cafeAudio.playRadioChord();
        } else {
          cafeAudio.playSoftTick();
        }
        return;
      }

      if (progressRef.current.stars < cost) {
        cafeAudio.playInvalid();
        return;
      }

      const nextStars = progressRef.current.stars - cost;
      const nextUnlocked = [...progressRef.current.unlockedDecor, id];
      const nextActive = [...progressRef.current.activeDecor, id];

      persist({
        stars: nextStars,
        unlockedDecor: nextUnlocked,
        activeDecor: nextActive,
      });

      setStars(nextStars);
      setUnlockedDecor(nextUnlocked);
      setActiveDecor(nextActive);
      setShowDecorModal(false);
      setStoryDecor(id);

      rendererRef.current?.triggerDecorCelebration(id);
      cgHappyTime();

      if (storyTimerRef.current !== null) {
        window.clearTimeout(storyTimerRef.current);
      }
      storyTimerRef.current = window.setTimeout(() => {
        setStoryDecor(null);
        storyTimerRef.current = null;
      }, 6500);

      if (id === 'vintage_radio') {
        cafeAudio.playRadioChord();
      } else {
        cafeAudio.playDecorUnlock();
      }
    },
    [persist],
  );

  // Main Canvas & 60fps animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = new CafeRenderer();
    renderer.resetEffects(stateRef.current.levelData.cupCount);
    rendererRef.current = renderer;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    stateRef.current.reducedMotion = mq.matches;
    const onMqChange = (e: MediaQueryListEvent) => {
      stateRef.current.reducedMotion = e.matches;
    };
    mq.addEventListener?.('change', onMqChange);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      renderer.resize(rect.width, rect.height, dpr);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener('orientationchange', resize);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const st = stateRef.current;
      let tutorialMove: [number, number] | null = null;
      if (
        !st.showTitle &&
        !st.hasAnyModal &&
        !st.won &&
        !st.hint &&
        st.levelData.level === 1 &&
        st.moves === 0
      ) {
        if (st.selected !== null && st.cups[st.selected]?.length > 0) {
          const targetIdx = st.cups.findIndex(
            (c, i) => i !== st.selected && c.length === 0,
          );
          if (targetIdx >= 0) {
            tutorialMove = [st.selected, targetIdx];
          }
        } else if (st.cups.length >= 3 && st.cups[0].length > 0 && st.cups[2].length === 0) {
          tutorialMove = [0, 2];
        }
      }

      const snap = {
        cups: st.cups,
        hidden: st.hidden,
        capacity: st.levelData.capacity,
        selected: st.selected,
        hovered: st.hovered,
        hint: st.hint,
        won: st.won,
        introActive: !st.hasMadeFirstMove,
        reducedMotion: st.reducedMotion,
        activeDecor: st.activeDecor,
        appTitle: st.appTitle,
        tutorialMove,
        level: st.levelData.level,
      };
      renderer.update(dt, snap);
      renderer.render(ctx, snap);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('orientationchange', resize);
      mq.removeEventListener?.('change', onMqChange);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (isLoading) return;
      if (hasAnyModal) {
        if (e.key === 'Escape') {
          if (showDecorModal) setShowDecorModal(false);
          else if (showLevelsModal) setShowLevelsModal(false);
          else if (showRecipesModal) setShowRecipesModal(false);
          else if (showLangModal && progressRef.current.language) setShowLangModal(false);
        }
        return;
      }
      if (showTitle) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePlayFromTitle();
        }
        return;
      }
      const key = e.key.toLowerCase();
      if (stateRef.current.won && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        void handleNextLevel();
        return;
      }
      if (key >= '1' && key <= '9') {
        const idx = parseInt(key, 10) - 1;
        if (idx < stateRef.current.cups.length) {
          handleCupTap(idx);
        }
      } else if (key === 'z') {
        handleUndo();
      } else if (key === 'r') {
        handleRestart();
      } else if (key === 'h') {
        handleHint();
      } else if (key === 'm') {
        handleToggleMute();
      } else if (key === 'escape') {
        handleCupTap(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isLoading,
    showTitle,
    hasAnyModal,
    showDecorModal,
    showLevelsModal,
    showRecipesModal,
    showLangModal,
    handlePlayFromTitle,
    handleCupTap,
    handleUndo,
    handleRestart,
    handleHint,
    handleToggleMute,
    handleNextLevel,
  ]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isLoading || showTitle || hasAnyModal) return;
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = renderer.hitTestCup(x, y);
    if (hit === null && renderer.hitTestRadio(x, y)) {
      cafeAudio.unlock();
      cafeAudio.playRadioChord();
      triggerHaptic(14);
      return;
    }
    handleCupTap(hit);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch' || showTitle || hasAnyModal) return;
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = renderer.hitTestCup(x, y);
    const overRadio = hit === null && renderer.hitTestRadio(x, y);
    stateRef.current.hovered = hit;
    canvas.style.cursor = (hit !== null && !won) || overRadio ? 'pointer' : 'default';
  };

  const onPointerLeave = () => {
    stateRef.current.hovered = null;
  };

  const activeDrink =
    selected !== null && cups[selected]?.length
      ? cups[selected][cups[selected].length - 1]
      : null;

  const remainingMystery = hiddenMask.reduce(
    (sum, row) => sum + row.filter(Boolean).length,
    0,
  );
  const currentBest = bestMovesMap[`L_${levelData.level}`];
  const orderTitle = t.orderTemplates[levelData.orderTemplateIdx % t.orderTemplates.length];
  const leoMessage = t.leoMessages[(levelData.level - 1) % t.leoMessages.length];
  const currentLangOption = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  const isDailyAvailable = dailyClaimedDate !== getTodayDateKey();
  const moveWord = moves === 1 ? t.moveSingular : t.movePlural;
  const unlockedRecipeIds = getUnlockedRecipesForLevel(completedLevels);

  return (
    <div className="flex h-dvh w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,#4B2D18_0%,#2A180C_52%,#170C05_100%)] p-0 select-none md:p-3 lg:p-4">
      <div
        ref={frameRef}
        className="relative h-full w-full max-w-[1360px] overflow-hidden bg-[#241710] md:rounded-2xl md:border-[6px] md:border-[#6B3F20] md:shadow-[0_0_0_1px_rgba(255,214,138,0.28),inset_0_0_0_1px_rgba(255,224,166,0.18),0_26px_70px_rgba(0,0,0,0.72)]"
      >
        {/* Flying Golden Stars Overlay */}
        <FlyingStars items={flyingStars} onAllDone={handleFlyingStarDone} />

        {/* Keep canvas strictly LTR for rock-solid cup coordinates & touch hit-testing */}
        <div dir="ltr" className="h-full w-full">
          <canvas
            ref={canvasRef}
            className="cafe-canvas block h-full w-full"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerLeave={onPointerLeave}
            aria-label={t.boardLabel}
          />
        </div>

        {/* Minimal Top Bar HUD (hidden on Title Screen so welcome overlay shines) */}
        {!showTitle && (
          <header
            dir={dir}
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:gap-4 sm:px-6 sm:pt-4"
          >
            {/* Top-left Home button + Brand Wordmark */}
            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  cafeAudio.unlock();
                  cafeAudio.playSoftTick();
                  triggerHaptic(8);
                  cgGameplayStop();
                  setShowTitle(true);
                }}
                aria-label={t.homeBtn}
                title={t.homeBtn}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#27170E]/82 text-[#FFE3A6] backdrop-blur-sm border border-[#FFE099]/28 transition-colors hover:bg-[#3A2315]/95 active:scale-95 shrink-0 sm:h-10 sm:w-10"
              >
                <Home className="h-[18px] w-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  cafeAudio.unlock();
                  cafeAudio.playSoftTick();
                  triggerHaptic(8);
                  cgGameplayStop();
                  setShowTitle(true);
                }}
                aria-label={t.homeTitle}
                className="font-display text-lg font-bold tracking-tight text-[#FFF7E8] drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 active:scale-95 sm:text-2xl"
              >
                {t.appTitle}
              </button>
            </div>

            {/* Desktop level, moves & mystery counter */}
            <div
              className="hidden items-center gap-2 text-sm font-medium text-[#F7EAD2]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)] tabular-nums whitespace-nowrap shrink-0 md:flex"
              aria-live="polite"
            >
              <span>
                {t.levelLabel} {levelData.level}
              </span>
              <span aria-hidden="true" className="opacity-60">·</span>
              <span className="max-w-[190px] truncate text-[#FFE8BC]/90">
                {t.worldThemes[getWorldTheme(levelData.level).id]}
              </span>
              <span aria-hidden="true" className="opacity-60">·</span>
              <span>
                {moves} {moveWord}
              </span>
              {remainingMystery > 0 && (
                <>
                  <span aria-hidden="true" className="opacity-60">·</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#472A57]/85 px-2 py-0.5 text-xs font-bold text-[#F3E8FF] border border-[#D8B4FE]/40">
                    <span>?</span>
                    <span>{remainingMystery}</span>
                  </span>
                </>
              )}
            </div>

            {/* Right controls: Star Counter Badge, Restart, Language, Mute */}
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
              <div
                ref={starBadgeHudRef}
                className={`flex h-9 items-center gap-1 rounded-xl bg-[#27170E]/82 px-2.5 text-xs font-bold tabular-nums text-[#FFD670] backdrop-blur-sm border border-[#FFE099]/35 sm:h-10 sm:px-3 sm:text-sm ${
                  starBump ? 'animate-star-badge-bump' : ''
                }`}
                aria-label={`${stars} ${t.goldenStars}`}
              >
                <Star className="h-3.5 w-3.5 fill-[#FFD166] text-[#FFD166] sm:h-4 sm:w-4" />
                <span>{stars}</span>
              </div>

              <button
                type="button"
                onClick={handleRestart}
                aria-label={t.restart}
                title={t.restart}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#27170E]/74 text-[#FFF5E2] backdrop-blur-sm border border-[#FFE5BA]/18 transition-colors hover:bg-[#3A2315]/90 active:scale-95 sm:h-10 sm:w-10"
              >
                <RotateCcw className="h-[17px] w-[17px]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  cafeAudio.unlock();
                  cafeAudio.playSoftTick();
                  setShowLangModal(true);
                }}
                aria-label={t.languageBtn}
                title={t.languageBtn}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#27170E]/74 text-[#FFF5E2] backdrop-blur-sm border border-[#FFE5BA]/18 transition-colors hover:bg-[#3A2315]/90 active:scale-95 sm:h-10 sm:w-10"
              >
                <Globe className="h-[17px] w-[17px]" />
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? t.unmute : t.mute}
                title={muted ? t.unmute : t.mute}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#27170E]/74 text-[#FFF5E2] backdrop-blur-sm border border-[#FFE5BA]/18 transition-colors hover:bg-[#3A2315]/90 active:scale-95 sm:h-10 sm:w-10"
              >
                {muted ? (
                  <VolumeX className="h-[17px] w-[17px] opacity-80" />
                ) : (
                  <Volume2 className="h-[17px] w-[17px]" />
                )}
              </button>
            </div>
          </header>
        )}

        {/* Mobile / tablet compact level counter beneath header */}
        {!showTitle && (
          <div
            dir={dir}
            className="pointer-events-none absolute inset-x-0 top-[max(3.35rem,calc(env(safe-area-inset-top)+2.7rem))] z-10 flex justify-center md:hidden"
            aria-live="polite"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-[#FFF4DE]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] tabular-nums">
              <span>
                {t.levelLabel} {levelData.level}
              </span>
              <span aria-hidden="true" className="opacity-65">·</span>
              <span>
                {moves} {moveWord}
              </span>
              {remainingMystery > 0 && (
                <>
                  <span aria-hidden="true" className="opacity-65">·</span>
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-[#472A57]/85 px-1.5 py-0.5 text-[11px] font-bold text-[#F3E8FF] border border-[#D8B4FE]/40">
                    <span>?</span>
                    <span>{remainingMystery}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Floating Juicy COMBO! Streak Popup */}
        {!showTitle && comboPopup && !won && !hasAnyModal && (
          <div
            key={comboPopup.id}
            style={{ left: `${comboPopup.xPercent}%`, top: `${comboPopup.yPercent}%` }}
            className="pointer-events-none absolute z-30 animate-combo-pop whitespace-nowrap"
            aria-live="polite"
          >
            <div className="flex items-center gap-1 rounded-2xl bg-gradient-to-b from-[#FFE68C] to-[#ED9633] px-3.5 py-1.5 text-sm font-black tracking-wide text-[#2A1104] border-2 border-[#FFF8D8] shadow-[0_8px_24px_rgba(245,166,35,0.65)] sm:text-base">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>
                {comboPopup.streak >= 5 ? t.megaComboWord : t.comboWord} x{comboPopup.streak}!
              </span>
            </div>
          </div>
        )}

        {/* Gentle arrival banner when crossing into a new cafe location every 5 levels */}
        {!showTitle && locationToast && !won && !hasAnyModal && (
          <div
            dir={dir}
            className="pointer-events-none absolute inset-x-0 top-[max(4.75rem,calc(env(safe-area-inset-top)+4.1rem))] z-20 flex justify-center px-4 md:top-[4.35rem]"
            aria-live="polite"
          >
            <div className="rounded-xl bg-[#1F140D]/82 px-4 py-1.5 text-center text-xs font-semibold text-[#FFF4DC] backdrop-blur-md border border-[#FFE4B5]/24 shadow-[0_8px_24px_rgba(0,0,0,0.45)] animate-gentle-rise sm:text-sm">
              {t.worldThemes[locationToast]}
            </div>
          </div>
        )}

        {/* Subtle first-move guidance */}
        {!showTitle && showTip && !won && !deadEnd && !hasAnyModal && (
          <div
            dir={dir}
            className="pointer-events-none absolute inset-x-0 top-[14%] z-10 flex justify-center px-4 sm:top-[13%]"
          >
            <p className="rounded-xl bg-[#23140C]/68 px-4 py-2 text-center text-xs font-medium text-[#FFF3DC] backdrop-blur-sm border border-[#FFE4B5]/14 shadow-lg sm:text-sm">
              {t.tipFirstMove}
            </p>
          </div>
        )}

        {/* Dead-end gentle prompt */}
        {!showTitle && deadEnd && !won && !hasAnyModal && (
          <div
            dir={dir}
            className="absolute inset-x-0 top-[15%] z-20 flex justify-center px-4 animate-gentle-rise"
          >
            <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-[#26160D]/92 px-5 py-3 text-[#FFF4DF] border border-[#F5C576]/30 shadow-2xl backdrop-blur-md">
              <span className="text-sm font-medium whitespace-nowrap">
                {t.noMovesLeft}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleUndo()}
                  disabled={historyLen === 0 && undoCharges > 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF3DC]/14 px-3.5 py-1.5 text-xs font-semibold text-[#FFF4DF] transition-colors hover:bg-[#FFF3DC]/24 whitespace-nowrap disabled:opacity-40"
                >
                  <span>{t.undo}</span>
                  {undoCharges <= 0 && (
                    <span className="rounded bg-[#FFD166] px-1.5 py-0.5 text-[10px] font-black text-[#231208]">
                      {t.adShortLabel}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="rounded-lg bg-[#E39A4C] px-3.5 py-1.5 text-xs font-semibold text-[#231208] transition-colors hover:bg-[#F2AE63] whitespace-nowrap"
                >
                  {t.restart}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Victory Overlay with Star Rating, Leo's Message & Newly Unlocked Recipe Card */}
        {!showTitle && won && !hasAnyModal && (
          <div
            dir={dir}
            className="absolute inset-x-0 top-[8%] z-20 flex justify-center px-4 animate-gentle-rise sm:top-[10%]"
          >
            <div className="flex w-full max-w-md flex-col items-center gap-3 rounded-2xl bg-[#24150D]/92 px-5 py-5 text-[#FFF5E2] border border-[#FFE099]/35 shadow-[0_20px_52px_rgba(0,0,0,0.58)] backdrop-blur-md sm:px-6">
              <div className="flex w-full items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#FFE3A6]">
                    {t.orderReady}
                  </h2>
                  <p className="text-xs font-medium text-[#F5E6CA]/85">
                    {t.levelLabel} {levelData.level} · {orderTitle}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-0.5" aria-label={`${winStarsEarned} stars`}>
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-5 w-5 ${
                          s <= winStarsEarned
                            ? 'fill-[#FFD166] text-[#FFD166] drop-shadow-[0_0_6px_rgba(255,209,102,0.65)]'
                            : 'text-[#FFF4DF]/20'
                        }`}
                      />
                    ))}
                  </div>
                  {starAwardedThisWin && (
                    <span className="text-[11px] font-bold text-[#FFE192]">
                      {t.starEarned}
                    </span>
                  )}
                </div>
              </div>

              {/* Newly unlocked collectible Recipe highlight */}
              {newRecipePopup && (
                <button
                  type="button"
                  onClick={() => setShowRecipesModal(true)}
                  className="flex w-full items-center gap-3 rounded-xl bg-gradient-to-r from-[#4B2B17] to-[#3B2136] p-2.5 text-start border border-[#FFD166]/45 transition-transform hover:scale-[1.01] active:scale-99"
                >
                  <RecipeArt recipe={newRecipePopup} unlocked className="h-14 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[#FFD88A]">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.newRecipeUnlocked}</span>
                    </div>
                    <p className="truncate text-sm font-bold text-[#FFF5E2]">
                      {getRecipeCopy(newRecipePopup.id, lang).name}
                    </p>
                  </div>
                  <BookOpen className="h-4 w-4 shrink-0 text-[#FFE099]" />
                </button>
              )}

              {/* Cafe owner Leo's warm story note */}
              <div className="flex w-full items-center gap-3 rounded-xl bg-[#341F13]/85 p-3 border border-[#FFE5BA]/14">
                {leoImgError ? (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5A715A] text-base font-bold text-[#FFF5E2] border border-[#FFE0A0]/40">
                    L
                  </div>
                ) : (
                  <img
                    src={LEO_PORTRAIT}
                    alt={t.leoName}
                    referrerPolicy="no-referrer"
                    onError={() => setLeoImgError(true)}
                    className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#FFE0A0]/45 shadow-md"
                  />
                )}
                <div className="min-w-0 flex-1 text-start">
                  <p className="text-[11px] font-semibold text-[#FFD88A]">
                    {t.leoName}
                  </p>
                  <p className="text-xs leading-relaxed text-[#FFF3DE]/92 sm:text-sm">
                    {leoMessage}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs tabular-nums text-[#FFF3DC]/90 sm:text-sm">
                <span>
                  {moves} {moveWord}
                </span>
                <span aria-hidden="true" className="opacity-50">·</span>
                <span>
                  {t.goalLabel} {levelData.optimalMoves}
                </span>
                {currentBest !== undefined && (
                  <>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span>
                      {t.bestLabel} {currentBest}
                    </span>
                  </>
                )}
              </div>

              <div className="flex w-full flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="rounded-xl bg-[#FFF3DC]/12 px-3.5 py-2.5 text-xs font-semibold text-[#FFF4DF] transition-colors hover:bg-[#FFF3DC]/22 whitespace-nowrap sm:text-sm"
                >
                  {t.replay}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    cafeAudio.unlock();
                    cafeAudio.playSoftTick();
                    setShowDecorModal(true);
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-[#FFF3DC]/16 px-3.5 py-2.5 text-xs font-semibold text-[#FFE29A] transition-colors hover:bg-[#FFF3DC]/26 whitespace-nowrap sm:text-sm"
                >
                  <Palette className="h-4 w-4 shrink-0" />
                  <span>{t.decorateCafe}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleNextLevel()}
                  className="flex-1 rounded-xl bg-[#E89B48] px-4 py-2.5 text-xs font-semibold text-[#231208] transition-colors hover:bg-[#F5AE60] whitespace-nowrap sm:text-sm"
                >
                  {t.nextLevel}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Animated Story Scene with Leo celebrating a newly unlocked cafe upgrade */}
        {!showTitle && storyDecor && !hasAnyModal && (
          <div
            dir={dir}
            className="absolute inset-x-0 top-[11%] z-30 flex justify-center px-4 animate-gentle-rise sm:top-[12%]"
          >
            <div className="flex w-full max-w-md flex-col gap-3 rounded-2xl bg-[#24150D]/92 px-5 py-4 text-[#FFF5E2] border border-[#FFE099]/45 shadow-[0_20px_54px_rgba(0,0,0,0.58)] backdrop-blur-md">
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0 animate-gentle-float">
                  <div className="absolute -inset-1 rounded-full bg-[#FFE08A]/35 blur-sm" aria-hidden="true" />
                  {leoImgError ? (
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#5A715A] text-lg font-bold text-[#FFF5E2] border-2 border-[#FFE099]">
                      L
                    </div>
                  ) : (
                    <img
                      src={LEO_PORTRAIT}
                      alt={t.leoName}
                      referrerPolicy="no-referrer"
                      onError={() => setLeoImgError(true)}
                      className="relative h-14 w-14 rounded-full object-cover border-2 border-[#FFE099] shadow-lg"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 text-start">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFE192]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {t.decorStoryTitle} · {t.decor[storyDecor].name}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#FFF5E2]/95 sm:text-sm">
                    {t.decorStory[storyDecor]}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (storyTimerRef.current !== null) {
                      window.clearTimeout(storyTimerRef.current);
                      storyTimerRef.current = null;
                    }
                    setStoryDecor(null);
                    setShowDecorModal(true);
                  }}
                  className="rounded-lg bg-[#FFF3DC]/14 px-3 py-1.5 text-xs font-semibold text-[#FFE29A] transition-colors hover:bg-[#FFF3DC]/24 whitespace-nowrap"
                >
                  {t.backToShopBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (storyTimerRef.current !== null) {
                      window.clearTimeout(storyTimerRef.current);
                      storyTimerRef.current = null;
                    }
                    setStoryDecor(null);
                  }}
                  className="rounded-lg bg-[#E89B48] px-3.5 py-1.5 text-xs font-semibold text-[#231208] transition-colors hover:bg-[#F5AE60] whitespace-nowrap"
                >
                  {t.wonderfulBtn}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Smart Bottom Toolbar + Compact Drink Legend */}
        {!showTitle && (
          <footer
            dir={dir}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4"
          >
            {/* Compact Drink Color Legend */}
            <div className="flex max-w-full flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-[#F7EAD2]/92 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] sm:gap-x-3.5 sm:text-xs">
              {levelData.drinks.map((dId) => {
                const d = DRINKS[dId];
                const isHighlighted = activeDrink === dId;
                return (
                  <span
                    key={dId}
                    className={`inline-flex items-center gap-1 transition-opacity ${
                      activeDrink && !isHighlighted ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                      style={{
                        background: `radial-gradient(circle at 35% 30%, ${d.highlight}, ${d.mid} 68%, ${d.dark})`,
                        boxShadow: `0 0 0 1px ${d.swatchBorder}${isHighlighted ? ', 0 0 0 2px #FFE29A' : ''}`,
                      }}
                    />
                    <span className={isHighlighted ? 'text-[#FFE6A8]' : ''}>
                      {t.drinks[dId]}
                    </span>
                  </span>
                );
              })}
            </div>

            {/* Refill Toast when +2 Undo or Hint charges are granted */}
            {refillToast && (
              <div className="rounded-xl bg-[#27160D]/94 px-3.5 py-1.5 text-xs font-bold text-[#FFE28A] border border-[#FFD166]/55 shadow-xl animate-gentle-rise">
                {refillToast}
              </div>
            )}

            {/* Clean Smart Bottom Toolbar: Undo (2/Ad) | Hint (2/Ad) | +1 Cup (Ad) | Decorate */}
            <div className="pointer-events-auto flex items-center justify-center gap-2 rounded-2xl bg-[#24140B]/84 p-1.5 backdrop-blur-md border border-[#FFE099]/24 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
              <button
                type="button"
                onClick={() => void handleUndo()}
                disabled={adBusy || won || (undoCharges > 0 && historyLen === 0)}
                aria-label={t.undo}
                className="relative flex h-10 items-center gap-1.5 rounded-xl bg-[#3A2315]/90 px-3 text-xs font-semibold text-[#FFF4DE] border border-[#FFE5BA]/15 transition-colors hover:bg-[#4A2D1B] active:scale-95 disabled:opacity-38 disabled:pointer-events-none whitespace-nowrap sm:px-3.5 sm:text-sm"
              >
                <Undo2 className="h-4 w-4 shrink-0" />
                <span>{t.undo}</span>
                {undoCharges > 0 ? (
                  <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-md bg-[#FFF3DC]/18 px-1 text-[10px] font-bold tabular-nums text-[#FFE5A8]">
                    {undoCharges}
                  </span>
                ) : (
                  <span className="rounded-md bg-[#FFD166] px-1.5 py-0.5 text-[10px] font-black leading-none text-[#231208] shadow-sm">
                    {t.adShortLabel}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleHint()}
                disabled={adBusy || won}
                aria-label={t.hint}
                className="relative flex h-10 items-center gap-1.5 rounded-xl bg-[#3A2315]/90 px-3 text-xs font-semibold text-[#FFE199] border border-[#FFE099]/25 transition-colors hover:bg-[#4A2D1B] active:scale-95 disabled:opacity-38 disabled:pointer-events-none whitespace-nowrap sm:px-3.5 sm:text-sm"
              >
                <Lightbulb className="h-4 w-4 shrink-0" />
                <span>{t.hint}</span>
                {hintCharges > 0 ? (
                  <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-md bg-[#FFD166]/22 px-1 text-[10px] font-bold tabular-nums text-[#FFE59C]">
                    {hintCharges}
                  </span>
                ) : (
                  <span className="rounded-md bg-[#FFD166] px-1.5 py-0.5 text-[10px] font-black leading-none text-[#231208] shadow-sm">
                    {t.adShortLabel}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={adBusy || won || cups.length >= 10 || extraCupsAdded >= 2}
                onClick={() => void handleAddCupAd()}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-[#E89B48] px-3 text-xs font-bold text-[#231208] shadow-sm transition-colors hover:bg-[#F5AE60] active:scale-95 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap sm:px-4 sm:text-sm"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>{adBusy ? t.adLoading : t.addCupAd}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  cafeAudio.unlock();
                  cafeAudio.playSoftTick();
                  setShowDecorModal(true);
                }}
                aria-label={t.decorateCafe}
                title={t.decorateCafe}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3A2315]/90 text-[#FFE099] border border-[#FFE5BA]/15 transition-colors hover:bg-[#4A2D1B] active:scale-95 shrink-0 sm:w-auto sm:gap-1.5 sm:px-3"
              >
                <Palette className="h-4 w-4 shrink-0" />
                <span className="hidden text-xs font-semibold sm:inline sm:text-sm">
                  {t.decorateCafe}
                </span>
              </button>
            </div>
          </footer>
        )}

        {/* Sleek Animated 'Chai & Pour' Loading Screen (0% to 100% over 1.5s) */}
        {isLoading && (
          <div
            dir={dir}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#462815_0%,#24140B_58%,#130A05_100%)] px-6 text-center"
            role="status"
            aria-live="polite"
            aria-label={t.loadingLabel}
          >
            <div className="flex flex-col items-center gap-4 animate-title-pop">
              <ChaiPourLogo size="md" />

              <div>
                <h1 className="font-display text-4xl font-bold tracking-tight text-[#FFF7E6] drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)] sm:text-5xl">
                  {t.appTitle}
                </h1>
                <p className="mt-1.5 text-sm font-medium text-[#FFE4B5]/85">
                  {t.loadingLabel}
                </p>
              </div>

              <div className="flex w-64 flex-col items-center gap-2 sm:w-72">
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#3A2213] border border-[#FFE099]/28 shadow-inner">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D47A26] via-[#F4B24E] to-[#FFE58F] shadow-[0_0_12px_rgba(255,214,102,0.55)]"
                    style={{ width: `${loadPercent}%` }}
                  />
                </div>
                <span className="text-xs font-bold tabular-nums text-[#FFE099]">
                  {loadPercent}%
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Polished Title Screen Hub: PLAY, Levels, Recipes, Decorate Cafe, Daily Reward & Language */}
        {!isLoading && showTitle && (
          <div
            dir={dir}
            className="absolute inset-0 z-30 flex flex-col justify-between bg-gradient-to-b from-[#1A0E07]/66 via-[#1C1009]/34 to-[#1A0E07]/76 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-6"
          >
            {/* Top utility strip */}
            <div className="flex items-center justify-between gap-3">
              <div
                ref={starBadgeTitleRef}
                className={`flex items-center gap-2 rounded-2xl bg-[#26160D]/86 px-3.5 py-2 border border-[#FFE099]/35 shadow-lg backdrop-blur-md ${
                  starBump ? 'animate-star-badge-bump' : ''
                }`}
              >
                <Star className="h-5 w-5 fill-[#FFD166] text-[#FFD166] drop-shadow-[0_0_6px_rgba(255,209,102,0.55)]" />
                <span className="text-base font-bold tabular-nums text-[#FFF4DC]">
                  {stars}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    cafeAudio.unlock();
                    cafeAudio.playSoftTick();
                    triggerHaptic(8);
                    setShowLangModal(true);
                  }}
                  aria-label={t.languageBtn}
                  className="flex h-10 items-center gap-2 rounded-2xl bg-[#26160D]/86 px-3.5 text-sm font-semibold text-[#FFF4DC] border border-[#FFE5BA]/25 shadow-lg backdrop-blur-md transition-colors hover:bg-[#3B2316] active:scale-95 whitespace-nowrap"
                >
                  <Globe className="h-4 w-4 text-[#FFE099] shrink-0" />
                  <span>{currentLangOption.nativeName}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? t.unmute : t.mute}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#26160D]/86 text-[#FFF4DC] border border-[#FFE5BA]/25 shadow-lg backdrop-blur-md transition-colors hover:bg-[#3B2316] active:scale-95"
                >
                  {muted ? (
                    <VolumeX className="h-[18px] w-[18px] opacity-80" />
                  ) : (
                    <Volume2 className="h-[18px] w-[18px]" />
                  )}
                </button>
              </div>
            </div>

            {/* Center hero lockup */}
            <div className="my-auto flex flex-col items-center gap-4 text-center animate-title-pop sm:gap-5">
              <div className="flex flex-col items-center">
                <ChaiPourLogo size="lg" className="mb-1" />

                <h1 className="font-display text-5xl font-bold tracking-tight text-[#FFF7E6] drop-shadow-[0_4px_20px_rgba(0,0,0,0.68)] sm:text-6xl">
                  {t.appTitle}
                </h1>
                <p className="mt-1.5 text-sm font-medium text-[#FFE6BA]/92 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)] sm:text-base">
                  {t.titleTagline}
                </p>
              </div>

              {/* Big Glowing PLAY Button */}
              <button
                type="button"
                onClick={handlePlayFromTitle}
                className="animate-play-glow flex min-h-[58px] min-w-[232px] items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-[#F9C66B] via-[#ED9F41] to-[#D47A26] px-10 py-3.5 text-2xl font-extrabold tracking-wide text-[#241106] border-2 border-[#FFF0C2]/80 transition-transform active:scale-95 sm:min-w-[264px] sm:text-3xl"
              >
                <Play className="h-7 w-7 fill-[#241106] text-[#241106] shrink-0" />
                <span>{t.playBtn}</span>
              </button>

              {/* Daily Reward Gift Box */}
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={handleClaimDailyReward}
                  className={`flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs font-bold border shadow-xl backdrop-blur-md transition-all active:scale-95 sm:px-5 sm:text-sm ${
                    isDailyAvailable
                      ? 'bg-[#3A2012]/92 text-[#FFE8A6] border-[#FFD166]/65 hover:bg-[#4A2917]'
                      : 'bg-[#24150D]/74 text-[#E6D5BA]/70 border-[#FFE5BA]/18'
                  }`}
                >
                  <span className={isDailyAvailable ? 'animate-gift-wiggle inline-flex' : 'inline-flex'}>
                    {isDailyAvailable ? (
                      <Gift className="h-4 w-4 text-[#FFD166]" />
                    ) : (
                      <Check className="h-4 w-4 text-[#B8D49E]" />
                    )}
                  </span>
                  <span className="whitespace-nowrap">
                    {isDailyAvailable ? t.dailyReward : t.dailyClaimed}
                  </span>
                  {isDailyAvailable && (
                    <span className="inline-flex items-center gap-0.5 rounded-lg bg-[#FFD166]/20 px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-[#FFE082]">
                      +2
                      <Star className="h-3 w-3 fill-[#FFD166] text-[#FFD166]" />
                    </span>
                  )}
                </button>

                {dailyToast && (
                  <div className="rounded-xl bg-[#27160D]/92 px-4 py-2 text-center border border-[#FFD166]/50 shadow-2xl animate-gentle-rise">
                    <p className="text-sm font-bold text-[#FFE08A]">
                      {t.dailyClaimToast}
                    </p>
                    <p className="text-xs text-[#F5E6CA]/85">{t.dailyComeBack}</p>
                  </div>
                )}

                <p className="text-xs font-medium text-[#F7EAD2]/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] tabular-nums sm:text-sm">
                  {t.levelLabel} {levelData.level}
                </p>
              </div>
            </div>

            {/* Bottom Navigation Hub: Levels | Recipes | Decorate Cafe */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  cafeAudio.unlock();
                  cafeAudio.playSoftTick();
                  triggerHaptic(10);
                  setShowLevelsModal(true);
                }}
                className="flex items-center gap-2 rounded-2xl bg-[#26160D]/86 px-4 py-2.5 text-xs font-semibold text-[#FFF4DF] border border-[#FFE099]/30 shadow-lg backdrop-blur-md transition-colors hover:bg-[#3A2315] active:scale-95 whitespace-nowrap sm:px-5 sm:text-sm"
              >
                <MapIcon className="h-4 w-4 text-[#FFE099] shrink-0" />
                <span>{t.levelsBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  cafeAudio.unlock();
                  cafeAudio.playSoftTick();
                  triggerHaptic(10);
                  setShowRecipesModal(true);
                }}
                className="flex items-center gap-2 rounded-2xl bg-[#26160D]/86 px-4 py-2.5 text-xs font-semibold text-[#FFF4DF] border border-[#FFE099]/30 shadow-lg backdrop-blur-md transition-colors hover:bg-[#3A2315] active:scale-95 whitespace-nowrap sm:px-5 sm:text-sm"
              >
                <BookOpen className="h-4 w-4 text-[#FFD166] shrink-0" />
                <span>{t.recipesBtn}</span>
                <span className="rounded-md bg-[#FFD166]/18 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#FFE08A]">
                  {unlockedRecipeIds.length}/{RECIPE_CATALOG.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  cafeAudio.unlock();
                  cafeAudio.playSoftTick();
                  triggerHaptic(10);
                  setShowDecorModal(true);
                }}
                className="flex items-center gap-2 rounded-2xl bg-[#26160D]/86 px-4 py-2.5 text-xs font-semibold text-[#FFF4DF] border border-[#FFE099]/30 shadow-lg backdrop-blur-md transition-colors hover:bg-[#3A2315] active:scale-95 whitespace-nowrap sm:px-5 sm:text-sm"
              >
                <Palette className="h-4 w-4 text-[#FFE099] shrink-0" />
                <span>{t.decorateCafe}</span>
              </button>
            </div>
          </div>
        )}

        {/* Level Select Map Modal */}
        {showLevelsModal && (
          <LevelsMapModal
            dir={dir}
            t={t}
            currentLevel={levelData.level}
            highestLevel={highestLevel}
            completedLevels={completedLevels}
            levelStars={levelStarsMap}
            onSelectLevel={handleSelectLevelFromMap}
            onClose={() => setShowLevelsModal(false)}
          />
        )}

        {/* Cafe Recipe Book Album Modal (54 Global Drinks) */}
        {showRecipesModal && (
          <RecipesBookModal
            dir={dir}
            lang={lang}
            t={t}
            unlockedRecipeIds={unlockedRecipeIds}
            onClose={() => setShowRecipesModal(false)}
          />
        )}

        {/* Mystery Gift Chest Milestone Popup (every 5th level won) */}
        {pendingChest && (
          <MysteryChestModal
            dir={dir}
            t={t}
            milestoneLevel={pendingChest.milestoneLevel}
            bonusStars={pendingChest.bonusStars}
            opened={pendingChest.opened}
            onOpen={handleOpenChest}
            onClaim={handleClaimChest}
          />
        )}

        {/* Language Selection Popup */}
        {showLangModal && (
          <div
            dir={dir}
            className="absolute inset-0 z-40 flex items-center justify-center bg-[#140B06]/62 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label={t.chooseLanguage}
          >
            <div className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-[#24150D]/95 p-6 text-[#FFF5E2] border border-[#FFE099]/35 shadow-[0_24px_64px_rgba(0,0,0,0.62)] animate-gentle-rise">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Globe className="h-5 w-5 text-[#FFE099] shrink-0" />
                  <h2 className="font-display text-xl font-bold tracking-tight text-[#FFE3A6]">
                    {t.chooseLanguage}
                  </h2>
                </div>
                {progressRef.current.language && (
                  <button
                    type="button"
                    onClick={() => setShowLangModal(false)}
                    aria-label={t.closeBtn}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF3DC]/10 text-[#FFF4DF] hover:bg-[#FFF3DC]/20"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2">
                {LANGUAGES.map((opt) => {
                  const isSelected = lang === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      dir={opt.dir}
                      onClick={() => handleSelectLanguage(opt.code)}
                      className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold transition-colors border ${
                        isSelected
                          ? 'bg-[#E89B48] text-[#231208] border-[#FFE0A0]'
                          : 'bg-[#341F13]/85 text-[#FFF5E2] border-[#FFE5BA]/16 hover:bg-[#44291A]'
                      }`}
                    >
                      <span>{opt.nativeName}</span>
                      {isSelected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Decorate Cafe Shop Modal */}
        {showDecorModal && (
          <div
            dir={dir}
            className="absolute inset-0 z-40 flex items-center justify-center bg-[#140B06]/64 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label={t.decorateCafe}
          >
            <div className="flex max-h-[86dvh] w-full max-w-lg flex-col gap-4 overflow-hidden rounded-2xl bg-[#24150D]/95 p-5 text-[#FFF5E2] border border-[#FFE099]/35 shadow-[0_24px_64px_rgba(0,0,0,0.62)] animate-gentle-rise sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#FFE3A6]">
                    {t.decorateCafe}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#F5E6CA]/80 sm:text-sm">
                    {t.decorateSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDecorModal(false)}
                  aria-label={t.closeBtn}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3DC]/10 text-[#FFF4DF] hover:bg-[#FFF3DC]/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between border-b border-[#FFE5BA]/14 pb-3 text-sm">
                <span className="text-[#F5E6CA]/85">{t.goldenStars}</span>
                <span className="inline-flex items-center gap-1.5 font-bold tabular-nums text-[#FFD670]">
                  <Star className="h-4 w-4 fill-[#FFD166] text-[#FFD166]" />
                  {stars}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {DECOR_CATALOG.map((item) => {
                  const owned = unlockedDecor.includes(item.id);
                  const active = activeDecor.includes(item.id);
                  const canAfford = stars >= item.cost;
                  const copy = t.decor[item.id];

                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col justify-between gap-3 rounded-xl p-3.5 border transition-colors ${
                        active
                          ? 'bg-[#3A2416]/92 border-[#FFE099]/40'
                          : 'bg-[#2E1B11]/85 border-[#FFE5BA]/14'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#231208] shadow-inner"
                          style={{ backgroundColor: item.accent }}
                        >
                          <DecorIcon id={item.id} />
                        </div>
                        <div className="min-w-0 flex-1 text-start">
                          <h3 className="text-sm font-semibold text-[#FFF5E2] truncate">
                            {copy.name}
                          </h3>
                          <p className="mt-0.5 text-xs leading-snug text-[#F5E6CA]/75">
                            {copy.desc}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        {owned ? (
                          <span className="text-xs font-medium text-[#FFE29A]">
                            {active ? t.ownedLabel : '—'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-[#FFD670]">
                            <Star className="h-3.5 w-3.5 fill-[#FFD166] text-[#FFD166]" />
                            {item.cost}
                          </span>
                        )}

                        <button
                          type="button"
                          disabled={!owned && !canAfford}
                          onClick={() => handleUnlockOrToggleDecor(item.id, item.cost)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            owned
                              ? active
                                ? 'bg-[#FFF3DC]/14 text-[#FFF4DF] hover:bg-[#FFF3DC]/24'
                                : 'bg-[#E89B48] text-[#231208] hover:bg-[#F5AE60]'
                              : canAfford
                                ? 'bg-[#E89B48] text-[#231208] hover:bg-[#F5AE60]'
                                : 'bg-[#FFF3DC]/8 text-[#FFF4DF]/40 cursor-not-allowed'
                          }`}
                        >
                          {owned
                            ? active
                              ? t.hideBtn
                              : t.showBtn
                            : t.unlockBtn}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-[#FFE5BA]/14 pt-3">
                <span className="text-xs text-[#F5E6CA]/70">
                  {t.needMoreStars}
                </span>
                <button
                  type="button"
                  onClick={() => setShowDecorModal(false)}
                  className="rounded-xl bg-[#E89B48] px-4 py-2 text-xs font-semibold text-[#231208] transition-colors hover:bg-[#F5AE60] whitespace-nowrap sm:text-sm"
                >
                  {t.closeBtn}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
