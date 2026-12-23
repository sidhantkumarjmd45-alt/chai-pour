import { useId } from 'react';

interface ChaiPourLogoProps {
  /** Compact size for loading screen or larger heroic size for title screen */
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * Glossy 3D studio-grade golden-brown shield emblem for Chai & Pour,
 * featuring an animated steaming layered tea glass with shimmering liquid waves
 * and a diagonal metallic sheen sweep.
 */
export function ChaiPourLogo({ size = 'lg', className = '' }: ChaiPourLogoProps) {
  const uid = useId().replace(/:/g, '');
  const dim =
    size === 'md'
      ? 'h-28 w-28 sm:h-32 sm:w-32'
      : 'h-32 w-32 sm:h-40 sm:w-40';

  const shieldPath =
    'M70 10 L118 24 C123 25.5 126 30 125.5 35.5 L120.5 84 C118.2 106 101.5 123 70 135 C38.5 123 21.8 106 19.5 84 L14.5 35.5 C14 30 17 25.5 22 24 Z';
  const innerShieldPath =
    'M70 19 L110 30.8 C113.8 32 116 35.5 115.6 39.5 L111.2 81.5 C109.2 99.6 95.8 113.6 70 124.2 C44.2 113.6 30.8 99.6 28.8 81.5 L24.4 39.5 C24 35.5 26.2 32 30 30.8 Z';
  const glassClipPath = 'M43 52 L97 52 L90.2 96 Q89.2 102.5 82.8 102.5 L57.2 102.5 Q50.8 102.5 49.8 96 Z';

  return (
    <div
      className={`relative flex items-center justify-center animate-gentle-float select-none ${dim} ${className}`}
      aria-hidden="true"
    >
      {/* Warm soft halo radiating behind the 3D golden shield */}
      <div
        className="pointer-events-none absolute inset-1 rounded-full bg-[radial-gradient(circle,rgba(255,214,102,0.42)_0%,rgba(232,148,54,0.18)_48%,transparent_72%)] blur-lg"
      />

      <svg
        viewBox="0 0 140 146"
        className="relative h-full w-full drop-shadow-[0_14px_26px_rgba(0,0,0,0.68)]"
      >
        <defs>
          {/* Outer gleaming 3D gold bezel gradient */}
          <linearGradient id={`${uid}-goldRim`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF5BE" />
            <stop offset="22%" stopColor="#F8C95B" />
            <stop offset="48%" stopColor="#D18426" />
            <stop offset="72%" stopColor="#FFE18A" />
            <stop offset="100%" stopColor="#8A4B11" />
          </linearGradient>

          {/* Deep roasted bronze side bevel */}
          <linearGradient id={`${uid}-bronzeBase`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#9A5C1F" />
            <stop offset="55%" stopColor="#5C300E" />
            <stop offset="100%" stopColor="#2F1606" />
          </linearGradient>

          {/* Rich warm espresso inner shield face */}
          <radialGradient id={`${uid}-shieldBg`} cx="50%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#7C411D" />
            <stop offset="48%" stopColor="#43200F" />
            <stop offset="100%" stopColor="#200E06" />
          </radialGradient>

          {/* Liquid layer gradients inside glass */}
          <linearGradient id={`${uid}-espresso`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6D381C" />
            <stop offset="100%" stopColor="#35190C" />
          </linearGradient>
          <linearGradient id={`${uid}-chai`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F09A43" />
            <stop offset="100%" stopColor="#B85A1E" />
          </linearGradient>
          <linearGradient id={`${uid}-milk`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF5" />
            <stop offset="100%" stopColor="#F3DCB8" />
          </linearGradient>

          {/* Glossy crystal glass rim sheen */}
          <linearGradient id={`${uid}-glassEdge`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#FFF0CA" />
            <stop offset="100%" stopColor="#E6C690" />
          </linearGradient>

          {/* Diagonal traveling shine highlight across entire emblem */}
          <linearGradient id={`${uid}-shineSweep`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="35%" stopColor="#FFF8D8" stopOpacity="0.14" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.58" />
            <stop offset="65%" stopColor="#FFF4C2" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <clipPath id={`${uid}-shieldClip`}>
            <path d={shieldPath} />
          </clipPath>
          <clipPath id={`${uid}-innerClip`}>
            <path d={innerShieldPath} />
          </clipPath>
          <clipPath id={`${uid}-glassClip`}>
            <path d={glassClipPath} />
          </clipPath>
        </defs>

        {/* Extruded 3D bottom lip of shield */}
        <path
          d={shieldPath}
          transform="translate(0, 6)"
          fill={`url(#${uid}-bronzeBase)`}
        />

        {/* Primary beveled gleaming golden shield frame */}
        <path
          d={shieldPath}
          fill={`url(#${uid}-goldRim)`}
          stroke="#FFF5CC"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Inner recessed dark espresso plate */}
        <path
          d={innerShieldPath}
          fill={`url(#${uid}-shieldBg)`}
          stroke="#3A1A09"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Subtle glossy dome reflection across top half of inner shield */}
        <g clipPath={`url(#${uid}-innerClip)`}>
          <ellipse
            cx="70"
            cy="30"
            rx="58"
            ry="32"
            fill="#FFE6B0"
            opacity="0.16"
          />
          <circle
            cx="70"
            cy="72"
            r="34"
            fill="#FFB94F"
            opacity="0.16"
          />
        </g>

        {/* Golden filigree accent arc inside top crest */}
        <path
          d="M39 34 Q70 22 101 34"
          fill="none"
          stroke="#FFD980"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Cozy crown star at shield apex */}
        <g transform="translate(70, 14)">
          <path
            d="M0 -6.5 L1.8 -2 L6.5 -1.8 L2.9 1.3 L4 6 L0 3.5 L-4 6 L-2.9 1.3 L-6.5 -1.8 L-1.8 -2 Z"
            fill="#FFF7C8"
            stroke="#9B5B13"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </g>

        {/* Animated curling steam ribbons rising from the glass */}
        <path
          d="M55 46 C51 37, 60 33, 55 25"
          fill="none"
          stroke="#FFF6DD"
          strokeWidth="3.4"
          strokeLinecap="round"
          className="animate-steam-rise"
        />
        <path
          d="M70 43 C66 34, 75 29, 70 21"
          fill="none"
          stroke="#FFE39E"
          strokeWidth="3.8"
          strokeLinecap="round"
          className="animate-steam-rise"
          style={{ animationDelay: '0.5s' }}
        />
        <path
          d="M85 46 C82 38, 89 34, 85 26"
          fill="none"
          stroke="#FFF6DD"
          strokeWidth="3.2"
          strokeLinecap="round"
          className="animate-steam-rise"
          style={{ animationDelay: '1.05s' }}
        />

        {/* Cork coaster base inside shield */}
        <ellipse cx="70" cy="106.5" rx="28" ry="5.5" fill="#1D0C04" opacity="0.55" />
        <ellipse cx="70" cy="104.2" rx="26.5" ry="5" fill="#8A5830" />
        <ellipse cx="70" cy="103" rx="26" ry="4.6" fill="#C48F59" />

        {/* Layered shimmering tea & coffee waves inside glass */}
        <g clipPath={`url(#${uid}-glassClip)`}>
          {/* Dark roasted coffee base layer */}
          <rect x="40" y="82" width="60" height="24" fill={`url(#${uid}-espresso)`} />

          {/* Moving masala chai wave layer */}
          <g className="animate-wave-slide">
            <path
              d="M0 68 Q12 63 24 68 T48 68 T72 68 T96 68 T120 68 T144 68 L144 88 L0 88 Z"
              fill={`url(#${uid}-chai)`}
            />
          </g>

          {/* Moving creamy steamed milk foam wave layer */}
          <g className="animate-wave-slide-slow">
            <path
              d="M0 59 Q11 55 22 59 T44 59 T66 59 T88 59 T110 59 T132 59 L132 72 L0 72 Z"
              fill={`url(#${uid}-milk)`}
            />
          </g>

          {/* Gentle liquid surface shimmer ribbon */}
          <ellipse cx="70" cy="59.5" rx="25" ry="3.2" fill="#FFFFFF" opacity="0.72" />

          {/* Subtle cylindrical inner shading inside glass */}
          <rect x="42" y="50" width="9" height="54" fill="#FFFFFF" opacity="0.22" />
          <rect x="89" y="50" width="9" height="54" fill="#1F0D04" opacity="0.22" />
        </g>

        {/* Glass outer body & glossy rim */}
        <path
          d={glassClipPath}
          fill="none"
          stroke={`url(#${uid}-glassEdge)`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <ellipse
          cx="70"
          cy="52"
          rx="27"
          ry="5.2"
          fill="rgba(255, 248, 224, 0.18)"
          stroke={`url(#${uid}-glassEdge)`}
          strokeWidth="2.8"
        />

        {/* Crisp specular glass highlight streaks */}
        <path
          d="M50 58 L53.5 92"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.6"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M58 59 L60 76"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.48"
        />

        {/* Twinkling corner star glints on emblem */}
        <path
          d="M36 42 L37.8 46.2 L42 48 L37.8 49.8 L36 54 L34.2 49.8 L30 48 L34.2 46.2 Z"
          fill="#FFF7C8"
          className="animate-logo-sparkle"
        />
        <path
          d="M105 70 L106.4 73.2 L109.6 74.6 L106.4 76 L105 79.2 L103.6 76 L100.4 74.6 L103.6 73.2 Z"
          fill="#FFE89C"
          className="animate-logo-sparkle"
          style={{ animationDelay: '1.3s' }}
        />

        {/* Floating diagonal glossy sheen sweeping across the whole shield */}
        <g clipPath={`url(#${uid}-shieldClip)`}>
          <g className="animate-shield-shine">
            <rect
              x="-32"
              y="-10"
              width="34"
              height="170"
              transform="rotate(24 70 70)"
              fill={`url(#${uid}-shineSweep)`}
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
