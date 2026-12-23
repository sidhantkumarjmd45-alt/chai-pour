// Safe CrazyGames SDK v3 wrapper that works seamlessly on CrazyGames, local dev, and offline.

interface AdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: unknown, errorData?: unknown) => void;
}

interface CrazyGamesSDK {
  environment?: 'crazygames' | 'local' | 'disabled';
  init: () => Promise<void>;
  ad?: {
    requestAd: (type: 'midgame' | 'rewarded', callbacks: AdCallbacks) => void;
  };
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    loadingStart?: () => void;
    loadingStop?: () => void;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDK;
    };
  }
}

let initialized = false;
let initPromise: Promise<boolean> | null = null;
let sdkReady = false;
let sdkEnv: 'crazygames' | 'local' | 'disabled' | 'offline' = 'offline';
let gameplayActive = false;

function getSdk(): CrazyGamesSDK | null {
  try {
    return window.CrazyGames?.SDK ?? null;
  } catch {
    return null;
  }
}

export function initCrazyGames(): Promise<boolean> {
  if (initialized) return Promise.resolve(sdkReady);
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      // Wait briefly if async script is still finishing on CrazyGames
      let sdk = getSdk();
      if (!sdk) {
        await new Promise<void>((resolve) => {
          let elapsed = 0;
          const step = 120;
          const timer = window.setInterval(() => {
            elapsed += step;
            if (getSdk() || elapsed >= 1800) {
              window.clearInterval(timer);
              resolve();
            }
          }, step);
        });
        sdk = getSdk();
      }

      if (!sdk || typeof sdk.init !== 'function') {
        sdkEnv = 'offline';
        sdkReady = false;
        initialized = true;
        return false;
      }

      await Promise.race([
        sdk.init(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 3000)),
      ]);

      sdkEnv = sdk.environment ?? 'local';
      sdkReady = sdkEnv === 'crazygames' || sdkEnv === 'local';
      initialized = true;
      return sdkReady;
    } catch {
      sdkEnv = 'offline';
      sdkReady = false;
      initialized = true;
      return false;
    }
  })();

  return initPromise;
}

export function cgLoadingStart(): void {
  try {
    if (!sdkReady) return;
    getSdk()?.game?.loadingStart?.();
  } catch {
    // Ignore SDK errors safely
  }
}

export function cgLoadingStop(): void {
  try {
    if (!sdkReady) return;
    getSdk()?.game?.loadingStop?.();
  } catch {
    // Ignore SDK errors safely
  }
}

export function cgGameplayStart(): void {
  try {
    if (!sdkReady || gameplayActive) return;
    gameplayActive = true;
    getSdk()?.game?.gameplayStart?.();
  } catch {
    // Ignore SDK errors safely
  }
}

export function cgGameplayStop(): void {
  try {
    if (!sdkReady || !gameplayActive) return;
    gameplayActive = false;
    getSdk()?.game?.gameplayStop?.();
  } catch {
    // Ignore SDK errors safely
  }
}

export function cgHappyTime(): void {
  try {
    if (!sdkReady) return;
    getSdk()?.game?.happytime?.();
  } catch {
    // Ignore SDK errors safely
  }
}

/**
 * Safely shows a CrazyGames midgame ad when available; resolves immediately offline/on error.
 * Automatically calls onPause when the ad starts and onResume once it finishes or errors.
 */
export function requestMidgameAd(
  onPause?: () => void,
  onResume?: () => void,
): Promise<void> {
  return new Promise((resolve) => {
    const sdk = getSdk();
    if (!sdkReady || (sdkEnv !== 'crazygames' && sdkEnv !== 'local') || !sdk?.ad?.requestAd) {
      resolve();
      return;
    }

    let settled = false;
    let paused = false;
    const invokePause = () => {
      if (paused) return;
      paused = true;
      try {
        onPause?.();
      } catch {
        // Ignore pause errors
      }
    };
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      try {
        if (paused) onResume?.();
      } catch {
        // Ignore resume errors
      }
      resolve();
    };

    const safetyTimer = window.setTimeout(finish, 12000);

    try {
      sdk.ad.requestAd('midgame', {
        adStarted: invokePause,
        adFinished: finish,
        adError: finish,
      });
    } catch {
      finish();
    }
  });
}

/**
 * Safely shows a rewarded ad to grant +1 extra empty cup.
 * Works directly (returns true) when testing offline or outside CrazyGames.
 * Automatically calls onPause when the ad starts and onResume once it finishes or errors.
 */
export function requestRewardedAd(
  onPause?: () => void,
  onResume?: () => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    const sdk = getSdk();
    // Offline or SDK disabled: grant reward directly without blocking!
    if (!sdkReady || (sdkEnv !== 'crazygames' && sdkEnv !== 'local') || !sdk?.ad?.requestAd) {
      resolve(true);
      return;
    }

    let settled = false;
    let paused = false;
    const invokePause = () => {
      if (paused) return;
      paused = true;
      try {
        onPause?.();
      } catch {
        // Ignore pause errors
      }
    };
    const finish = (rewarded: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      try {
        if (paused) onResume?.();
      } catch {
        // Ignore resume errors
      }
      resolve(rewarded);
    };

    const safetyTimer = window.setTimeout(() => finish(sdkEnv === 'local'), 20000);

    try {
      sdk.ad.requestAd('rewarded', {
        adStarted: invokePause,
        adFinished: () => finish(true),
        adError: () => finish(sdkEnv === 'local'),
      });
    } catch {
      finish(true);
    }
  });
}
