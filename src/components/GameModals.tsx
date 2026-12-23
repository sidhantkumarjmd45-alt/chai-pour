import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  BookOpen,
  Gift,
  Lock,
  Plus,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { LangCode, TranslationPack } from '../game/i18n';
import { getRecipeCopy } from '../game/recipeCopy';
import {
  RECIPE_CATALOG,
  type RecipeCategory,
  type RecipeId,
} from '../game/recipes';
import { getWorldTheme } from '../game/worldThemes';
import { RecipeArt } from './RecipeArt';

interface LevelsModalProps {
  dir: 'ltr' | 'rtl';
  t: TranslationPack;
  currentLevel: number;
  highestLevel: number;
  completedLevels: number[];
  levelStars: Record<string, number>;
  onSelectLevel: (lv: number) => void;
  onClose: () => void;
}

const LEVELS_BATCH_SIZE = 30;

/** Cozy infinite-scroll Level Select Map displaying 1000+ levels in dynamic 30-level batches */
export function LevelsMapModal({
  dir,
  t,
  currentLevel,
  highestLevel,
  completedLevels,
  levelStars,
  onSelectLevel,
  onClose,
}: LevelsModalProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const currentRef = useRef<HTMLButtonElement | null>(null);

  // Dynamically expand in batches of 30 as the player progresses (31-60, 61-90, ... 1000+)
  const [totalShown, setTotalShown] = useState<number>(() =>
    Math.max(
      LEVELS_BATCH_SIZE,
      Math.ceil((Math.max(highestLevel, currentLevel) + 10) / LEVELS_BATCH_SIZE) *
        LEVELS_BATCH_SIZE,
    ),
  );
  const completedSet = new Set(completedLevels);

  // Keep totalShown ahead whenever player unlocks deeper batches
  useEffect(() => {
    const needed =
      Math.ceil((Math.max(highestLevel, currentLevel) + 10) / LEVELS_BATCH_SIZE) *
      LEVELS_BATCH_SIZE;
    setTotalShown((prev) => Math.max(prev, needed));
  }, [highestLevel, currentLevel]);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  const loadMoreBatch = useCallback(() => {
    setTotalShown((prev) => prev + LEVELS_BATCH_SIZE);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 140) {
      setTotalShown((prev) => prev + LEVELS_BATCH_SIZE);
    }
  }, []);

  const jumpLatest = () => {
    currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Group into 5-level bands so each cafe location scenery is clearly previewed
  const zoneCount = Math.ceil(totalShown / 5);

  return (
    <div
      dir={dir}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#140B06]/68 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.levelsMapTitle}
    >
      <div className="flex max-h-[86dvh] w-full max-w-lg flex-col gap-3.5 overflow-hidden rounded-2xl bg-[#24150D]/96 p-5 text-[#FFF5E2] border border-[#FFE099]/35 shadow-[0_24px_64px_rgba(0,0,0,0.68)] animate-gentle-rise sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#FFE3A6]">
                {t.levelsMapTitle}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#F4BC5C]/24 to-[#E89B48]/18 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#FFE08A] border border-[#FFD166]/45 tabular-nums whitespace-nowrap">
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>{t.levelsCountBadge}</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#F5E6CA]/80 sm:text-sm">
              {t.levelsMapSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3DC]/10 text-[#FFF4DF] hover:bg-[#FFF3DC]/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex max-h-[58dvh] flex-col gap-4 overflow-y-auto px-0.5 py-1"
        >
          {Array.from({ length: zoneCount }, (_, zoneIdx) => {
            const startLv = zoneIdx * 5 + 1;
            const endLv = Math.min(startLv + 4, totalShown);
            const theme = getWorldTheme(startLv);
            const zoneUnlocked = startLv <= highestLevel;

            return (
              <div key={startLv} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] font-semibold">
                  <span className={zoneUnlocked ? 'text-[#FFE6BA]' : 'text-[#D8C2A2]/50'}>
                    {t.worldThemes[theme.id]}
                  </span>
                  <span className="tabular-nums text-[#D8C2A2]/60 shrink-0">
                    {startLv}–{endLv}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {Array.from({ length: endLv - startLv + 1 }, (_, offset) => {
                    const lv = startLv + offset;
                    const unlocked = lv <= highestLevel;
                    const completed = completedSet.has(lv);
                    const isCurrent = lv === currentLevel;
                    const isLatest = lv === highestLevel;
                    const isChestMilestone = lv % 5 === 0;
                    const earned = completed ? levelStars[`L_${lv}`] ?? 1 : 0;

                    return (
                      <button
                        key={lv}
                        ref={isLatest ? currentRef : undefined}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectLevel(lv)}
                        className={`relative flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border p-1 transition-all active:scale-95 ${
                          isCurrent
                            ? 'bg-gradient-to-b from-[#F4BC5C] to-[#D47D27] text-[#241106] border-[#FFF1C2] shadow-[0_6px_18px_rgba(232,155,72,0.45)]'
                            : unlocked
                              ? completed
                                ? 'bg-[#3A2315]/94 text-[#FFF4DE] border-[#FFE099]/35 hover:bg-[#4B2E1C]'
                                : 'bg-[#331F13]/92 text-[#FFE5A8] border-[#FFD166]/45 hover:bg-[#432919]'
                              : 'bg-[#1D120C]/75 text-[#D8C2A2]/35 border-[#FFE5BA]/10 cursor-not-allowed'
                        }`}
                      >
                        {isChestMilestone && !completed && (
                          <Gift
                            className={`absolute top-1 end-1 h-3 w-3 ${
                              unlocked ? 'text-[#FFD166]' : 'text-[#FFD166]/35'
                            }`}
                          />
                        )}
                        {lv >= 10 && unlocked && !completed && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0.5 start-1.5 text-[10px] font-extrabold text-[#D8B4FE]"
                          >
                            ?
                          </span>
                        )}
                        <span className="text-sm font-extrabold tabular-nums leading-none sm:text-base">
                          {lv}
                        </span>
                        {unlocked ? (
                          completed ? (
                            <span
                              className="flex items-center gap-0.5"
                              aria-label={`${earned} stars`}
                            >
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`h-2.5 w-2.5 ${
                                    s <= earned
                                      ? isCurrent
                                        ? 'fill-[#241106] text-[#241106]'
                                        : 'fill-[#FFD166] text-[#FFD166]'
                                      : isCurrent
                                        ? 'text-[#241106]/30'
                                        : 'text-[#FFF4DF]/20'
                                  }`}
                                />
                              ))}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold opacity-80">•</span>
                          )
                        ) : (
                          <Lock className="h-3 w-3 opacity-55" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={loadMoreBatch}
            className="mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#FFF3DC]/8 py-2.5 text-xs font-semibold text-[#FFE099] border border-[#FFE099]/22 transition-colors hover:bg-[#FFF3DC]/14 active:scale-[0.99] tabular-nums"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {t.loadMoreLevels} ({totalShown + 1}–{totalShown + LEVELS_BATCH_SIZE})
            </span>
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-[#FFE5BA]/14 pt-3">
          <button
            type="button"
            onClick={jumpLatest}
            className="flex items-center gap-1.5 rounded-xl bg-[#FFF3DC]/12 px-3 py-2 text-xs font-semibold text-[#FFE29A] hover:bg-[#FFF3DC]/20"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            <span>{t.jumpToLatest}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#E89B48] px-4 py-2 text-xs font-semibold text-[#231208] hover:bg-[#F5AE60] sm:text-sm"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

interface RecipesModalProps {
  dir: 'ltr' | 'rtl';
  lang: LangCode;
  t: TranslationPack;
  unlockedRecipeIds: RecipeId[];
  onClose: () => void;
}

/** Illustrated Cafe Recipe Book album showcasing all 54 collectible global drink cards */
export function RecipesBookModal({
  dir,
  lang,
  t,
  unlockedRecipeIds,
  onClose,
}: RecipesModalProps) {
  const [filter, setFilter] = useState<'all' | RecipeCategory>('all');
  const unlockedSet = new Set(unlockedRecipeIds);

  const visibleRecipes =
    filter === 'all'
      ? RECIPE_CATALOG
      : RECIPE_CATALOG.filter((r) => r.category === filter);

  const filterTabs: { id: 'all' | RecipeCategory; label: string }[] = [
    { id: 'all', label: t.allFilter },
    { id: 'tea', label: t.catTea },
    { id: 'coffee', label: t.catCoffee },
    { id: 'milk', label: t.catMilk },
    { id: 'iced', label: t.catIced },
    { id: 'special', label: t.catSpecial },
  ];

  const rarityLabel = (rarity: 'classic' | 'signature' | 'royal') => {
    if (rarity === 'royal') return t.recipeRarityRoyal;
    if (rarity === 'signature') return t.recipeRaritySignature;
    return t.recipeRarityClassic;
  };

  const rarityStyle = (rarity: 'classic' | 'signature' | 'royal', unlocked: boolean) => {
    if (!unlocked) return 'bg-[#2E1C13]/65 text-[#D8C2A2]/50 border-[#FFE5BA]/12';
    if (rarity === 'royal') return 'bg-[#563315]/90 text-[#FFE28A] border-[#FFD166]/60';
    if (rarity === 'signature') return 'bg-[#3A2844]/90 text-[#E6CEFF] border-[#C084FC]/45';
    return 'bg-[#392417]/90 text-[#FFE7BD] border-[#FFE099]/32';
  };

  return (
    <div
      dir={dir}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#140B06]/68 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.recipesTitle}
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col gap-3 overflow-hidden rounded-2xl bg-[#24150D]/96 p-5 text-[#FFF5E2] border border-[#FFE099]/35 shadow-[0_24px_64px_rgba(0,0,0,0.68)] animate-gentle-rise sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#FFD166]" />
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#FFE3A6]">
                {t.recipesTitle}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#F5E6CA]/80 sm:text-sm">
              {t.recipesSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3DC]/10 text-[#FFF4DF] hover:bg-[#FFF3DC]/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Tabs + Progress Count */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FFE5BA]/14 pb-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                    active
                      ? 'bg-[#E89B48] text-[#231208] border-[#FFE0A0]'
                      : 'bg-[#341F13]/85 text-[#F5E6CA]/85 border-[#FFE5BA]/14 hover:bg-[#44291A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-bold tabular-nums text-[#FFD670] whitespace-nowrap shrink-0">
            {unlockedRecipeIds.length} / {RECIPE_CATALOG.length}
          </span>
        </div>

        <div className="grid max-h-[56dvh] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
          {visibleRecipes.map((recipe) => {
            const unlocked = unlockedSet.has(recipe.id);
            const copy = getRecipeCopy(recipe.id, lang);
            return (
              <div
                key={recipe.id}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition-colors ${
                  unlocked
                    ? 'bg-gradient-to-b from-[#3A2315]/95 to-[#28170D]/95 border-[#FFE099]/35 shadow-lg'
                    : 'bg-[#21140D]/80 border-[#FFE5BA]/12'
                }`}
              >
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${rarityStyle(
                    recipe.rarity,
                    unlocked,
                  )}`}
                >
                  {unlocked ? rarityLabel(recipe.rarity) : `${t.recipeUnlockAt} ${recipe.unlockLevel}`}
                </span>
                <RecipeArt
                  recipe={recipe}
                  unlocked={unlocked}
                  className="h-20 w-16 shrink-0 sm:h-22 sm:w-18"
                />
                <div className="w-full">
                  <h3
                    className={`text-xs font-bold leading-tight sm:text-sm ${
                      unlocked ? 'text-[#FFF4DC]' : 'text-[#D8C2A2]/45'
                    }`}
                  >
                    {unlocked ? copy.name : '???'}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#F5E6CA]/70 sm:text-[11px]">
                    {unlocked ? copy.note : `${t.recipeUnlockAt} ${recipe.unlockLevel}`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-[#FFE5BA]/14 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#E89B48] px-5 py-2 text-xs font-semibold text-[#231208] hover:bg-[#F5AE60] sm:text-sm"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ChestModalProps {
  dir: 'ltr' | 'rtl';
  t: TranslationPack;
  milestoneLevel: number;
  bonusStars: number;
  opened: boolean;
  onOpen: () => void;
  onClaim: () => void;
}

/** Celebratory Mystery Gift Chest popup awarded after every 5th level won */
export function MysteryChestModal({
  dir,
  t,
  milestoneLevel,
  bonusStars,
  opened,
  onOpen,
  onClaim,
}: ChestModalProps) {
  return (
    <div
      dir={dir}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#140B06]/74 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t.chestTitle}
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-[radial-gradient(circle_at_top,#4B2C16_0%,#24150D_78%)] px-6 py-7 text-center text-[#FFF5E2] border-2 border-[#FFD166]/65 shadow-[0_26px_70px_rgba(0,0,0,0.75)] animate-title-pop">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFE28A]">
          <Sparkles className="h-4 w-4" />
          <span>
            {t.levelLabel} {milestoneLevel}
          </span>
          <Sparkles className="h-4 w-4" />
        </div>

        <h2 className="font-display text-2xl font-bold tracking-tight text-[#FFF3D1]">
          {t.chestTitle}
        </h2>
        <p className="text-xs text-[#F5E6CA]/85 sm:text-sm">{t.chestSubtitle}</p>

        {/* Interactive wooden & gold cafe treasure chest */}
        <button
          type="button"
          onClick={opened ? onClaim : onOpen}
          className={`relative my-2 flex h-36 w-40 items-center justify-center rounded-2xl transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFD88A] ${
            opened ? '' : 'animate-gift-wiggle cursor-pointer'
          }`}
          aria-label={opened ? t.chestClaimBtn : t.chestTapToOpen}
        >
          {opened && (
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[#FFD166]/35 blur-2xl"
            />
          )}
          <svg viewBox="0 0 128 112" className="relative h-full w-full drop-shadow-[0_14px_26px_rgba(0,0,0,0.6)]">
            {/* Radiant beam when opened */}
            {opened && (
              <polygon
                points="24,52 104,52 122,4 6,4"
                fill="rgba(255,224,120,0.34)"
              />
            )}
            {/* Chest Lid */}
            <g
              style={{
                transformOrigin: '64px 52px',
                transform: opened ? 'translateY(-14px) rotate(-14deg)' : 'translateY(0) rotate(0)',
                transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <path
                d="M18 52 Q18 22 64 22 Q110 22 110 52 Z"
                fill="#8C4A22"
                stroke="#F5C05D"
                strokeWidth="4"
              />
              <rect x="34" y="24" width="8" height="28" fill="#F5C05D" />
              <rect x="86" y="24" width="8" height="28" fill="#F5C05D" />
            </g>
            {/* Glowing treasure stars peeking out when opened */}
            {opened && (
              <g className="animate-gentle-float">
                <circle cx="48" cy="48" r="10" fill="#FFD166" />
                <circle cx="64" cy="40" r="12" fill="#FFF3A8" />
                <circle cx="80" cy="48" r="10" fill="#FFD166" />
              </g>
            )}
            {/* Chest Body */}
            <rect
              x="18"
              y="52"
              width="92"
              height="48"
              rx="10"
              fill="#6E3617"
              stroke="#F5C05D"
              strokeWidth="4"
            />
            <rect x="34" y="52" width="8" height="48" fill="#F5C05D" />
            <rect x="86" y="52" width="8" height="48" fill="#F5C05D" />
            {/* Gold Lock Clasp */}
            <rect x="54" y="47" width="20" height="22" rx="5" fill="#FFD166" stroke="#7A4414" strokeWidth="2.5" />
            <circle cx="64" cy="57" r="3" fill="#5B2F0C" />
          </svg>
        </button>

        {opened ? (
          <div className="flex w-full flex-col items-center gap-4 animate-gentle-rise">
            <div className="flex items-center gap-2 rounded-2xl bg-[#FFD166]/18 px-5 py-2.5 border border-[#FFD166]/55">
              <Star className="h-6 w-6 fill-[#FFD166] text-[#FFD166]" />
              <span className="text-2xl font-extrabold tabular-nums text-[#FFE89C]">
                +{bonusStars}
              </span>
              <span className="text-xs font-semibold text-[#FFF4DC]">
                {t.chestRewardLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={onClaim}
              className="w-full rounded-2xl bg-gradient-to-b from-[#F9C66B] to-[#D47A26] py-3.5 text-base font-extrabold text-[#241106] border border-[#FFF0C2]/70 shadow-xl transition-transform active:scale-95"
            >
              {t.chestClaimBtn}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpen}
            className="animate-play-glow w-full rounded-2xl bg-gradient-to-b from-[#F9C66B] to-[#D47A26] py-3.5 text-base font-extrabold text-[#241106] border border-[#FFF0C2]/70 transition-transform active:scale-95"
          >
            {t.chestTapToOpen}
          </button>
        )}
      </div>
    </div>
  );
}
