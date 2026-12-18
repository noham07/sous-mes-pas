// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkCoverage, hasContent, samplePoints, sampleZooms, summarize, tileAt } from './coverage';
import { ERAS } from './eras';

const tile = (pixel: (i: number) => number[]) =>
  new Uint8ClampedArray(Array.from({ length: 4096 }, (_, i) => pixel(i)).flat());

describe('couverture', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reconnaît les tuiles vides ou unies', () => {
    expect(hasContent(tile(() => [0, 0, 0, 0]))).toBe(false);
    expect(hasContent(tile((i) => (i % 2 ? [197, 188, 182, 255] : [196, 186, 188, 255])))).toBe(false);
    expect(hasContent(tile((i) => (i % 2 ? [40, 40, 40, 255] : [220, 220, 220, 255])))).toBe(true);
  });

  it('reconnaît un dégradé discret comme du contenu', () => {
    expect(
      hasContent(
        tile((i) => {
          const v = 180 + (i % 16);
          return [v, v, v, 255];
        }),
      ),
    ).toBe(true);
  });

  it('résume les sondages, sans griser en cas de panne réseau', () => {
    expect(summarize([true, true])).toBe('full');
    expect(summarize([true, false])).toBe('partial');
    expect(summarize([false, null])).toBe('none');
    expect(summarize([null, null])).toBe('full');
  });

  it('répartit les points de sondage, extrémités comprises', () => {
    const points = Array.from({ length: 100 }, (_, i) => ({ lat: i, lon: 0 }));
    expect(samplePoints(points, 3).map((p) => p.lat)).toEqual([0, 50, 99]);
  });

  it('calcule l’indice de tuile', () => {
    expect(tileAt({ lat: 0, lon: 0 }, 1)).toEqual({ x: 1, y: 1 });
  });

  it('sonde un aperçu et un niveau de détail adaptés à l’époque', () => {
    expect(sampleZooms(ERAS[0])).toEqual([14]);
    expect(sampleZooms(ERAS[1])).toEqual([14, 15]);
    expect(sampleZooms(ERAS[3])).toEqual([14, 17]);
  });

  it('conclut à aucune carte quand les tuiles sont absentes', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    const era = { ...ERAS[0], id: 'cassini-test-404' };
    const result = await checkCoverage(era, [
      { lat: 47, lon: -2 },
      { lat: 47.1, lon: -2 },
    ]);
    expect(result).toBe('none');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
