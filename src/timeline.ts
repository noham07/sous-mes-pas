/**
 * Opacité de chaque époque pour une position du curseur (0 = la plus ancienne).
 * Les époques absentes sont sautées : le fondu relie les deux voisines disponibles.
 * Les couches sont empilées de la plus ancienne (dessous) à la plus récente.
 */
export function eraOpacities(position: number, available: boolean[]): number[] {
  const opacities = available.map(() => 0);
  const indexes = available.flatMap((ok, i) => (ok ? [i] : []));
  if (!indexes.length) return opacities;

  const below = indexes.filter((i) => i <= position).pop() ?? indexes[0];
  const above = indexes.find((i) => i > below);
  opacities[below] = 1;
  if (above !== undefined && position > below) {
    opacities[above] = Math.min(1, (position - below) / (above - below));
  }
  return opacities;
}

/** L'époque qui domine à l'écran. */
export function dominantEra(opacities: number[]): number {
  for (let i = opacities.length - 1; i >= 0; i--) if (opacities[i] >= 0.5) return i;
  return -1;
}
