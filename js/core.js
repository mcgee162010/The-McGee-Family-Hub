/* ==========================================================================
   McGee Family Hub — core: utilities, store, UI primitives, actions
   Classic script (no modules) so the hub also runs when opened from Finder.
   ========================================================================== */
(function () {
  "use strict";
  const H = (window.H = window.H || {});

  /* ---------- utilities ---------- */
  const U = (H.U = {});
  U.esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  U.pad = (n) => String(n).padStart(2, "0");
  U.iso = (d) => `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())}`;
  U.parse = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  U.at = (dateStr, hhmm = "00:00") => { const d = U.parse(dateStr); const [h, m] = hhmm.split(":").map(Number); d.setHours(h, m, 0, 0); return d; };
  U.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  U.addMonths = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth() + n, 1); return x; };
  U.today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  U.sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  U.startOfWeek = (d, weekStart = 0) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() - weekStart + 7) % 7)); return x; };
  U.monday = (d) => U.startOfWeek(d, 1);
  U.daysBetween = (a, b) => Math.round((U.parse(U.iso(b)) - U.parse(U.iso(a))) / 864e5);
  U.fmtTime = (d) => d.toLocaleTimeString([], d.getMinutes() ? { hour: "numeric", minute: "2-digit" } : { hour: "numeric" });
  U.fmtHM = (hhmm) => (hhmm ? U.fmtTime(U.at("2000-01-01", hhmm)) : "");
  U.fmtDate = (d, o = { weekday: "short", month: "short", day: "numeric" }) => d.toLocaleDateString(undefined, o);
  U.dayName = (d, len = "short") => d.toLocaleDateString(undefined, { weekday: len });
  U.monthName = (d, len = "long") => d.toLocaleDateString(undefined, { month: len });
  U.clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  U.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  U.relDay = (d) => {
    const n = U.daysBetween(U.today(), d);
    return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : n > 1 && n < 7 ? U.dayName(d, "long") : U.fmtDate(d);
  };
  /* Mid-sentence form: "today", "tomorrow", "yesterday" lowercase; weekday names and dates keep their capitals */
  U.relDayIn = (d) => { const s = U.relDay(d); return /^(Today|Tomorrow|Yesterday)$/.test(s) ? s.toLowerCase() : s; };
  const FR = { 0.25: "¼", 0.33: "⅓", 0.5: "½", 0.67: "⅔", 0.75: "¾" };
  U.frac = (q) => { if (q == null || q === "") return ""; const w = Math.floor(q), f = +(q - w).toFixed(2); return ((w || "") + (FR[f] || (f ? String(f).slice(1) : ""))) || "0"; };
  U.plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;
  U.nf = (n) => Number(n || 0).toLocaleString();

  /* ---------- store: local-first records, optional cloud sync ----------
     Saved in IndexedDB (hundreds of MB, so recipe photos fit). The old localStorage copy (~5 MB cap in
     Safari) is read once to move it over, then cleared. localStorage stays as the fallback only when
     IndexedDB isn't available (e.g. Private Browsing). */
  const KEY = "mcgee-hub-v1";
  const Store = (H.Store = { recs: {}, listeners: new Set(), dirty: new Set(), meta: {}, backend: "none" });
  const idb = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      if (!("indexedDB" in window)) return rej(new Error("IndexedDB not available"));
      const rq = indexedDB.open("mcgee-hub", 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore("kv");
      rq.onsuccess = () => { const db = rq.result; db.onversionchange = () => db.close(); res(db); };
      rq.onerror = () => rej(rq.error); rq.onblocked = () => rej(new Error("IndexedDB blocked"));
    }).catch((e) => { dbp = null; throw e; }));
    const tx = (mode, fn) => open().then((db) => new Promise((res, rej) => {
      const t = db.transaction("kv", mode), rq = fn(t.objectStore("kv")); let out;
      if (rq) rq.onsuccess = () => (out = rq.result);
      t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error || new Error("IndexedDB write aborted"));
    }));
    return { get: (k) => tx("readonly", (st) => st.get(k)), set: (k, v) => tx("readwrite", (st) => st.put(v, k)) };
  })();
  const snapshot = () => ({ recs: Store.recs, dirty: [...Store.dirty], meta: Store.meta });
  const apply = (raw) => { raw = raw || {}; Store.recs = raw.recs || {}; Store.dirty = new Set(raw.dirty || []); Store.meta = raw.meta || {}; };
  Store.load = async () => {
    let legacy = null;
    try { legacy = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { console.warn("old store unreadable", e); }
    try {
      const saved = await idb.get("state");
      const legacyNewer = legacy && (!saved || ((legacy.meta || {}).savedAt || 0) > ((saved.meta || {}).savedAt || 0));
      if (legacyNewer) { apply(legacy); await idb.set("state", snapshot()); }   /* one-time move from localStorage */
      else apply(saved);
      Store.backend = "idb";
      if (legacy) { try { localStorage.removeItem(KEY); } catch {} }            /* frees the 5 MB for small per-device settings */
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) {
      console.warn("IndexedDB unavailable, saving to localStorage", e);
      Store.backend = "local"; apply(legacy);
    }
    return Store;
  };
  /* One save at a time; changes made during a save are written right after it */
  let writing = null, again = false, warnedAt = 0;
  const writeNow = () => {
    if (writing) { again = true; return writing; }
    writing = (async () => {
      do {
        again = false;
        try {
          if (Store.backend === "idb") await idb.set("state", snapshot());
          else if (Store.backend === "local") localStorage.setItem(KEY, JSON.stringify(snapshot()));
          else return;
          Store.meta.savedAt = Date.now();
        } catch (e) {
          console.error("save failed", e);
          if (Date.now() - warnedAt > 60000) {
            warnedAt = Date.now();
            H.ui && H.ui.toast(Store.backend === "local" ? "Couldn’t save on this device. Turn off Private Browsing, or connect sync in Settings." : "This device is out of storage. Free up space in iPadOS Settings. Sync keeps a copy in the cloud.");
          }
        }
      } while (again);
    })().finally(() => { writing = null; });
    return writing;
  };
  const persist = U.debounce(writeNow, 120);
  const persistNow = () => { writeNow(); };
  Store.save = persist;
  Store.saveNow = persistNow;
  Store.flush = writeNow;
  addEventListener("pagehide", persistNow);
  document.addEventListener("visibilitychange", () => { if (document.hidden) persistNow(); });
  const emit = U.debounce(() => Store.listeners.forEach((fn) => fn()), 30);
  Store.on = (fn) => (Store.listeners.add(fn), () => Store.listeners.delete(fn));
  Store.touch = (rec) => { rec.updatedAt = Date.now(); rec.editedBy = H.me ? H.me() : undefined; Store.dirty.add(rec.id); }; // "by" belongs to the record (who did the chore); the device stamp lives in editedBy
  Store.get = (id) => { const r = Store.recs[id]; return r && !r.deleted ? r : null; };
  Store.all = (kind, filter) => {
    const out = [];
    for (const id in Store.recs) { const r = Store.recs[id]; if (r.kind === kind && !r.deleted && (!filter || filter(r))) out.push(r); }
    return out;
  };
  Store.put = (kind, data) => {
    const id = data.id || `${kind}_${U.uid()}`;
    const prev = Store.recs[id];
    const rec = Object.assign({}, prev && !prev.deleted ? prev : {}, data, { id, kind, deleted: false });
    if (!rec.createdAt) rec.createdAt = Date.now();
    Store.touch(rec);
    Store.recs[id] = rec;
    persistNow(); emit(); H.Sync && H.Sync.schedule();
    return rec;
  };
  Store.patch = (id, data) => { const r = Store.recs[id]; if (!r) return null; return Store.put(r.kind, Object.assign({}, r, data)); };
  Store.del = (id) => {
    const r = Store.recs[id]; if (!r) return null;
    if (id === "levi-plan") { console.warn("Levi's calendar is protected and cannot be deleted."); return null; }
    const snapshot = JSON.parse(JSON.stringify(r));
    r.deleted = true; Store.touch(r);
    persist(); emit(); H.Sync && H.Sync.schedule();
    return snapshot;
  };
  Store.restore = (snapshot) => { const rec = Object.assign({}, snapshot, { deleted: false }); Store.touch(rec); Store.recs[rec.id] = rec; persist(); emit(); H.Sync && H.Sync.schedule(); };
  /* Merge a remote record (sync). Last write wins. */
  Store.merge = (rec, { silent } = {}) => {
    const cur = Store.recs[rec.id];
    if (cur && (cur.updatedAt || 0) >= (rec.updatedAt || 0)) return false;
    Store.recs[rec.id] = rec; Store.dirty.delete(rec.id);
    persist(); if (!silent) emit();
    return true;
  };
  Store.emit = emit;
  /* Settings live in one record so they sync like everything else. */
  Store.settings = () => Store.recs.settings || { kind: "settings", id: "settings" };
  Store.set = (patch) => Store.put("settings", Object.assign({}, Store.settings(), patch, { id: "settings" }));
  Store.local = (k, v) => { const key = "mcgee-hub-local:" + k; if (v === undefined) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } } localStorage.setItem(key, JSON.stringify(v)); };
  Store.exportAll = () => ({ app: "mcgee-family-hub", version: 1, exportedAt: new Date().toISOString(), records: Object.values(Store.recs).filter((r) => !r.deleted) });
  Store.importAll = (data, { replace } = {}) => {
    if (!data || !Array.isArray(data.records)) throw new Error("This file is not a Family Hub backup.");
    if (replace) Store.recs = {};
    data.records.forEach((r) => { if (r && r.id && r.kind) { Store.recs[r.id] = r; Store.touch(r); } });
    persist(); emit(); H.Sync && H.Sync.schedule();
    return data.records.length;
  };
  Store.wipe = async (keep = {}) => { Store.recs = keep; Store.dirty = new Set(); Store.meta = {}; try { localStorage.removeItem(KEY); } catch {} await writeNow(); };

  /* ---------- members ---------- */
  H.members = () => Store.all("member").sort((a, b) => (a.order ?? 9) - (b.order ?? 9));
  H.member = (id) => Store.get(id) || (id === "family" ? { id: "family", name: "Everyone", color: "#3E5E4A", emoji: "🏡" } : null);
  H.me = () => Store.local("me") || "family";
  H.color = (id) => (H.member(id) || {}).color || "#3E5E4A";

  /* ---------- icons (SF Symbols-inspired line icons) ---------- */
  const I = (p, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${p}</svg>`;
  H.icon = {
    home: I('<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5"/>'),
    cal: I('<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="8.5" cy="14.5" r=".6" fill="currentColor"/><circle cx="12" cy="14.5" r=".6" fill="currentColor"/><circle cx="15.5" cy="14.5" r=".6" fill="currentColor"/>'),
    goal: I('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>'),
    meal: I('<path d="M7 3v7a2 2 0 0 0 4 0V3M9 10v11M16.5 3C14.6 4 14 7 14 10h2.5v11"/>'),
    cart: I('<path d="M3 4h2.2l2.3 11.1a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8L20 8H6"/><circle cx="9.3" cy="19.6" r="1.3"/><circle cx="17" cy="19.6" r="1.3"/>'),
    fit: I('<path d="M6.5 7.5v9M3.5 9.5v5M17.5 7.5v9M20.5 9.5v5M6.5 12h11"/>'),
    chore: I('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="m3.5 6.5 1.3 1.3 2.2-2.6M3.5 12l1.3 1.3 2.2-2.6M3.5 17.5l1.3 1.3 2.2-2.6"/>'),
    routine: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'),
    memory: I('<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3 2.5-2 5 4"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    plus: I('<path d="M12 5v14M5 12h14"/>'),
    minus: I('<path d="M5 12h14"/>'),
    close: I('<path d="M6 6l12 12M18 6 6 18"/>'),
    left: I('<path d="m15 5-7 7 7 7"/>'),
    right: I('<path d="m9 5 7 7-7 7"/>'),
    edit: I('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
    trash: I('<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
    copy: I('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
    star: I('<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'),
    starFill: I('<path fill="currentColor" d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'),
    heart: I('<path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z"/>'),
    heartFill: I('<path fill="currentColor" d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z"/>'),
    search: I('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
    music: I('<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
    more: I('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
    kiosk: I('<rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8 21h8M12 17v4"/>'),
    expand: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    pause: I('<path d="M9 5v14M15 5v14"/>'),
    play: I('<path d="M7 5v14l12-7z" fill="currentColor"/>'),
    clock: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    pin: I('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
    bell: I('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
    repeat: I('<path d="M17 3l3 3-3 3"/><path d="M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3"/><path d="M20 13v2a3 3 0 0 1-3 3H4"/>'),
    cloud: I('<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5z"/>'),
    download: I('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    upload: I('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
    sparkle: I('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
    walk: I('<circle cx="13" cy="4.5" r="1.8"/><path d="m9 21 2.5-6 2.5 2.5V21M8 12l2-4 4 1 2 3.5 2.5 1M10 8l-1.5 5"/>'),
    chef: I('<path d="M7 14.5V20h10v-5.5"/><path d="M7 14.5A4 4 0 0 1 8.5 7a4 4 0 0 1 7 0A4 4 0 0 1 17 14.5z"/><path d="M7 17h10"/>'),
    check: I('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    gift: I('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18M12 9v11M12 9S10 4 7.5 5.5 9 9 12 9zM12 9s2-5 4.5-3.5S15 9 12 9z"/>'),
    sync: I('<path d="M20 12a8 8 0 0 1-14 5.3M4 12A8 8 0 0 1 18 6.7"/><path d="M18 3v4h-4M6 21v-4h4"/>'),
  };

  /* ---------- UI primitives ---------- */
  const ui = (H.ui = {});
  ui.$ = (sel, root = document) => root.querySelector(sel);
  ui.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  ui.avatar = (m, size = 44, extra = "") => {
    m = typeof m === "string" ? H.member(m) : m;
    if (!m) return "";
    const inner = m.photo ? `<img src="${U.esc(m.photo)}" alt="">` : U.esc(m.emoji || (m.name || "?")[0]);
    return `<span class="av" style="--c:${U.esc(m.color)};--s:${size}px" title="${U.esc(m.name)}" ${extra}>${inner}</span>`;
  };
  ui.pchip = (id, text) => { const m = H.member(id); if (!m) return ""; return `<span class="chip pchip" style="--c:${U.esc(m.color)}"><span class="dot"></span>${U.esc(text || m.name)}</span>`; };
  ui.demo = (r) => (r && r.demo ? `<span class="chip demo" title="Sample content. Edit or delete it any time.">Sample</span>` : "");

  /* Person picker (single or multi). Value lives in a hidden input. */
  ui.whoPicker = (name, value, { multi = false, includeFamily = true } = {}) => {
    const vals = Array.isArray(value) ? value : value ? [value] : [];
    const people = (includeFamily ? [H.member("family")] : []).concat(H.members());
    return `<div class="pick" data-pick="${name}" data-multi="${multi ? 1 : 0}">
      <input type="hidden" name="${name}" value="${U.esc(vals.join(","))}">
      ${people.map((m) => `<button type="button" class="${vals.includes(m.id) ? "on" : ""}" data-v="${m.id}" style="--c:${U.esc(m.color)}">${ui.avatar(m, 34)}${U.esc(m.id === "family" ? "Everyone" : m.name)}</button>`).join("")}
    </div>`;
  };
  ui.textPicker = (name, value, options) => `<div class="pick text" data-pick="${name}" data-multi="0">
      <input type="hidden" name="${name}" value="${U.esc(value ?? "")}">
      ${options.map(([v, l]) => `<button type="button" class="${String(v) === String(value) ? "on" : ""}" data-v="${U.esc(v)}">${l}</button>`).join("")}
    </div>`;
  ui.swatches = (name, value, colors) => `<div class="swatches" data-pick="${name}" data-multi="0"><input type="hidden" name="${name}" value="${U.esc(value)}">
      ${colors.map((c) => `<button type="button" class="${c === value ? "on" : ""}" data-v="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join("")}</div>`;
  ui.emojiPicker = (name, value, list) => `<div class="emoji-pick" data-pick="${name}" data-multi="0"><input type="hidden" name="${name}" value="${U.esc(value)}">
      ${list.map((e) => `<button type="button" class="${e === value ? "on" : ""}" data-v="${e}">${e}</button>`).join("")}</div>`;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick] > button"); if (!b) return;
    const wrap = b.parentElement, multi = wrap.dataset.multi === "1", input = wrap.querySelector("input");
    if (multi) {
      b.classList.toggle("on");
      const on = ui.$$("button.on", wrap).map((x) => x.dataset.v);
      if (b.dataset.v === "family" && b.classList.contains("on")) { ui.$$("button", wrap).forEach((x) => x.classList.toggle("on", x === b)); input.value = "family"; }
      else { const f = ui.$('button[data-v="family"]', wrap); if (f) f.classList.remove("on"); input.value = on.filter((v) => v !== "family").join(","); }
    } else {
      ui.$$("button", wrap).forEach((x) => x.classList.toggle("on", x === b));
      input.value = b.dataset.v;
    }
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });

  ui.formData = (form) => { const o = {}; new FormData(form).forEach((v, k) => { o[k] = typeof v === "string" ? v.trim() : v; }); return o; };

  /* Sheets */
  let sheetStack = [];
  ui.sheet = ({ title, body, foot = "", wide = false, onMount, onClose, eyebrow = "" }) => {
    const scrim = document.createElement("div");
    scrim.className = "scrim";
    scrim.innerHTML = `<div class="sheet ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${U.esc(title)}">
      <div class="sheet-head"><div>${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ""}<div class="h2">${title}</div></div>
      <button class="btn sm icon ghost" data-close aria-label="Close">${H.icon.close}</button></div>
      <div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ""}</div>`;
    const close = () => { scrim.remove(); sheetStack = sheetStack.filter((s) => s !== api); onClose && onClose(); };
    const api = { el: scrim, close };
    scrim.addEventListener("click", (e) => { if (e.target === scrim || e.target.closest("[data-close]")) close(); });
    document.body.appendChild(scrim);
    sheetStack.push(api);
    const first = scrim.querySelector("input:not([type=hidden]),textarea,select");
    if (first && matchMedia("(pointer:fine)").matches) setTimeout(() => first.focus(), 60);
    onMount && onMount(scrim, api);
    return api;
  };
  ui.closeAll = () => [...sheetStack].forEach((s) => s.close());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sheetStack.length) sheetStack[sheetStack.length - 1].close(); });

  ui.confirm = (message, { ok = "Delete", danger = true, detail = "" } = {}) => new Promise((res) => {
    let done = false;
    const s = ui.sheet({
      title: message, body: detail ? `<p class="muted">${detail}</p>` : "",
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn ${danger ? "danger" : "primary"}" data-ok>${ok}</button></div>`,
      onMount: (el) => el.querySelector("[data-ok]").addEventListener("click", () => { done = true; res(true); s.close(); }),
      onClose: () => !done && res(false),
    });
  });

  /* Toasts with optional Undo */
  ui.toast = (msg, { undo, ms = 4200 } = {}) => {
    let host = ui.$(".toasts");
    if (!host) { host = document.createElement("div"); host.className = "toasts"; host.setAttribute("role", "status"); document.body.appendChild(host); }
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `<span>${U.esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ""}`;
    host.appendChild(t);
    const kill = () => t.remove();
    if (undo) t.querySelector("button").onclick = () => { undo(); kill(); };
    setTimeout(kill, ms);
  };
  /* Delete with undo (light records) */
  ui.softDelete = (id, label = "Deleted") => { const snap = Store.del(id); if (snap) ui.toast(label, { undo: () => Store.restore(snap) }); };

  /* Celebrations */
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  ui.confetti = (n = 70) => {
    if (reduced()) return;
    const colors = ["#3E5E4A", "#8DA88F", "#D9B977", "#B9785A", "#7FA6B8", "#A98BB8", "#F2C14E"];
    for (let i = 0; i < n; i++) {
      const c = document.createElement("i");
      c.className = "confetti";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colors[i % colors.length];
      c.style.setProperty("--dx", (Math.random() * 200 - 100) + "px");
      c.style.setProperty("--rot", (Math.random() * 900 - 450) + "deg");
      c.style.animationDuration = 1.8 + Math.random() * 1.6 + "s";
      c.style.animationDelay = Math.random() * 0.4 + "s";
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4000);
    }
  };
  /* Kid reactions: a different surprise each tap (fireworks, bubbles, star burst, emoji rain, confetti),
     launched from the card that was tapped, plus a floating "+N ⭐". */
  let lastFx = "";
  const fxSpawn = (cls, x, y, txt, vars, life) => {
    const p = document.createElement("i"); p.className = cls; p.setAttribute("aria-hidden", "true");
    p.style.left = x + "px"; p.style.top = y + "px"; if (txt) p.textContent = txt;
    for (const k in vars) p.style.setProperty(k, vars[k]);
    document.body.appendChild(p); setTimeout(() => p.remove(), life);
  };
  const FX = {
    fireworks: (x, y) => {
      const cols = ["#FF453A", "#FFD60A", "#30D158", "#0A84FF", "#BF5AF2", "#FF9F0A"];
      [[x, y], [x + (Math.random() * 260 - 130), y - 110 - Math.random() * 90], [x + (Math.random() * 260 - 130), y - 50 - Math.random() * 130]].forEach(([bx, by], bi) => setTimeout(() => {
        for (let i = 0; i < 22; i++) { const a = (Math.PI * 2 * i) / 22, d = 70 + Math.random() * 60; fxSpawn("fx-p", bx, by, "", { "--dx": Math.cos(a) * d + "px", "--dy": Math.sin(a) * d + "px", "--c": i % 3 ? cols[(bi * 2) % 6] : cols[(bi * 2 + 1) % 6] }, 1200); }
      }, bi * 230));
    },
    bubbles: (x, y) => { for (let i = 0; i < 18; i++) setTimeout(() => fxSpawn("fx-bub", x + (Math.random() * 170 - 85), y, "", { "--s": 14 + Math.random() * 30 + "px", "--dx": Math.random() * 120 - 60 + "px", "--dy": -(170 + Math.random() * 260) + "px", "--d": 1.4 + Math.random() + "s" }, 2700), i * 60); },
    stars: (x, y) => { const e = ["⭐", "🌟", "✨", "💫"]; for (let i = 0; i < 16; i++) { const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 120; fxSpawn("fx-emo", x, y, e[i % 4], { "--dx": Math.cos(a) * d + "px", "--dy": Math.sin(a) * d - 40 + "px", "--s": 18 + Math.random() * 18 + "px", "--d": 0.9 + Math.random() * 0.5 + "s" }, 1600); } },
    rain: (x, y, emo) => { const set = [emo || "⭐", "⭐", "🎉", emo || "🌟"]; for (let i = 0; i < 24; i++) setTimeout(() => fxSpawn("fx-rain", Math.random() * innerWidth, -40, set[i % 4], { "--s": 22 + Math.random() * 16 + "px", "--d": 1.6 + Math.random() * 1.2 + "s", "--rot": Math.random() * 720 - 360 + "deg" }, 3200), i * 45); },
    confetti: () => ui.confetti(60),
  };
  ui.kidFx = ({ emoji, stars, at } = {}) => {
    if (reduced()) return;
    const r = at || window.H._fxAt, x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight / 2;
    const kinds = Object.keys(FX).filter((k) => k !== lastFx), k = kinds[Math.floor(Math.random() * kinds.length)]; lastFx = k;
    FX[k](x, y, emoji);
    if (stars) fxSpawn("fx-plus", x, y, `+${stars} ⭐`, {}, 1400);
  };
  ui.celebrate = (title, emoji = "🎉", sub = "") => {
    ui.confetti();
    const el = document.createElement("div");
    el.className = "celebrate";
    el.innerHTML = `<div class="burst"><div class="big">${emoji}</div><div class="h2" style="margin-top:6px">${U.esc(title)}</div>${sub ? `<div class="muted small" style="margin-top:4px">${U.esc(sub)}</div>` : ""}</div>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2400);
  };

  /* Image → compressed data URL (keeps local storage small) */
  /* Recipe thumbnail: the photo when there is one, else the emoji. A broken photo falls back to the emoji. */
  ui.recipeThumb = (r, cls = "", fallback = "🍽️") => {
    const e = U.esc((r && r.emoji) || fallback);
    return r && r.photo
      ? `<span class="rthumb has-photo ${cls}" data-e="${e}"><img src="${U.esc(r.photo)}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.classList.remove('has-photo');this.parentNode.textContent=this.parentNode.dataset.e"></span>`
      : `<span class="rthumb ${cls}">${e}</span>`;
  };
  ui.readImage = (file, max = 900, q = 0.78) => new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL("image/jpeg", q));
      };
      img.onerror = rej; img.src = fr.result;
    };
    fr.onerror = rej; fr.readAsDataURL(file);
  });

  ui.download = (name, text, type = "application/json") => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* ---------- action delegation: <button data-act="name" data-id="..."> ---------- */
  /* Collapsible sections + scroll boxes (shared by every tab).
     ui.fold(key, head, body, { open, cls, max }) → a card whose header folds it; open/closed is remembered per device.
     Long bodies scroll inside the card (max height) instead of stretching the page. */
  const foldOpen = (key, dflt) => { const v = Store.local("fold_" + key); return v === null || v === undefined ? dflt : !!v; };
  ui.fold = (key, head, body, { open = true, cls = "", max = "" } = {}) => {
    const o = foldOpen(key, open);
    return `<section class="fold ${cls} ${o ? "open" : ""}" data-fold-key="${U.esc(key)}">
      <button type="button" class="fold-h" data-fold aria-expanded="${o}">${head}<span class="fold-chev" aria-hidden="true">›</span></button>
      <div class="fold-b"><div class="scrollbox" data-keep-scroll="${U.esc(key)}" ${max ? `style="--max:${max}"` : ""}>${body}</div></div>
    </section>`;
  };
  ui.scrollbox = (key, body, max = "") => `<div class="scrollbox" data-keep-scroll="${U.esc(key)}" ${max ? `style="--max:${max}"` : ""}>${body}</div>`;
  /* Fold toggles in place (no full re-render), so it's instant and keeps the page where it is */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fold]"); if (!b) return;
    const sec = b.closest("[data-fold-key]"); if (!sec) return;
    e.preventDefault();
    const o = !sec.classList.contains("open");
    sec.classList.toggle("open", o); sec.classList.toggle("anim", o); b.setAttribute("aria-expanded", o);
    Store.local("fold_" + sec.dataset.foldKey, o ? 1 : 0);
  });
  /* Inner scroll positions survive re-renders (checking off a chore doesn't jump the list back to the top) */
  const scrollMem = {};
  ui.saveScrolls = (root) => root.querySelectorAll("[data-keep-scroll]").forEach((el) => { scrollMem[el.dataset.keepScroll] = el.scrollTop; });
  ui.restoreScrolls = (root) => root.querySelectorAll("[data-keep-scroll]").forEach((el) => { const t = scrollMem[el.dataset.keepScroll]; if (t) el.scrollTop = t; });

  H.actions = {};
  H.act = (name, fn) => { H.actions[name] = fn; };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const fn = H.actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-change]");
    if (!el) return;
    const fn = H.actions[el.dataset.change];
    if (fn) fn(el, e);
  });
})();
