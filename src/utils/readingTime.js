export const estimateReadingMinutes = (w = 0, r = 200) => { const n = Number(w) || 0; return n <= 0 ? 0 : Math.max(1, Math.ceil(n / Math.max(1, r))); };
