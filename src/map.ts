import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ERAS, tileTemplate } from './eras';
import type { Track } from './gpx';

maplibregl.setWorkerUrl(workerUrl);

const TRACK_COLOR = '#ff4d1f';
const LOAD_TIMEOUT_MS = 15_000;

export async function createMap(container: string) {
  let map: maplibregl.Map;
  try {
    map = new maplibregl.Map({
      container,
      center: [2.5, 46.6],
      zoom: 5,
      maxZoom: 18,
      attributionControl: { compact: false },
      style: {
        version: 8,
        sources: Object.fromEntries(
          ERAS.map((era) => [
            era.id,
            {
              type: 'raster' as const,
              tiles: [tileTemplate(era)],
              tileSize: 256,
              minzoom: era.minzoom,
              maxzoom: era.maxzoom,
              attribution: era.attribution,
            },
          ]),
        ),
        layers: [
          { id: 'background', type: 'background', paint: { 'background-color': '#e8e2d6' } },
          ...ERAS.map((era) => ({
            id: era.id,
            type: 'raster' as const,
            source: era.id,
            paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: 0 } },
          })),
        ],
      },
    });
  } catch (error) {
    throw new Error("La carte n'a pas pu être initialisée (WebGL indisponible ?).", {
      cause: error,
    });
  }
  map.addControl(new maplibregl.NavigationControl(), 'top-right');
  map.addControl(new maplibregl.ScaleControl(), 'bottom-right');
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(
        new Error(
          "La carte n'a pas pu se charger à temps. Vérifie ta connexion puis recharge la page.",
        ),
      );
    }, LOAD_TIMEOUT_MS);
    map.once('load', () => {
      window.clearTimeout(timer);
      resolve();
    });
  });

  let markers: maplibregl.Marker[] = [];

  return {
    setOpacities(opacities: number[]) {
      ERAS.forEach((era, i) => map.setPaintProperty(era.id, 'raster-opacity', opacities[i]));
    },

    showTrack({ segments }: Track) {
      const lines = segments.map((s) => s.map((p) => [p.lon, p.lat] as [number, number]));
      const data = {
        type: 'Feature' as const,
        properties: {},
        geometry: { type: 'MultiLineString' as const, coordinates: lines },
      };
      const source = map.getSource<maplibregl.GeoJSONSource>('track');
      if (source) source.setData(data);
      else {
        map.addSource('track', { type: 'geojson', data });
        for (const [id, color, width] of [
          ['track-casing', '#ffffff', 7],
          ['track-line', TRACK_COLOR, 3.5],
        ] as const) {
          map.addLayer({
            id,
            type: 'line',
            source: 'track',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': color, 'line-width': width },
          });
        }
      }

      const points = lines.flat();
      markers.forEach((m) => m.remove());
      markers = [
        [points[0], 'start', 'Départ'] as const,
        [points[points.length - 1], 'finish', 'Arrivée'] as const,
      ].map(([position, kind, title]) => {
        const element = document.createElement('div');
        element.className = `marker ${kind}`;
        element.title = title;
        return new maplibregl.Marker({ element }).setLngLat(position).addTo(map);
      });

      const bounds = new maplibregl.LngLatBounds();
      points.forEach((p) => bounds.extend(p));
      const wide = window.innerWidth > 700;
      map.fitBounds(bounds, {
        padding: wide
          ? { top: 60, bottom: 180, left: 360, right: 60 }
          : { top: 230, bottom: 180, left: 30, right: 50 },
        maxZoom: 15,
      });
    },
  };
}
