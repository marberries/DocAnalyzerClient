export const toTitleCase = (raw = "") => String(raw || "").replace(/[_-]+/g, " ").trim().split(/\s+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
