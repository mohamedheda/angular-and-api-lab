/** Normalize multi-select / mixed option values to distinct numeric IDs */
export function toIdList(raw: readonly (string | number | null | undefined)[]): number[] {
  return Array.from(
    new Set(raw.map((x) => Number(x)).filter((n) => !Number.isNaN(n))),
  );
}
