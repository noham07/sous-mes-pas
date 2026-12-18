import { version } from '../package.json';
import './style.css';
import { type Coverage, checkCoverage } from './coverage';
import { ERAS } from './eras';
import { formatDuration, formatKm, formatMeters } from './format';
import { computeStats, parseGpx } from './gpx';
import { createMap } from './map';
import { dominantEra, eraOpacities } from './timeline';

const DEMO_URL = '/private/demo.gpx';
const MAX_FILE_BYTES = 30 * 1024 * 1024;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const slider = $<HTMLInputElement>('slider');
const message = $('message');
const available = ERAS.map(() => true);

// Affiché avant le chargement de la carte, pour rester visible si celle-ci échoue.
$('version').textContent = `v${version}`;

let mapError: string | null = null;
let view: Awaited<ReturnType<typeof createMap>> | null = null;
try {
  view = await createMap('map');
} catch (error) {
  mapError = error instanceof Error ? error.message : 'La carte est indisponible.';
  report(error);
}

const stops = ERAS.map((era, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  const label = document.createElement('strong');
  label.textContent = era.label;
  const note = document.createElement('span');
  note.textContent = era.period;
  button.append(label, note);
  button.addEventListener('click', () => {
    slider.value = String(i);
    render();
  });
  const item = document.createElement('li');
  item.append(button);
  $('stops').append(item);
  return { button, note };
});

function render() {
  const opacities = eraOpacities(Number(slider.value), available);
  view?.setOpacities(opacities);
  const current = dominantEra(opacities);
  const era = ERAS[current];
  $('era').textContent = era ? `${era.label} · ${era.period}` : 'Aucune carte disponible ici';
  slider.setAttribute('aria-valuetext', $('era').textContent ?? '');
  stops.forEach(({ button }, i) => button.setAttribute('aria-pressed', String(i === current)));
}

function setCoverage(i: number, coverage: Coverage) {
  available[i] = coverage !== 'none';
  const { button, note } = stops[i];
  button.disabled = coverage === 'none';
  note.textContent = {
    full: ERAS[i].period,
    partial: `${ERAS[i].period} · partielle`,
    none: 'pas de carte ici',
  }[coverage];
}

let loadCount = 0;
let coverageAbort: AbortController | null = null;

async function load(xml: string) {
  const track = parseGpx(xml);
  const id = ++loadCount;
  coverageAbort?.abort();
  const controller = new AbortController();
  coverageAbort = controller;
  const stats = computeStats(track);
  $('name').textContent = track.name;
  $('distance').textContent = formatKm(stats.distanceKm);
  $('gain').textContent = formatMeters(stats.gainM);
  $('duration').textContent = formatDuration(stats.durationS);
  $('activity').hidden = false;
  view?.showTrack(track);

  ERAS.forEach((_, i) => setCoverage(i, 'full'));
  render();
  if (!mapError) message.textContent = 'Recherche des cartes disponibles…';
  const points = track.segments.flat();
  const results = await Promise.all(
    ERAS.map((era) => checkCoverage(era, points, controller.signal)),
  );
  if (id !== loadCount) return; // une autre trace a été chargée entre-temps
  results.forEach((coverage, i) => setCoverage(i, coverage));
  message.textContent = mapError ?? '';
  render();
}

function report(error: unknown) {
  message.textContent = error instanceof Error ? error.message : 'Lecture impossible.';
}

async function loadFile(file: File | undefined) {
  if (!file) return;
  try {
    if (file.size > MAX_FILE_BYTES) throw new Error('Fichier trop volumineux (30 Mo maximum).');
    await load(await file.text());
  } catch (error) {
    report(error);
  }
}

const input = $<HTMLInputElement>('file');
input.addEventListener('change', () => {
  void loadFile(input.files?.[0]);
  input.value = '';
});
window.addEventListener('dragover', (event) => event.preventDefault());
window.addEventListener('drop', (event) => {
  event.preventDefault();
  void loadFile(event.dataTransfer?.files[0]);
});

slider.max = String(ERAS.length - 1);
slider.value = slider.max;
slider.addEventListener('input', render);
// Le pas fin (0.01) sert au glissement ; au clavier, une flèche change d'époque.
slider.addEventListener('keydown', (event) => {
  if (
    event.key !== 'ArrowLeft' &&
    event.key !== 'ArrowRight' &&
    event.key !== 'ArrowUp' &&
    event.key !== 'ArrowDown'
  ) {
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const value = Number(slider.value);
  const target =
    event.key === 'ArrowRight' || event.key === 'ArrowUp'
      ? Math.floor(value) + 1
      : Math.ceil(value) - 1;
  slider.value = String(Math.min(ERAS.length - 1, Math.max(0, target)));
  render();
});
render();

// En développement seulement : un GPX posé dans private/ (ignoré par Git) se charge en un clic.
if (import.meta.env.DEV) {
  try {
    const response = await fetch(DEMO_URL);
    const xml = response.ok ? await response.text() : '';
    if (xml.includes('<gpx')) {
      const button = $<HTMLButtonElement>('demo');
      button.hidden = false;
      button.addEventListener('click', () => void load(xml).catch(report));
    }
  } catch {
    // Démo indisponible : le bouton reste masqué.
  }
}
