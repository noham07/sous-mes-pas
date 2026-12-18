export interface Era {
  id: string;
  label: string;
  period: string;
  layer: string;
  style: string;
  matrixSet: string;
  format: 'image/png' | 'image/jpeg';
  minzoom: number;
  maxzoom: number;
  attribution: string;
}

/** De la plus ancienne à la plus récente. Flux publics de la Géoplateforme, sans clé. */
export const ERAS: Era[] = [
  {
    id: 'cassini',
    label: 'Cassini',
    period: 'XVIIIᵉ siècle',
    layer: 'BNF-IGNF_GEOGRAPHICALGRIDSYSTEMS.CASSINI',
    style: 'normal',
    matrixSet: 'PM_6_14',
    format: 'image/png',
    minzoom: 6,
    maxzoom: 14,
    attribution: 'Carte de Cassini © IGN / BnF',
  },
  {
    id: 'etat-major',
    label: 'État-major',
    period: '1820-1866',
    layer: 'GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40',
    style: 'normal',
    matrixSet: 'PM_6_15',
    format: 'image/jpeg',
    minzoom: 6,
    maxzoom: 15,
    attribution: "Carte de l'état-major © IGN",
  },
  {
    id: 'photos-1950',
    label: 'Photos aériennes',
    period: '1950-1965',
    layer: 'ORTHOIMAGERY.ORTHOPHOTOS.1950-1965',
    style: 'BDORTHOHISTORIQUE',
    matrixSet: 'PM_0_18',
    format: 'image/png',
    minzoom: 0,
    maxzoom: 18,
    attribution: 'Photos 1950-1965 © IGN',
  },
  {
    id: 'today',
    label: "Aujourd'hui",
    period: 'photos actuelles',
    layer: 'ORTHOIMAGERY.ORTHOPHOTOS',
    style: 'normal',
    matrixSet: 'PM_0_19',
    format: 'image/jpeg',
    minzoom: 0,
    maxzoom: 19,
    attribution: 'Photos actuelles © IGN',
  },
];

/** Gabarit d'URL WMTS ; {z}, {x} et {y} sont remplacés par la carte. */
export function tileTemplate(era: Era): string {
  return (
    'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0' +
    `&LAYER=${era.layer}&STYLE=${era.style}&FORMAT=${era.format}` +
    `&TILEMATRIXSET=${era.matrixSet}&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}`
  );
}
