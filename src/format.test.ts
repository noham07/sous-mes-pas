import { describe, expect, it } from 'vitest';
import { formatDuration, formatKm, formatMeters } from './format';

describe('formatDuration', () => {
  it('affiche les durées courtes en secondes', () => {
    expect(formatDuration(20)).toBe('20 s');
    expect(formatDuration(59)).toBe('59 s');
  });

  it('affiche minutes et heures', () => {
    expect(formatDuration(180)).toBe('3 min');
    expect(formatDuration(3600)).toBe('1 h 00');
    expect(formatDuration(5400)).toBe('1 h 30');
  });

  it('gère l’absence de durée', () => {
    expect(formatDuration(null)).toBe('—');
  });
});

describe('formatKm et formatMeters', () => {
  it('formate à la française', () => {
    expect(formatKm(42.195)).toMatch(/^42,2 km$/);
    expect(formatMeters(1234)).toMatch(/^1\s?234 m$/);
    expect(formatMeters(null)).toBe('—');
  });
});
