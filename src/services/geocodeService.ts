import {
  GEOCODE_MIN_INTERVAL_MS,
  NOMINATIM_URL,
} from '../config/env';
import type { LatLng } from '../types';

interface NominatimResult {
  lat: string;
  lon: string;
  display_name?: string;
}

const cache = new Map<string, LatLng | null>();
const failureCache = new Map<string, number>();
const FAILURE_TTL_MS = 10 * 60 * 1000;
let lastRequestAt = 0;

const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

const withCountry = (query: string): string =>
  /pakistan/i.test(query) ? query : `${query}, Pakistan`;

const buildVariants = (address: string): string[] => {
  const clean = address.replace(/\s+/g, ' ').trim();
  const parts = clean
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);

  const variants = [withCountry(clean)];

  if (parts.length > 2) {
    variants.push(withCountry(parts.slice(-3).join(', ')));
    variants.push(withCountry(parts.slice(-2).join(', ')));
  }

  const withoutPrefix = clean.replace(
    /^(house|flat|plot|shop|office|apartment|apt|unit|no\.?|#)\s*[\w/-]+\s*,?\s*/i,
    '',
  );
  if (withoutPrefix && withoutPrefix !== clean) {
    variants.unshift(withCountry(withoutPrefix));
  }

  return Array.from(new Set(variants.filter(Boolean)));
};

const lookupOnce = async (query: string): Promise<LatLng | null> => {
  const wait = Math.max(
    0,
    GEOCODE_MIN_INTERVAL_MS - (Date.now() - lastRequestAt),
  );
  if (wait > 0) {
    await sleep(wait);
  }
  lastRequestAt = Date.now();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const url =
      `${NOMINATIM_URL}?format=jsonv2&limit=1&addressdetails=0` +
      `&accept-language=en&countrycodes=pk&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ChoorlukRider/1.0 (https://choorluk.com)',
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      return null;
    }
    const results = (await response.json()) as NominatimResult[];
    const first = results[0];
    if (!first) {
      return null;
    }
    const latitude = Number(first.lat);
    const longitude = Number(first.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return null;
    }
    return { latitude, longitude };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

/**
 * The hub sends the customer's address as free text. Try the full address, a
 * version without the house/flat prefix, then progressively broader locality
 * queries. The UI always keeps an address search in Google Maps as the
 * reliable path when no pin can be resolved.
 */
export const geocodeService = {
  async lookupAddress(address: string): Promise<LatLng | null> {
    const query = address.trim();
    if (!query) {
      return null;
    }

    const key = query.toLowerCase();
    if (cache.has(key)) {
      return cache.get(key) ?? null;
    }
    const failedAt = failureCache.get(key);
    if (failedAt && Date.now() - failedAt < FAILURE_TTL_MS) {
      return null;
    }

    for (const variant of buildVariants(query)) {
      const coords = await lookupOnce(variant);
      if (coords) {
        cache.set(key, coords);
        failureCache.delete(key);
        return coords;
      }
    }

    failureCache.set(key, Date.now());
    return null;
  },
};
