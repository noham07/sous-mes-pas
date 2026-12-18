import { describe, expect, it } from 'vitest';
import { dominantEra, eraOpacities } from './timeline';

describe('eraOpacities', () => {
  const all = [true, true, true, true];

  it('affiche une seule époque sur un repère', () => {
    expect(eraOpacities(3, all)).toEqual([0, 0, 0, 1]);
    expect(eraOpacities(0, all)).toEqual([1, 0, 0, 0]);
  });

  it('fond deux époques voisines', () => {
    expect(eraOpacities(1.25, all)).toEqual([0, 1, 0.25, 0]);
  });

  it('saute une époque absente', () => {
    expect(eraOpacities(1, [true, false, true, true])).toEqual([1, 0, 0.5, 0]);
  });

  it('reste sur la plus proche quand les extrémités manquent', () => {
    expect(eraOpacities(0, [false, true, true, false])).toEqual([0, 1, 0, 0]);
    expect(eraOpacities(3, [false, true, true, false])).toEqual([0, 0, 1, 0]);
  });

  it('ne montre rien sans aucune carte', () => {
    expect(dominantEra(eraOpacities(2, [false, false, false, false]))).toBe(-1);
  });
});
