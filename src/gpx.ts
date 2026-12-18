export interface Point {
  lat: number;
  lon: number;
  ele?: number;
  time?: number;
}

export interface Track {
  name: string;
  /** Un tableau par segment : on ne relie pas deux segments entre eux. */
  segments: Point[][];
}

export interface Stats {
  distanceKm: number;
  gainM: number | null;
  durationS: number | null;
}

/** Variation d'altitude minimale prise en compte, pour filtrer le bruit des capteurs. */
const GAIN_THRESHOLD_M = 3;

const childText = (el: Element, tag: string): string | undefined =>
  Array.from(el.children).find((c) => c.localName === tag)?.textContent?.trim() || undefined;

const all = (root: Document | Element, tag: string): Element[] =>
  Array.from(root.getElementsByTagNameNS('*', tag));

function toPoint(el: Element): Point | null {
  const lat = Number.parseFloat(el.getAttribute('lat') ?? '');
  const lon = Number.parseFloat(el.getAttribute('lon') ?? '');
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null;
  const ele = Number.parseFloat(childText(el, 'ele') ?? '');
  const time = Date.parse(childText(el, 'time') ?? '');
  return {
    lat,
    lon,
    ele: Number.isFinite(ele) ? ele : undefined,
    time: Number.isFinite(time) ? time : undefined,
  };
}

export function parseGpx(xml: string): Track {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length || doc.documentElement.localName !== 'gpx') {
    throw new Error("Ce fichier n'est pas un GPX lisible.");
  }

  // Les traces enregistrées (trk) priment sur les itinéraires planifiés (rte).
  let groups = all(doc, 'trkseg').map((s) => all(s, 'trkpt'));
  if (!groups.some((g) => g.length)) groups = all(doc, 'rte').map((r) => all(r, 'rtept'));

  const segments = groups
    .map((g) => g.map(toPoint).filter((p): p is Point => p !== null))
    .filter((s) => s.length > 1);
  if (!segments.length) throw new Error('Aucune trace trouvée dans ce GPX.');

  const holder = all(doc, 'trk')[0] ?? all(doc, 'rte')[0];
  return { name: (holder && childText(holder, 'name')) || 'Sortie sans nom', segments };
}

export function haversineKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(h));
}

export function computeStats({ segments }: Track): Stats {
  let distanceKm = 0;
  let gainM = 0;
  let hasEle = false;
  for (const segment of segments) {
    let reference: number | undefined;
    segment.forEach((p, i) => {
      if (i) distanceKm += haversineKm(segment[i - 1], p);
      if (p.ele === undefined) return;
      hasEle = true;
      if (reference === undefined) reference = p.ele;
      else if (Math.abs(p.ele - reference) >= GAIN_THRESHOLD_M) {
        gainM += Math.max(0, p.ele - reference);
        reference = p.ele;
      }
    });
  }
  const times = segments.flat().flatMap((p) => (p.time === undefined ? [] : [p.time]));
  return {
    distanceKm,
    gainM: hasEle ? gainM : null,
    durationS: times.length > 1 ? (times[times.length - 1] - times[0]) / 1000 : null,
  };
}
