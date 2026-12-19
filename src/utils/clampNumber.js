export const clampNumber = (value, min = 0, max = 100) => { const n = Number(value); if (Number.isNaN(n)) return min; return Math.min(max, Math.max(min, n)); };
