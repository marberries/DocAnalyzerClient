export const truncateText = (s = "", m = 120) => { const t = String(s); return t.length <= m ? t : t.slice(0, Math.max(0, m - 1)).trimEnd() + "..."; };
