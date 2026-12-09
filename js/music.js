/* ==========================================================================
   MUSIC: Spotify remote for the house (Sonos speakers show up as Spotify Connect devices)
   - Sign in once per device (PKCE, no secret). Tokens stay on this device (Store.local), never synced.
   - Now Playing card on Home: artwork, play/pause, skip, volume, speaker picker, family playlists.
   - HomePods/AirPlay can't be picked here (Spotify can't see them); start those on a phone, then
     this card controls whatever is playing on the account.
   The Client ID is public by design (PKCE apps have no secret).
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, ui = H.ui, I = H.icon;
  const CLIENT_ID = "299bcdcf9ad24f28bfa46adbce72e92b";
  const REDIRECT = location.origin + "/";
  const SCOPES = "user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private";
  const API = "https://api.spotify.com/v1";
  const live = () => location.protocol === "https:" && /mcgeefamily2025\.com$/.test(location.hostname);

  /* ---------- tokens (this device only) ---------- */
  const tok = () => Store.local("spotify") || null;
  const setTok = (t) => Store.local("spotify", t);
  const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const rand = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));

  H.musicSignIn = async () => {
    if (!live()) { ui.toast("Spotify sign-in works on hub.mcgeefamily2025.com"); return; }
    const verifier = rand(48), state = rand(12);
    const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    sessionStorage.setItem("sp_pkce", JSON.stringify({ verifier, state, back: location.hash || "#home" }));
    location.href = "https://accounts.spotify.com/authorize?" + new URLSearchParams({ client_id: CLIENT_ID, response_type: "code", redirect_uri: REDIRECT, code_challenge_method: "S256", code_challenge: challenge, scope: SCOPES, state });
  };
  H.musicSignOut = () => { setTok(null); st.now = null; st.devices = []; H.render(); ui.toast("Spotify signed out on this device"); };

  const tokenCall = async (body) => {
    const r = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: CLIENT_ID, ...body }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error_description || j.error || "Spotify sign-in failed");
    const old = tok() || {};
    setTok({ access: j.access_token, refresh: j.refresh_token || old.refresh, exp: Date.now() + (j.expires_in - 60) * 1000 });
  };
  /* Back from Spotify: ?code=…&state=… on the hub's address */
  const finishSignIn = async () => {
    const q = new URLSearchParams(location.search), code = q.get("code"), err = q.get("error");
    if (!code && !err) return;
    const saved = JSON.parse(sessionStorage.getItem("sp_pkce") || "null"); sessionStorage.removeItem("sp_pkce");
    history.replaceState(null, "", location.pathname + ((saved && saved.back) || "#home"));
    if (err) { ui.toast(err === "access_denied" ? "Spotify sign-in was cancelled" : "Spotify: " + err); return; }
    if (!saved || q.get("state") !== saved.state) { ui.toast("Spotify sign-in expired. Try again."); return; }
    try { await tokenCall({ grant_type: "authorization_code", code, redirect_uri: REDIRECT, code_verifier: saved.verifier }); ui.toast("🎵 Spotify connected"); refresh(true); }
    catch (e) { ui.toast(e.message + (/redirect/i.test(e.message) ? " (check the Redirect URI)" : /user/i.test(e.message) ? " (add this account in Spotify → User Management)" : "")); }
  };

  const access = async () => {
    const t = tok(); if (!t) return null;
    if (Date.now() < t.exp) return t.access;
    try { await tokenCall({ grant_type: "refresh_token", refresh_token: t.refresh }); return tok().access; }
    catch (e) { setTok(null); return null; }
  };
  const sp = async (path, { method = "GET", body } = {}) => {
    const a = await access(); if (!a) throw new Error("signin");
    const r = await fetch(API + path, { method, headers: { Authorization: "Bearer " + a, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 204 || r.status === 202) return null;
    const j = await r.json().catch(() => null);
    if (!r.ok) {
      const msg = (j && j.error && j.error.message) || "Spotify error " + r.status;
      throw new Error(r.status === 404 ? "No speaker is active. Pick a speaker first." : r.status === 403 ? (/premium/i.test(msg) ? "Spotify Premium is needed to control music" : "That speaker doesn’t allow this from here") : msg);
    }
    return j;
  };

  /* ---------- state + polling (only while Home is on screen) ---------- */
  const st = { now: null, devices: [], err: "", busy: false, at: 0 };
  const refresh = async (force) => {
    if (!tok() || (st.busy && !force)) return;
    st.busy = true;
    try {
      const [now, dev] = await Promise.all([sp("/me/player?additional_types=episode").catch((e) => { if (e.message === "signin") throw e; return null; }), sp("/me/player/devices").catch(() => ({ devices: [] }))]);
      st.now = now; st.devices = (dev && dev.devices) || []; st.err = ""; st.at = Date.now();
    } catch (e) { st.err = e.message === "signin" ? "" : e.message; }
    st.busy = false;
    paint();
  };
  const paint = () => { const box = document.getElementById("music"); if (box) box.outerHTML = H.musicCard(); };
  setInterval(() => { if (tok() && document.getElementById("music") && !document.hidden && !document.documentElement.classList.contains("is-night")) refresh(); }, 10000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && document.getElementById("music")) refresh(); });

  /* ---------- family playlists (synced like everything else; no secrets) ---------- */
  const playlists = () => (Store.settings().playlists || []);

  /* ---------- the card ---------- */
  const DEV_ICON = { Speaker: "🔊", Computer: "💻", Smartphone: "📱", Tablet: "📱", TV: "📺", AVR: "🔊", CastAudio: "🔊" };
  H.musicCard = () => {
    const t = tok();
    if (!t) return `<section class="card col-12 music" id="music" aria-label="Music">
      <div class="mu-empty"><span class="mu-logo" aria-hidden="true">🎵</span><div class="grow"><div class="h3">Music</div><div class="small muted">Connect Spotify to play to the Sonos speakers and control what’s playing from here.</div></div>
      <button class="btn primary" data-act="musicSignIn">Connect Spotify</button></div></section>`;
    const n = st.now, item = n && n.item, dev = n && n.device, playing = n && n.is_playing;
    const art = item && ((item.album && item.album.images) || item.images || [])[0];
    const sub = item ? (item.artists ? item.artists.map((a) => a.name).join(", ") : (item.show && item.show.name) || "") : "";
    const vol = dev && dev.volume_percent != null && dev.supports_volume !== false ? dev.volume_percent : null;
    const pls = playlists();
    return `<section class="card col-12 music" id="music" aria-label="Music">
      <div class="mu-top">
        <div class="mu-art" style="${art ? `background-image:url('${U.esc(art.url)}')` : ""}">${art ? "" : "🎵"}</div>
        <div class="mu-meta">
          <div class="eyebrow">${dev ? `${DEV_ICON[dev.type] || "🔊"} ${U.esc(dev.name)}` : "Nothing playing"}</div>
          <div class="mu-title">${item ? U.esc(item.name) : "Pick a speaker, then a playlist"}</div>
          <div class="small muted">${U.esc(sub)}</div>
        </div>
        <div class="mu-ctrl">
          <button class="mu-b" data-act="musicCmd" data-c="prev" aria-label="Previous" ${dev ? "" : "disabled"}>⏮</button>
          <button class="mu-b mu-play" data-act="musicCmd" data-c="${playing ? "pause" : "play"}" aria-label="${playing ? "Pause" : "Play"}" ${dev || st.devices.length ? "" : "disabled"}>${playing ? I.pause : I.play}</button>
          <button class="mu-b" data-act="musicCmd" data-c="next" aria-label="Next" ${dev ? "" : "disabled"}>⏭</button>
        </div>
      </div>
      ${vol != null ? `<div class="mu-vol"><span aria-hidden="true">🔈</span><input type="range" min="0" max="100" step="5" value="${vol}" data-change="musicVol" aria-label="Volume"><span aria-hidden="true">🔊</span></div>` : ""}
      <div class="mu-row"><span class="mu-lbl">Speakers</span><div class="mu-chips">${st.devices.length ? st.devices.map((d) => `<button class="mu-chip ${d.is_active ? "on" : ""}" data-act="musicDevice" data-id="${U.esc(d.id)}">${DEV_ICON[d.type] || "🔊"} ${U.esc(d.name)}</button>`).join("") : `<span class="small muted">No speakers found. Open the Sonos or Spotify app once so they wake up.</span>`}<button class="mu-chip ghost" data-act="musicRefresh" aria-label="Refresh speakers">↻</button></div></div>
      <div class="mu-row"><span class="mu-lbl">Playlists</span><div class="mu-chips">${pls.map((p) => `<button class="mu-chip pl" data-act="musicPlaylist" data-uri="${U.esc(p.uri)}">${U.esc(p.emoji || "🎶")} ${U.esc(p.name)}</button>`).join("")}<button class="mu-chip ghost" data-act="musicPickPlaylists">${pls.length ? "Edit" : "+ Add family playlists"}</button></div></div>
      ${st.err ? `<div class="mu-err small">${U.esc(st.err)}</div>` : ""}
      <div class="mu-foot tiny faint">HomePods: start music from your phone, then control it here.</div>
    </section>`;
  };

  /* ---------- actions ---------- */
  const run = async (fn, okMsg) => { try { await fn(); if (okMsg) ui.toast(okMsg); setTimeout(() => refresh(true), 700); } catch (e) { if (e.message === "signin") { H.render(); return; } st.err = e.message; paint(); } };
  const activeId = () => (st.now && st.now.device && st.now.device.id) || (st.devices.find((d) => d.is_active) || {}).id || "";
  H.act("musicSignIn", () => H.musicSignIn());
  H.act("musicSignOut", () => H.musicSignOut());
  H.act("musicRefresh", () => refresh(true));
  H.act("musicCmd", (el) => {
    const c = el.dataset.c;
    if (c === "play" && !activeId() && st.devices[0]) return run(() => sp("/me/player", { method: "PUT", body: { device_ids: [st.devices[0].id], play: true } }));
    const path = { play: ["/me/player/play", "PUT"], pause: ["/me/player/pause", "PUT"], next: ["/me/player/next", "POST"], prev: ["/me/player/previous", "POST"] }[c];
    if (st.now) st.now.is_playing = c === "play" ? true : c === "pause" ? false : st.now.is_playing; paint();
    run(() => sp(path[0], { method: path[1] }));
  });
  H.act("musicDevice", (el) => run(() => sp("/me/player", { method: "PUT", body: { device_ids: [el.dataset.id], play: !!(st.now && st.now.is_playing) } }), "Switched speaker"));
  let volT = null;
  H.act("musicVol", (el) => { clearTimeout(volT); const v = +el.value; volT = setTimeout(() => run(() => sp(`/me/player/volume?volume_percent=${v}`, { method: "PUT" })), 250); });
  H.act("musicPlaylist", (el) => {
    const id = activeId() || (st.devices[0] && st.devices[0].id);
    if (!id) { st.err = "Pick a speaker first."; paint(); return; }
    run(() => sp(`/me/player/play?device_id=${encodeURIComponent(id)}`, { method: "PUT", body: { context_uri: el.dataset.uri } }), "🎶 Playing");
  });
  /* Pick family playlists from the account's own playlists */
  H.act("musicPickPlaylists", async () => {
    let mine = [];
    try { mine = ((await sp("/me/playlists?limit=50")) || {}).items || []; } catch (e) { ui.toast(e.message === "signin" ? "Connect Spotify first" : e.message); return; }
    const chosen = new Set(playlists().map((p) => p.uri));
    const s = ui.sheet({
      title: "Family playlists", eyebrow: "Music",
      body: `<p class="small muted" style="margin-top:0">Pick up to 8 for one-tap buttons on Home. Synced to every device.</p>
        <div class="list mu-pick">${mine.filter(Boolean).map((p) => `<label class="item tap"><input type="checkbox" class="check" value="${U.esc(p.uri)}" data-name="${U.esc(p.name)}" ${chosen.has(p.uri) ? "checked" : ""}><div class="grow"><div class="title">${U.esc(p.name)}</div><div class="small muted">${p.tracks ? p.tracks.total + " songs" : ""}</div></div></label>`).join("") || `<div class="empty">No playlists found on this Spotify account.</div>`}</div>`,
      foot: `<button class="btn ghost" data-act="musicSignOut">Sign out of Spotify</button><div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save</button></div>`,
      onMount: (el) => {
        el.querySelector("[data-save]").onclick = () => {
          const picked = [...el.querySelectorAll(".mu-pick input:checked")].slice(0, 8).map((c) => ({ uri: c.value, name: c.dataset.name, emoji: "🎶" }));
          Store.set({ playlists: picked }); s.close(); paint(); ui.toast(`${U.plural(picked.length, "playlist")} saved`);
        };
      },
    });
  });

  /* Boot: finish a sign-in redirect, then load what's playing */
  setTimeout(() => { finishSignIn().then(() => { if (tok()) refresh(true); }); }, 300);
  H.musicRefresh = refresh;
})();
