export const formatKm = (km: number) =>
  `${km.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km`;

export const formatMeters = (m: number | null) =>
  m === null ? '—' : `${Math.round(m).toLocaleString('fr-FR')} m`;

export function formatDuration(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 60) return `${Math.max(0, Math.round(seconds))} s`;
  const total = Math.round(seconds / 60);
  const hours = Math.floor(total / 60);
  const minutes = String(total % 60).padStart(2, '0');
  return hours ? `${hours} h ${minutes}` : `${total} min`;
}
