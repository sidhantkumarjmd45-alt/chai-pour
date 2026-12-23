import type { RecipeDef } from '../game/recipes';

interface RecipeArtProps {
  recipe: RecipeDef;
  unlocked: boolean;
  className?: string;
}

/** Crisp illustrated SVG drink glass matching the cozy Chai & Pour art direction */
export function RecipeArt({ recipe, unlocked, className = 'h-24 w-20' }: RecipeArtProps) {
  const clipId = `recipe-clip-${recipe.id}`;
  const gradId = `recipe-grad-${recipe.id}`;

  return (
    <svg
      viewBox="0 0 88 108"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M18 30 L70 30 L63 88 Q62 94 56 94 L32 94 Q26 94 25 88 Z" />
        </clipPath>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={unlocked ? recipe.topColor : '#4D3B32'} />
          <stop offset="52%" stopColor={unlocked ? recipe.midColor : '#382A23'} />
          <stop offset="100%" stopColor={unlocked ? recipe.botColor : '#241B16'} />
        </linearGradient>
      </defs>

      {/* Soft ambient halo behind unlocked cards */}
      {unlocked && (
        <ellipse
          cx="44"
          cy="62"
          rx="32"
          ry="34"
          fill={recipe.topColor}
          opacity="0.18"
        />
      )}

      {/* Cork coaster shadow & base */}
      <ellipse cx="44" cy="98" rx="28" ry="5.5" fill="rgba(16,8,4,0.45)" />
      <ellipse cx="44" cy="96" rx="25" ry="4.5" fill={unlocked ? '#A67546' : '#574338'} />

      {/* Warm steam wisps on hot drinks */}
      {unlocked && !recipe.iced && (
        <g fill="none" stroke="#FFF4D8" strokeWidth="2.4" strokeLinecap="round" opacity="0.68">
          <path d="M35 24 C32 18, 39 15, 36 9" />
          <path d="M46 22 C43 16, 50 13, 47 7" />
          <path d="M56 24 C54 19, 59 17, 57 12" />
        </g>
      )}

      {/* Layered liquid inside glass */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="16" y="38" width="56" height="58" fill={`url(#${gradId})`} />

        {/* Cream foam band */}
        <rect
          x="16"
          y="35"
          width="56"
          height="9"
          fill={unlocked ? recipe.foamColor : '#5D4B42'}
          opacity={unlocked ? 0.9 : 0.45}
        />

        {/* Subtle ice cubes on iced drinks */}
        {unlocked && recipe.iced && (
          <g fill="rgba(255,255,255,0.36)" stroke="rgba(255,255,255,0.55)" strokeWidth="1">
            <rect x="28" y="45" width="13" height="12" rx="3" transform="rotate(-12 34 51)" />
            <rect x="46" y="51" width="13" height="12" rx="3" transform="rotate(14 52 57)" />
          </g>
        )}

        {/* Boba pearls on taro */}
        {unlocked && recipe.garnish === 'boba' && (
          <g fill="#23121E" opacity="0.88">
            <circle cx="33" cy="86" r="4.3" />
            <circle cx="43" cy="88" r="4.2" />
            <circle cx="53" cy="85" r="4.3" />
            <circle cx="38" cy="79" r="3.9" />
            <circle cx="49" cy="78" r="3.8" />
          </g>
        )}

        {/* Caramel drizzle swirls */}
        {unlocked && recipe.garnish === 'drizzle' && (
          <path
            d="M22 40 Q32 49 40 42 T56 44 T66 40"
            fill="none"
            stroke="#D98526"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        )}

        {/* Cylindrical highlight & shadow */}
        <rect x="24" y="34" width="6" height="58" rx="3" fill="#FFFFFF" opacity="0.28" />
        <rect x="57" y="34" width="10" height="58" fill="#1C0C04" opacity="0.16" />
      </g>

      {/* Glass rim & outline */}
      <path
        d="M18 30 L70 30 L63 88 Q62 94 56 94 L32 94 Q26 94 25 88 Z"
        fill="none"
        stroke={unlocked ? '#FFF4DF' : 'rgba(255,235,205,0.35)'}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <ellipse
        cx="44"
        cy="30"
        rx="26"
        ry="4.8"
        fill={unlocked ? 'rgba(255,248,230,0.18)' : 'rgba(255,248,230,0.06)'}
        stroke={unlocked ? '#FFF4DF' : 'rgba(255,235,205,0.35)'}
        strokeWidth="2"
      />

      {/* Signature Garnishes */}
      {unlocked && recipe.garnish === 'cinnamon' && (
        <rect
          x="52"
          y="10"
          width="6.5"
          height="32"
          rx="3"
          fill="#8A441F"
          stroke="#4E220B"
          strokeWidth="1.2"
          transform="rotate(24 55 26)"
        />
      )}
      {unlocked && recipe.garnish === 'mint' && (
        <g transform="translate(42,26)">
          <path d="M0 2 C-10 -6, -8 -16, 0 -20 C8 -16, 10 -6, 0 2 Z" fill="#6BB04C" transform="rotate(-24)" />
          <path d="M0 2 C-9 -5, -7 -14, 0 -17 C7 -14, 9 -5, 0 2 Z" fill="#82C762" transform="rotate(26)" />
        </g>
      )}
      {unlocked && recipe.garnish === 'citrus' && (
        <g transform="translate(64,28)">
          <circle r="11" fill="#FF9F1C" />
          <circle r="8.5" fill="#FFF2B8" />
          <circle r="6.8" fill="#FFB703" opacity="0.85" />
        </g>
      )}
      {unlocked && recipe.garnish === 'berry' && (
        <g>
          <circle cx="54" cy="26" r="6" fill="#A4133C" />
          <circle cx="52" cy="24" r="1.7" fill="#FFCCD5" />
          <circle cx="63" cy="29" r="5" fill="#C9184A" />
          <circle cx="61.5" cy="27.5" r="1.4" fill="#FFCCD5" />
        </g>
      )}
      {unlocked && recipe.garnish === 'rose' && (
        <g transform="translate(44,29)">
          <ellipse cx="-8" cy="1" rx="6" ry="3.5" fill="#E54D7D" transform="rotate(-20 -8 1)" />
          <ellipse cx="6" cy="0" rx="6" ry="3.5" fill="#F285A8" transform="rotate(18 6 0)" />
          <circle cx="0" cy="-2" r="4" fill="#B5174F" />
        </g>
      )}
      {unlocked && recipe.garnish === 'saffron' && (
        <g stroke="#C92A2A" strokeWidth="1.8" strokeLinecap="round">
          <path d="M36 33 Q40 28 43 32" />
          <path d="M44 33 Q48 27 52 32" />
        </g>
      )}
      {unlocked && recipe.garnish === 'beans' && (
        <g fill="#3E2112" stroke="#9B6E4A" strokeWidth="0.9">
          <ellipse cx="38" cy="31" rx="4.5" ry="3" transform="rotate(-20 38 31)" />
          <ellipse cx="49" cy="32" rx="4.5" ry="3" transform="rotate(18 49 32)" />
        </g>
      )}
      {unlocked && recipe.garnish === 'star_anise' && (
        <g transform="translate(44,30)" fill="#7A3818">
          <circle r="3.5" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-6"
              rx="2.3"
              ry="4.5"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      )}
      {unlocked && recipe.garnish === 'gold_leaf' && (
        <g fill="#FFD166">
          <polygon points="38,28 43,24 46,29 41,33" />
          <polygon points="48,31 53,27 55,32 50,35" opacity="0.85" />
          <circle cx="33" cy="24" r="2" fill="#FFF3B0" />
        </g>
      )}

      {/* Lock emblem when uncollected */}
      {!unlocked && (
        <g transform="translate(44,62)">
          <circle r="13" fill="rgba(26,15,9,0.72)" stroke="rgba(255,224,148,0.3)" strokeWidth="1.4" />
          <path
            d="M-4.5 -1 V-4 A4.5 4.5 0 0 1 4.5 -4 V-1"
            fill="none"
            stroke="#E8CFA2"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect x="-6.5" y="-1.5" width="13" height="9" rx="2.2" fill="#E8CFA2" />
        </g>
      )}
    </svg>
  );
}
