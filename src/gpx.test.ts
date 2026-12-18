// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { computeStats, haversineKm, parseGpx } from './gpx';

const gpx = (body: string) =>
  `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1">${body}</gpx>`;
const pt = (lat: number, lon: number, ele: number, time: string) =>
  `<trkpt lat="${lat}" lon="${lon}"><ele>${ele}</ele><time>${time}</time></trkpt>`;

describe('parseGpx', () => {
  it('lit le nom et garde les segments séparés', () => {
    const track = parseGpx(
      gpx(`<trk><name>Test</name>
        <trkseg>${pt(47, -2, 1, '2026-01-01T10:00:00Z')}${pt(47.001, -2, 2, '2026-01-01T10:01:00Z')}</trkseg>
        <trkseg>${pt(48, -2, 2, '2026-01-01T10:02:00Z')}${pt(48.001, -2, 2, '2026-01-01T10:03:00Z')}</trkseg>
      </trk>`),
    );
    expect(track.name).toBe('Test');
    expect(track.segments).toHaveLength(2);
    // Le saut d'un degré entre les segments ne compte pas.
    expect(computeStats(track).distanceKm).toBeCloseTo(0.222, 2);
    expect(computeStats(track).durationS).toBe(180);
  });

  it('accepte un itinéraire sans altitude ni horaires', () => {
    const track = parseGpx(gpx('<rte><rtept lat="47" lon="-2"/><rtept lat="47.01" lon="-2"/></rte>'));
    expect(computeStats(track)).toMatchObject({ gainM: null, durationS: null });
  });

  it('écarte les points sans coordonnées valides', () => {
    const track = parseGpx(
      gpx('<trk><trkseg><trkpt lat="47" lon="-2"/><trkpt lat="x" lon="-2"/><trkpt lat="47.1" lon="-2"/></trkseg></trk>'),
    );
    expect(track.segments[0]).toHaveLength(2);
  });

  it('refuse un fichier qui n’est pas un GPX ou sans trace', () => {
    expect(() => parseGpx('bonjour')).toThrow('GPX lisible');
    expect(() => parseGpx(gpx(''))).toThrow('Aucune trace');
  });
});

describe('computeStats', () => {
  it('filtre le bruit altimétrique sous 3 m', () => {
    const segment = [10, 11, 10, 11, 15, 14, 20].map((ele) => ({ lat: 47, lon: -2, ele }));
    expect(computeStats({ name: '', segments: [segment] }).gainM).toBe(10);
  });

  it('mesure un degré de latitude à environ 111 km', () => {
    expect(haversineKm({ lat: 47, lon: -2 }, { lat: 48, lon: -2 })).toBeCloseTo(111.2, 0);
  });
});
