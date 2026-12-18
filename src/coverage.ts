import { type Era, tileTemplate } from './eras';
import type { Point } from './gpx';

export type Coverage = 'full' | 'partial' | 'none';

const SAMPLE_COUNT = 7;
/** Deux niveaux : un aperçu large et un niveau de détail, bornés par l'époque. */
const SAMPLE_ZOOMS = [14, 17];
const PROBE_TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 500;
const MIN_VARIANCE = 2;

/** Résultats déjà obtenus pour une tuile : évite de re-sonder la même URL. */
const tileCache = new Map<string, boolean>();

export function tileAt(p: Point, z: number): { x: number; y: number } {
  const n = 2 ** z;
  const lat = (p.lat * Math.PI) / 180;
  return {
    x: Math.floor(((p.lon + 180) / 360) * n),
    y: Math.floor(((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * n),
  };
}

/** Une tuile transparente ou presque unie ne contient pas de carte. */
export function hasContent(rgba: Uint8ClampedArray): boolean {
  let count = 0;
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    const light = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
    count++;
    sum += light;
    squares += light * light;
  }
  if (count < rgba.length / 4 / 50) return false;
  const mean = sum / count;
  const deviation = Math.sqrt(Math.max(0, squares / count - mean ** 2));
  return deviation > MIN_VARIANCE;
}

export function samplePoints(points: Point[], count = SAMPLE_COUNT): Point[] {
  if (points.length <= count) return points;
  return Array.from(
    { length: count },
    (_, i) => points[Math.round((i * (points.length - 1)) / (count - 1))],
  );
}

export function sampleZooms(era: Era): number[] {
  const zooms = new Set(
    SAMPLE_ZOOMS.map((z) => Math.min(Math.max(z, era.minzoom), era.maxzoom)),
  );
  return [...zooms];
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

/** true/false selon le contenu, null si le réseau ne permet pas de conclure. */
async function probe(url: string, signal?: AbortSignal): Promise<boolean | null> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    if (signal?.aborted) return null;
    try {
      const timeout = AbortSignal.timeout(PROBE_TIMEOUT_MS);
      const response = await fetch(url, {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (response.status === 404) return false;
      if (!response.ok) {
        if (attempt < MAX_ATTEMPTS && (response.status === 429 || response.status >= 500)) {
          await wait(RETRY_DELAY_MS * attempt, signal);
          continue;
        }
        return null;
      }
      const bitmap = await createImageBitmap(await response.blob());
      const canvas = new OffscreenCanvas(64, 64);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return null;
      context.drawImage(bitmap, 0, 0, 64, 64);
      bitmap.close();
      return hasContent(context.getImageData(0, 0, 64, 64).data);
    } catch {
      if (signal?.aborted) return null;
      if (attempt < MAX_ATTEMPTS) {
        await wait(RETRY_DELAY_MS * attempt, signal);
        continue;
      }
      return null;
    }
  }
  return null;
}

export function summarize(results: (boolean | null)[]): Coverage {
  const known = results.filter((r) => r !== null);
  // Sans réponse exploitable, on laisse l'époque accessible.
  if (!known.length || known.every(Boolean)) return 'full';
  return known.some(Boolean) ? 'partial' : 'none';
}

export async function checkCoverage(
  era: Era,
  points: Point[],
  signal?: AbortSignal,
): Promise<Coverage> {
  const urls = new Set<string>();
  const samples = samplePoints(points);
  for (const z of sampleZooms(era)) {
    for (const p of samples) {
      const { x, y } = tileAt(p, z);
      urls.add(
        tileTemplate(era)
          .replace('{z}', String(z))
          .replace('{x}', String(x))
          .replace('{y}', String(y)),
      );
    }
  }
  const results = await Promise.all(
    [...urls].map((url) => {
      const cached = tileCache.get(url);
      if (cached !== undefined) return Promise.resolve(cached);
      return probe(url, signal).then((result) => {
        if (result !== null) tileCache.set(url, result);
        return result;
      });
    }),
  );
  return summarize(results);
}
