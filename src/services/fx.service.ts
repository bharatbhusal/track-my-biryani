import type { ConversionContext } from "@/lib/currency";
import { SUPPORTED_CURRENCIES, type CurrencyCode } from "@/constants/currencies";
import preferenceService from "@/services/preference.service";

const RATES_URL = "https://open.er-api.com/v6/latest/USD";
const CACHE_TTL_MS = 60 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;
const FETCH_TIMEOUT_MS = 3000;
const IDENTITY_RATES: Record<string, number> = { USD: 1 };

type FxResponse = {
  result?: string;
  rates?: Record<string, number>;
};

let cache: { rates: Record<string, number>; fetchedAt: number } | null = null;
let failedAt: number | null = null;
let pending: Promise<Record<string, number>> | null = null;

async function fetchRates(): Promise<Record<string, number>> {
  const response = await fetch(RATES_URL, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  } as RequestInit);
  const payload = (await response.json()) as FxResponse;

  if (payload.result !== "success" || !payload.rates) {
    throw new Error("Unexpected FX response");
  }

  return payload.rates;
}

async function getRates(): Promise<Record<string, number>> {
  const now = Date.now();

  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) return cache.rates;
  if (failedAt !== null && now - failedAt < FAILURE_TTL_MS) {
    return cache?.rates ?? IDENTITY_RATES;
  }
  // Deduplicate concurrent refreshes: one outbound call per failure window.
  if (pending) return pending;

  pending = fetchRates()
    .then((rates) => {
      cache = { rates, fetchedAt: Date.now() };
      failedAt = null;
      return rates;
    })
    .catch(() => {
      // Keep serving the last known rates rather than failing a read path.
      failedAt = Date.now();
      console.warn("FX rates unavailable; using last known rates");
      return cache?.rates ?? IDENTITY_RATES;
    })
    .finally(() => {
      pending = null;
    });

  return pending;
}

async function getSupportedRates(): Promise<Partial<Record<CurrencyCode, number>>> {
  const rates = await getRates();
  const supported: Partial<Record<CurrencyCode, number>> = {};
  for (const code of SUPPORTED_CURRENCIES) {
    const rate = rates[code];
    if (rate !== undefined) supported[code] = rate;
  }
  return supported;
}

async function getConversionContext(userId: string): Promise<ConversionContext> {
  const [preferred, rates] = await Promise.all([preferenceService.getCurrency(userId), getRates()]);
  return { preferred, rates };
}

const fxService = {
  getRates,
  getSupportedRates,
  getConversionContext,
};

export default fxService;
export { getRates, getSupportedRates, getConversionContext };
