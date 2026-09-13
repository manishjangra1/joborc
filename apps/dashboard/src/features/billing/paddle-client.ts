/**
 * Paddle.js (Billing v2) overlay helpers for dashboard checkout.
 *
 * Env (exposed via next.config / .env):
 * - NEXT_PUBLIC_PADDLE_CLIENT_TOKEN (or PADDLE_CLIENT_TOKEN)
 * - NEXT_PUBLIC_PADDLE_ENV or PADDLE_ENV: "sandbox" | "production"
 */

const PADDLE_SCRIPT_SRC = 'https://cdn.paddle.com/paddle/v2/paddle.js';

type PaddleCheckoutOpenOptions = {
  transactionId?: string;
  settings?: {
    successUrl?: string;
    displayMode?: 'overlay' | 'inline';
    theme?: 'light' | 'dark';
  };
};

type PaddleGlobal = {
  Environment?: { set: (env: 'sandbox' | 'production') => void };
  Initialize: (options: {
    token: string;
    eventCallback?: (event: { name?: string; data?: unknown }) => void;
  }) => void;
  Checkout: {
    open: (options: PaddleCheckoutOpenOptions) => void;
  };
};

declare global {
  interface Window {
    Paddle?: PaddleGlobal;
  }
}

let scriptLoadPromise: Promise<void> | null = null;
let initializedToken: string | null = null;

function getClientToken(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ||
    process.env.PADDLE_CLIENT_TOKEN ||
    undefined
  );
}

function getPaddleEnv(): 'sandbox' | 'production' {
  const raw =
    process.env.NEXT_PUBLIC_PADDLE_ENV ||
    process.env.PADDLE_ENV ||
    'sandbox';
  return raw === 'production' ? 'production' : 'sandbox';
}

function loadPaddleScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Paddle.js can only load in the browser'));
  }
  if (window.Paddle) return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${PADDLE_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () =>
        reject(new Error('Failed to load Paddle.js')),
      );
      if (window.Paddle) resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = PADDLE_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Paddle.js'));
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export async function ensurePaddleInitialized(): Promise<PaddleGlobal> {
  const token = getClientToken();
  if (!token) {
    throw new Error(
      'Paddle client token is not configured (NEXT_PUBLIC_PADDLE_CLIENT_TOKEN)',
    );
  }

  await loadPaddleScript();
  const paddle = window.Paddle;
  if (!paddle) {
    throw new Error('Paddle.js loaded but window.Paddle is unavailable');
  }

  if (initializedToken !== token) {
    paddle.Environment?.set(getPaddleEnv());
    paddle.Initialize({ token });
    initializedToken = token;
  }

  return paddle;
}

/**
 * Open Paddle overlay checkout for a server-created transaction.
 * Falls back to checkoutUrl redirect when overlay cannot be used.
 */
export async function openPaddleCheckout(options: {
  transactionId: string;
  checkoutUrl?: string;
  successUrl?: string;
}): Promise<'overlay' | 'redirect'> {
  const { transactionId, checkoutUrl, successUrl } = options;

  try {
    const paddle = await ensurePaddleInitialized();
    paddle.Checkout.open({
      transactionId,
      settings: {
        displayMode: 'overlay',
        successUrl,
      },
    });
    return 'overlay';
  } catch (err) {
    if (checkoutUrl) {
      window.location.assign(checkoutUrl);
      return 'redirect';
    }
    throw err;
  }
}

export function isPaddleConfigured(): boolean {
  return Boolean(getClientToken());
}
