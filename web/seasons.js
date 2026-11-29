// Copyright 2026 FNG. Use, modification and redistribution are permitted under the conditions in LICENSE:
// credit the source, and visibly link to the site or repository if you use its outputs in a user-facing application.
// Which seasons have prepared lists, and which season the page opens on. Both come from seasons.json:
//   "lists":    {"sc": [40, 41], "hc": [40]}, one premade_s<season>_<sc|hc>.json per entry (the precons workflow keeps this up to date);
//   "schedule": [{"season": 41, "from": "2026-12-13T19:00:00-05:00"}, ...], the default season from that moment on (no "from" = always).
// seasons.json is revalidated on every load, so a new season's lists or schedule show without restamping the page.
const V = new URL(import.meta.url).searchParams.get("v");
const qs = V && V !== "0" ? `?v=${V}` : "";

// the default before this file existed; also what a visitor saved by an older page was given
export const FALLBACK = 40;
const EMPTY = { schedule: [{ season: FALLBACK, from: null }], lists: { sc: [FALLBACK], hc: [FALLBACK] } };

/** The season in force at `now`: the entry with the latest start that has passed (no start = always). */
export function scheduledSeason(doc, now = Date.now()) {
  let best = null;
  for (const e of (doc && doc.schedule) || []) {
    const t = e.from ? Date.parse(e.from) : -Infinity;
    if (Number.isInteger(e.season) && e.season > 0 && t <= now && (!best || t >= best.t)) best = { season: e.season, t };
  }
  return best ? best.season : FALLBACK;
}

/** Whether a prepared list exists for this season and mode ("sc" | "hc"). */
export const hasList = (doc, season, mode) => !!(doc && doc.lists && Array.isArray(doc.lists[mode]) && doc.lists[mode].includes(season));

/**
 * The season to open on. A visitor who was on the default season when they last left moves with the schedule; one who had
 * picked another season keeps it. `saved` / `savedDefault` are the stored strings (null when absent).
 */
export function startSeason(saved, savedDefault, def) {
  const s = Math.round(+saved);
  if (!saved || !(s > 0)) return def;
  const prev = savedDefault && Math.round(+savedDefault) > 0 ? Math.round(+savedDefault) : FALLBACK;
  return s === prev ? def : s;
}

let current = FALLBACK;
/** The scheduled default season in force when the page loaded. */
export const defaultSeason = () => current;

const read = (k) => { try { return localStorage.getItem("d3r-" + k); } catch (e) { return null; } };

// Resolves once with the parsed seasons.json (or the built-in default when it cannot be read) after setting the season box.
export const ready = (typeof fetch === "function" ? fetch(`./seasons.json${qs}`, { cache: "no-cache" }) : Promise.reject(new Error("no fetch")))
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
  .catch(() => EMPTY)
  .then((doc) => {
    current = scheduledSeason(doc);
    const box = typeof document !== "undefined" && document.getElementById("season");
    if (box) {
      const s = String(startSeason(read("season"), read("season-default"), current));
      if (box.value !== s) { box.value = s; box.dispatchEvent(new Event("input", { bubbles: true })); }
    }
    return doc;
  });
