/* ==========================================================================
   SETTINGS · KIOSK · Phase-B placeholders
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;

  /* ---------- Settings ---------- */
  H.view("settings", () => {
    const s = Store.settings(), p = L.plan(), sync = H.Sync, me = H.me();
    const statusTxt = { local: ["#8F8577", "Saved on this device only"], connecting: ["#C18A2E", "Connecting…"], syncing: ["#C18A2E", "Syncing…"], live: ["#4F8A5B", "Synced across devices"], signedout: ["#C18A2E", "Signed out"], nofamily: ["#C18A2E", "Signed in. Create or join your family."], offline: ["#B5523F", "Offline. Changes will sync later."], error: ["#B5523F", "Sync error"] }[sync.status] || ["#8F8577", sync.status];
    return `
      <div class="page-head"><div><div class="eyebrow">Settings</div><h1 class="display">Make it yours</h1></div></div>
      <div class="set-grid">
        <section class="card"><div class="card-head"><div class="h2">Family</div><button class="btn sm soft" data-act="newMember">${I.plus} Add</button></div>
          ${H.members().map((m) => `<div class="member-row">${ui.avatar(m, 52)}<div class="grow" style="flex:1"><div class="h3">${U.esc(m.name)}</div><div class="small muted">${U.esc(m.role || "")}${m.birthday ? " · 🎂 " + U.fmtDate(U.parse(m.birthday), { month: "short", day: "numeric" }) : ""}${!m.baby ? " · 👟 " + U.nf(L.stepGoal(m.id)) : ""}</div></div><button class="btn sm" data-act="editMember" data-id="${m.id}">${I.edit} Edit</button></div>`).join("")}
          <div class="field" style="margin:16px 0 0"><span class="lbl">This device belongs to</span>${ui.whoPicker("me", me)}<p class="tiny faint" style="margin:6px 0 0">Pick “Everyone” on the shared iPad. The hub will ask who’s checking off a chore.</p></div>
        </section>

        <section class="card"><div class="card-head"><div class="h2">Home</div></div>
          <form id="sf">
            <div class="field"><label>Family name</label><input class="input" name="familyName" value="${U.esc(s.familyName || "")}"></div>
            <div class="field"><label>Tagline</label><input class="input" name="tagline" value="${U.esc(s.tagline || "")}"></div>
            <div class="row2"><div class="field"><label>Family step goal</label><input class="input" type="number" name="stepGoal" min="1000" step="500" value="${s.stepGoal || 10000}"></div>
              <div class="field"><label>Weather location</label><div style="display:flex;gap:8px"><input class="input" name="loc" value="${U.esc((s.location || {}).name || "")}"><button type="button" class="btn sm" data-act="findLoc">Find</button></div></div></div>
            <div class="field"><span class="lbl">Appearance</span>${ui.textPicker("theme", s.theme || "light", [["light", "☀️ Light"], ["auto", "🌗 Match device"], ["dark", "🌙 Dark"]])}</div>
            <div class="field"><span class="lbl">Anniversaries &amp; special dates</span>
              ${(s.anniversaries || []).map((a, i) => `<div style="display:flex;gap:8px;margin-bottom:8px"><input class="input" data-ann="${i}" data-k="name" value="${U.esc(a.name)}"><input class="input" type="date" data-ann="${i}" data-k="date" value="${a.date}" style="max-width:180px"><button type="button" class="btn sm icon ghost" data-act="rmAnn" data-i="${i}" aria-label="Remove">${I.close}</button></div>`).join("")}
              <button type="button" class="btn sm soft" data-act="addAnn">${I.plus} Add date</button></div>
            <button class="btn primary" type="submit">Save</button>
          </form>
        </section>

        <section class="card"><div class="card-head"><div class="h2">🏡 Levi’s calendar</div>${p ? `<span class="chip" style="background:var(--sage-pale);color:var(--forest)">On</span>` : ""}</div>
          ${p ? `<p class="small muted" style="margin-top:0">Week on, week off with Friday exchanges. Holidays and school breaks switch automatically each year. The wording stays kid-friendly because Levi sees this hub too.</p>
            <div class="list">
              <div class="item"><span style="font-size:22px">🔁</span><div class="grow"><div class="title">Weekly exchange</div><div class="small muted">Fridays at school pickup (${U.fmtHM(p.release || "15:15")}, or ${U.fmtHM((p.school && p.school.weeklyEarly || {}).time || "13:30")} if it’s an early-release day)</div></div><button class="btn sm" data-act="editRotation">Edit</button></div>
              <div class="item"><span style="font-size:22px">🚗</span><div class="grow"><div class="title">School run</div><div class="small muted">${p.schoolRun === false ? "Off" : `Leave ${U.fmtHM(p.leave || "07:00")} · drop-off ${U.fmtHM(p.dropoff || "08:00")} · pickup ${U.fmtHM(p.release || "15:15")} · Wednesdays ${U.fmtHM((p.school && p.school.weeklyEarly || {}).time || "13:30")} · ${p.drive || 45} min drive`}</div></div><button class="btn sm" data-act="editRotation">Edit</button></div>
              <div class="item"><span style="font-size:22px">🎒</span><div class="grow"><div class="title">School calendar</div><div class="small muted">${(p.school && p.school.years || []).map((y) => y.label).join(", ") || "Not added"} · break dates for ${Object.keys(p.breaks || {}).join(", ")}</div></div><button class="btn sm" data-act="editBreaks">Edit</button></div>
              <div class="item"><span style="font-size:22px">✨</span><div class="grow"><div class="title">Special plans</div><div class="small muted">${(p.swaps || []).length + (p.explicit ? 1 : 0)} agreed change${(p.swaps || []).length + (p.explicit ? 1 : 0) === 1 ? "" : "s"}. Use for trade weekends or trips both parents agreed to.</div></div><button class="btn sm" data-act="newSwap">${I.plus} Add</button></div>
            </div>
            ${(p.swaps || []).map((sw) => `<div class="item"><span style="font-size:22px">${sw.emoji || "✨"}</span><div class="grow"><div class="title">${U.esc(sw.name)}</div><div class="small muted">${L.sideLabel(sw.side)} · ${sw.s.replace("T", " ")} → ${sw.e.replace("T", " ")}</div></div><button class="btn sm icon ghost" data-act="rmSwap" data-id="${sw.id}" aria-label="Remove">${I.trash}</button></div>`).join("")}
            <div class="item"><span style="font-size:22px">🔒</span><div class="grow"><div class="title">Always on</div><div class="small muted">Levi’s weeks always show on Home, the calendar and Kiosk. They can’t be turned off or deleted by accident.</div></div></div>`
            : `<div class="empty">Levi’s calendar isn’t loaded on this device. Connect sync to bring it in from the family database.</div>`}
        </section>

        <section class="card"><div class="card-head"><div class="h2">${I.sync.replace("<svg", '<svg width="22" height="22"')} Sync &amp; sign-in</div></div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><span class="status-dot" style="background:${statusTxt[0]}"></span><b>${statusTxt[1]}</b>${sync.detail ? `<span class="small faint">· ${U.esc(sync.detail)}</span>` : ""}</div>
          ${syncPanel()}
        </section>

        <section class="card"><div class="card-head"><div class="h2">Backup &amp; data</div></div>
          <p class="small muted" style="margin-top:0">${Object.values(Store.recs).filter((r) => !r.deleted).length} records on this device · ${H.sampleCount()} sample items</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px">
            <button class="btn" data-act="exportData">${I.download} Download backup</button>
            <label class="btn">${I.upload} Restore backup<input type="file" accept="application/json,.json" hidden data-change="importData"></label>
            <button class="btn" data-act="clearSamples" ${H.sampleCount() ? "" : "disabled"}>Clear sample content</button>
            <button class="btn danger" data-act="resetAll">Reset this device</button>
          </div>
          <p class="tiny faint" style="margin:12px 0 0">Backups include everything: calendar, meals, chores, goals and Levi’s schedule. Keep them somewhere private, like iCloud Drive.</p>
        </section>

        <section class="card"><div class="card-head"><div class="h2">On the iPad</div></div>
          <ol class="small" style="margin:0;padding-left:18px;line-height:1.8">
            <li>Open the hub in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</li>
            <li>Settings → Display &amp; Brightness → Auto-Lock → <b>Never</b> (while plugged in).</li>
            <li>Turn on <b>Kiosk</b> from the sidebar for the always-on family view.</li>
            <li>Optional: Settings → Accessibility → <b>Guided Access</b> keeps little hands inside the hub.</li>
          </ol>
          <button class="btn soft" data-act="notify" style="margin-top:12px">${I.bell} Turn on reminders</button>
        </section>
      </div>
      <p style="text-align:center;margin-top:28px" class="tiny faint">${H.wordmark().replace('display:flex', 'display:inline-flex')}<br>McGee Family Hub · Phase A</p>`;
  });
  H.views.settings.after = (root) => {
    const f = root.querySelector("#sf");
    f.onsubmit = (e) => {
      e.preventDefault();
      const d = ui.formData(f), s = Store.settings();
      const anns = (s.anniversaries || []).map((a, i) => ({ ...a, name: f.querySelector(`[data-ann="${i}"][data-k=name]`).value, date: f.querySelector(`[data-ann="${i}"][data-k=date]`).value }));
      Store.set({ familyName: d.familyName, tagline: d.tagline, stepGoal: Math.max(1000, +d.stepGoal || 10000), theme: d.theme, anniversaries: anns });
      document.documentElement.dataset.theme = d.theme;
      ui.toast("Settings saved");
    };
    const me = root.querySelector('input[name="me"]');
    if (me) me.addEventListener("change", () => { Store.local("me", me.value || "family"); ui.toast(`This device: ${(H.member(me.value) || {}).name || "Everyone"}`); });
  };
  H.act("addAnn", () => { const s = Store.settings(); Store.set({ anniversaries: [...(s.anniversaries || []), { name: "Special day", date: U.iso(U.today()), emoji: "💛" }] }); });
  H.act("rmAnn", (el) => { const s = Store.settings(); Store.set({ anniversaries: (s.anniversaries || []).filter((_, i) => i !== +el.dataset.i) }); });
  H.act("findLoc", async (el) => {
    const q = el.closest("form").loc.value.trim(); if (!q) return;
    try {
      const res = await L.geocode(q);
      if (!res.length) { ui.toast("No match. Try “City, State”."); return; }
      const s = ui.sheet({ title: "Pick your town", body: `<div class="list">${res.map((r, i) => `<div class="item tap" data-i="${i}">${I.pin}<div class="grow"><div class="title">${U.esc(r.name)}</div></div></div>`).join("")}</div>`,
        onMount: (e2) => e2.querySelectorAll("[data-i]").forEach((n) => (n.onclick = () => { Store.set({ location: res[+n.dataset.i] }); Store.local("weather", null); s.close(); ui.toast("Weather location updated"); })) });
    } catch (e) { ui.toast("Couldn’t search right now (offline?)"); }
  });
  H.act("leviToggle", (el) => Store.patch("levi-plan", { enabled: el.checked }));

  /* Member form */
  const COLORS = ["#4E7A93", "#C07A68", "#D5A13A", "#A98BB8", "#3E5E4A", "#7FA6B8", "#B9785A", "#4F8A5B", "#8A6FB0", "#B5523F"];
  const memberForm = (m = {}) => ui.sheet({
    title: m.id ? `Edit ${m.name}` : "Add a family member",
    body: `<form id="mf"><div style="display:flex;align-items:center;gap:16px;margin-bottom:16px"><span id="mav">${ui.avatar(Object.assign({ color: "#3E5E4A", emoji: "🙂", name: "?" }, m), 80)}</span><label class="btn sm">${I.upload} Photo<input type="file" accept="image/*" hidden id="mphoto"></label>${m.photo ? `<button type="button" class="btn sm ghost" id="mclear">Remove photo</button>` : ""}</div>
      <input type="hidden" name="photo" value="${U.esc(m.photo || "")}">
      <div class="row2"><div class="field"><label>Name</label><input class="input" name="name" required value="${U.esc(m.name || "")}"></div><div class="field"><label>Role</label><input class="input" name="role" value="${U.esc(m.role || "")}" placeholder="Dad, Mom, Big brother…"></div></div>
      <div class="row2"><div class="field"><label>Birthday</label><input class="input" type="date" name="birthday" value="${m.birthday || ""}"></div><div class="field"><label>Daily step goal</label><input class="input" type="number" name="stepGoal" min="0" step="500" value="${m.stepGoal || ""}" placeholder="${Store.settings().stepGoal || 10000} (family)"></div></div>
      <div class="field"><span class="lbl">Color</span>${ui.swatches("color", m.color || COLORS[0], COLORS)}</div>
      <div class="field"><span class="lbl">Avatar emoji</span>${ui.emojiPicker("emoji", m.emoji || "🙂", ["🧔", "👩", "🧒", "👧", "👶", "👦", "👨", "👵", "👴", "🐕", "🙂", "⭐"])}</div>
      <div class="row2"><label class="item" style="cursor:pointer"><input type="checkbox" class="check" name="kid" ${m.kid ? "checked" : ""}><div class="grow">Kid board &amp; stars</div></label><label class="item" style="cursor:pointer"><input type="checkbox" class="check" name="baby" ${m.baby ? "checked" : ""}><div class="grow">Baby (no chores)</div></label></div></form>`,
    foot: `${m.id ? `<button class="btn danger" data-del>${I.trash}</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save</button></div>`,
    onMount: (el, s) => {
      const f = el.querySelector("#mf");
      el.querySelector("#mphoto").onchange = async (e) => { const file = e.target.files[0]; if (!file) return; f.photo.value = await ui.readImage(file, 400, 0.82); el.querySelector("#mav").innerHTML = ui.avatar({ ...m, photo: f.photo.value, color: f.color.value }, 80); };
      const c = el.querySelector("#mclear"); if (c) c.onclick = () => { f.photo.value = ""; el.querySelector("#mav").innerHTML = ui.avatar({ ...m, photo: "", color: f.color.value }, 80); };
      el.querySelector("[data-save]").onclick = () => {
        if (!f.reportValidity()) return;
        const d = ui.formData(f);
        Store.put("member", Object.assign({}, m, { id: m.id || d.name.toLowerCase().replace(/[^a-z0-9]+/g, "") || undefined, name: d.name, role: d.role, birthday: d.birthday, stepGoal: +d.stepGoal || null, color: d.color, emoji: d.emoji, photo: d.photo, kid: f.kid.checked, baby: f.baby.checked, order: m.order ?? H.members().length + 1 }));
        s.close(); ui.toast("Saved");
      };
      const del = el.querySelector("[data-del]");
      if (del) del.onclick = async () => { if (!(await ui.confirm(`Remove ${m.name} from the hub?`, { detail: "Their chores and events stay, but won’t be assigned to anyone." }))) return; s.close(); ui.softDelete(m.id, `${m.name} removed`); };
    },
  });
  H.act("newMember", () => memberForm({}));
  H.act("editMember", (el) => memberForm(Store.get(el.dataset.id)));

  /* Levi plan editors */
  H.act("editRotation", () => {
    const p = L.plan(), we = (p.school && p.school.weeklyEarly) || { dow: 3, time: "13:30" };
    ui.sheet({
      title: "School run & exchanges", body: `<form id="rf">
        <div class="row2"><div class="field"><label>Leave the house</label><input class="input" type="time" name="leave" value="${p.leave || "07:00"}"></div><div class="field"><label>School drop-off</label><input class="input" type="time" name="dropoff" value="${p.dropoff || "08:00"}"></div></div>
        <div class="row2"><div class="field"><label>School pickup</label><input class="input" type="time" name="release" value="${p.release || "15:15"}"></div><div class="field"><label>Wednesday early release</label><input class="input" type="time" name="early" value="${we.time}"></div></div>
        <div class="row2"><div class="field"><label>Drive time (minutes)</label><input class="input" type="number" name="drive" min="0" max="180" value="${p.drive || 45}"></div><div class="field"><label>A Friday Levi comes home</label><input class="input" type="date" name="anchor" value="${p.rotation.anchor.slice(0, 10)}"></div></div>
        <div class="field"><span class="lbl">Drop-off</span>${ui.whoPicker("dropBy", p.dropBy || "brittney", { includeFamily: false })}</div>
        <div class="field"><span class="lbl">Pickup</span>${ui.whoPicker("pickBy", p.pickBy || "brittney", { includeFamily: false })}</div>
        <label class="item" style="cursor:pointer"><input type="checkbox" class="check" name="schoolRun" ${p.schoolRun === false ? "" : "checked"}><div class="grow"><div class="title">Show drop-off &amp; pickup on the calendar</div><div class="small muted">Only on school days Levi is with us</div></div></label>
        <p class="small faint">Exchanges happen at Friday pickup. Holidays and breaks take over automatically.</p></form>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-save>Save</button></div>`,
      onMount: (el, s) => el.querySelector("[data-save]").onclick = () => {
        const f = el.querySelector("#rf"), d = ui.formData(f);
        Store.patch("levi-plan", { rotation: { anchor: `${d.anchor}T${d.release}`, anchorSide: "home" }, release: d.release, dropoff: d.dropoff, leave: d.leave, drive: +d.drive || 0, dropBy: d.dropBy || "brittney", pickBy: d.pickBy || "brittney", schoolRun: f.schoolRun.checked, school: Object.assign({}, p.school, { weeklyEarly: { dow: 3, time: d.early } }) });
        s.close(); ui.toast("School run saved");
      },
    });
  });
  H.act("editBreaks", () => {
    const p = L.plan(), b = p.breaks || {}, years = [...new Set([...Object.keys(b).map(Number), U.today().getFullYear(), U.today().getFullYear() + 1])].sort();
    const row = (y, k, label) => { const v = (b[y] || {})[k] || ["", ""]; return `<div class="row2" style="align-items:end"><div class="field"><label>${label} ${y}: last school day</label><input class="input" type="date" data-y="${y}" data-k="${k}" data-i="0" value="${v[0] || ""}"></div><div class="field"><label>School resumes</label><input class="input" type="date" data-y="${y}" data-k="${k}" data-i="1" value="${v[1] || ""}"></div></div>`; };
    ui.sheet({
      title: "School breaks", wide: true, body: `<p class="small muted" style="margin-top:0">For each break, enter the last day of school before it and the day school starts again. Holidays switch between homes automatically on even and odd years.</p>${years.map((y) => `<div class="eyebrow" style="margin:14px 0 6px">${y}</div>${row(y, "spring", "🌷 Spring")}${row(y, "fall", "🍂 Fall")}${row(y, "winter", "❄️ Winter")}`).join("")}`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-save>Save</button></div>`,
      onMount: (el, s) => el.querySelector("[data-save]").onclick = () => {
        const nb = {};
        ui.$$("[data-y]", el).forEach((i) => { const y = i.dataset.y, k = i.dataset.k; nb[y] = nb[y] || {}; nb[y][k] = nb[y][k] || ["", ""]; nb[y][k][+i.dataset.i] = i.value; });
        Object.values(nb).forEach((o) => Object.keys(o).forEach((k) => { if (!o[k][0] || !o[k][1]) delete o[k]; }));
        Store.patch("levi-plan", { breaks: nb }); s.close(); ui.toast("Break dates saved");
      },
    });
  });
  H.act("newSwap", () => {
    ui.sheet({
      title: "Special plan", body: `<form id="swf"><p class="small muted" style="margin-top:0">Use this for changes both parents agreed to, like a trade weekend or a trip. It replaces the normal schedule for those dates.</p>
        <div class="field"><label>Name</label><input class="input" name="name" required placeholder="Camping trip with us"></div>
        <div class="field"><span class="lbl">Levi will be</span>${ui.textPicker("side", "home", [["home", "🏡 Home with us"], ["dad", "🚙 At Dad’s"]])}</div>
        <div class="row2"><div class="field"><label>Starts</label><input class="input" type="datetime-local" name="s" required></div><div class="field"><label>Ends</label><input class="input" type="datetime-local" name="e" required></div></div></form>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-save>Add</button></div>`,
      onMount: (el, s) => el.querySelector("[data-save]").onclick = () => { const f = el.querySelector("#swf"); if (!f.reportValidity()) return; const d = ui.formData(f); if (d.e <= d.s) { ui.toast("End must be after start"); return; } const p = L.plan(); Store.patch("levi-plan", { swaps: [...(p.swaps || []), { id: U.uid(), name: d.name, side: d.side, s: d.s.slice(0, 16), e: d.e.slice(0, 16), emoji: "✨" }] }); s.close(); ui.toast("Special plan added"); },
    });
  });
  H.act("rmSwap", async (el) => { if (!(await ui.confirm("Remove this special plan?"))) return; const p = L.plan(); Store.patch("levi-plan", { swaps: (p.swaps || []).filter((x) => x.id !== el.dataset.id) }); });

  /* Sync panel */
  const syncPanel = () => {
    const S = H.Sync, c = Store.local("supabase") || {};
    if (!S.configured()) return `<p class="small muted" style="margin-top:0">Right now everything saves on this device. Connect a free Supabase project to sync the iPad and both phones, with sign-in so only family can see it. The setup guide is in <b>hub/SETUP.md</b>.</p>
      <form id="sbf"><div class="field"><label>Project URL</label><input class="input" name="url" placeholder="https://xxxx.supabase.co" value="${U.esc(c.url || "")}"></div>
      <div class="field"><label>Public (anon) key</label><input class="input" name="key" placeholder="eyJhbGci…" value="${U.esc(c.key || "")}"></div>
      <button class="btn primary" data-act="saveSupabase">Connect</button></form>`;
    if (S.status === "signedout" || S.status === "connecting") return `<form id="sif" onsubmit="return false">
      <p class="small muted" style="margin-top:0">Sign in so this device shares the hub with the family. First time? Pick a password and it creates your account.</p>
      <div class="field"><label>Email</label><input class="input" type="email" name="email" required autocomplete="username" placeholder="you@icloud.com" value="${U.esc(Store.local("email") || "")}"></div>
      <div class="field"><label>Password</label><input class="input" type="password" name="password" required minlength="8" autocomplete="current-password" placeholder="At least 8 characters"></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" data-act="pwSignIn">Sign in</button></div></form>`;
    if (S.status === "nofamily") return `<p class="small muted" style="margin-top:0">Signed in as ${U.esc(S.user && S.user.email)}. Is this the first device?</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" data-act="createFamily">Create our family (uploads this device)</button></div>
      <div class="field" style="margin-top:14px"><label>Or join with an invite code</label><div style="display:flex;gap:8px"><input class="input" id="joinCode" placeholder="ABC-123"><button class="btn" data-act="joinFamily">Join</button></div></div>
      <button class="link" data-act="signOut">Sign out</button>`;
    return `<p class="small muted" style="margin-top:0">Signed in as <b>${U.esc(S.user ? S.user.email : "")}</b>. Changes show up on every family device within a second or two.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" data-act="inviteCode">${I.plus} Invite a family member</button><button class="btn" data-act="syncNow">${I.sync} Sync now</button><button class="btn ghost" data-act="signOut">Sign out</button></div>`;
  };
  const refreshOnSync = () => { if (location.hash.startsWith("#settings")) H.render(); };
  document.addEventListener("hub:sync", refreshOnSync);
  H.act("saveSupabase", (el) => { const f = el.closest("form"), d = ui.formData(f); if (!/^https:\/\/.+\.supabase\.co\/?$/.test(d.url) || d.key.length < 40) { ui.toast("Check the URL and key"); return; } Store.local("supabase", { url: d.url.replace(/\/$/, ""), key: d.key }); H.Sync.init(); });
  H.act("forgetSupabase", async () => { if (!(await ui.confirm("Disconnect sync on this device?", { ok: "Disconnect", detail: "Your data stays on this device." }))) return; await H.Sync.signOut().catch(() => {}); Store.local("supabase", null); H.Sync.client = null; H.Sync.setStatus("local"); });
  H.act("pwSignIn", async (el) => { const f = el.closest("form"); if (!f.email.reportValidity() || !f.password.reportValidity()) return; const email = f.email.value.trim(); Store.local("email", email); el.disabled = true; try { const r = await H.Sync.passwordIn(email, f.password.value); ui.toast(r === "confirm" ? "Account created. Open the confirmation email from Supabase, then sign in here again." : "Signed in"); } catch (e) { ui.toast(e.message); } finally { el.disabled = false; } });
  H.act("verifyCode", async (el) => { const f = el.closest("form"); try { await H.Sync.verify(f.email.value.trim(), f.code.value.trim()); ui.toast("Signed in"); } catch (e) { ui.toast(e.message); } });
  H.act("createFamily", async () => { try { await H.Sync.createFamily(Store.settings().familyName || "Our family"); ui.celebrate("Your family hub is live!", "☁️", "Invite Brittney from Settings."); } catch (e) { ui.toast(e.message); } });
  H.act("joinFamily", async () => { const code = (ui.$("#joinCode") || {}).value; if (!code) return; try { await H.Sync.join(code.trim()); ui.celebrate("Joined the family!", "🏡"); } catch (e) { ui.toast(e.message); } });
  H.act("inviteCode", async () => { try { const code = await H.Sync.invite(); ui.sheet({ title: "Invite code", body: `<p class="muted">On the other device, open the hub, go to Settings, sign in with email, then enter:</p><div style="font:700 44px var(--round);text-align:center;letter-spacing:.12em;margin:18px 0">${U.esc(code)}</div><p class="tiny faint" style="text-align:center">Works once and expires in 7 days.</p>` }); } catch (e) { ui.toast(e.message); } });
  H.act("syncNow", async () => { try { await H.Sync.start(); ui.toast("Up to date"); } catch (e) { ui.toast(e.message); } });
  H.act("signOut", () => H.Sync.signOut());

  /* Backup */
  H.act("exportData", () => { ui.download(`mcgee-hub-backup-${U.iso(U.today())}.json`, JSON.stringify(Store.exportAll(), null, 1)); ui.toast("Backup downloaded"); });
  H.act("importData", async (el) => {
    const file = el.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!(await ui.confirm(`Restore ${data.records ? data.records.length : 0} records?`, { ok: "Restore", danger: false, detail: "Matching items are replaced. Everything else stays." }))) return;
      const keepLevi = Store.recs["levi-plan"];
      const n = Store.importAll(data);
      if (!Store.get("levi-plan") && keepLevi) Store.recs["levi-plan"] = keepLevi;
      H.protectLevi && H.protectLevi(); ui.toast(`Restored ${n} records`);
    } catch (e) { ui.toast("That file couldn’t be read: " + e.message); }
    el.value = "";
  });
  H.act("resetAll", async () => {
    if (!(await ui.confirm("Erase everything on this device?", { ok: "Erase", detail: "Download a backup first. If sync is on, your family data stays in the cloud and comes back when you sign in." }))) return;
    const keep = Store.recs["levi-plan"]; Store.wipe(); if (keep) { Store.recs["levi-plan"] = keep; Store.save(); } location.reload();
  });
  H.act("notify", async () => {
    if (!("Notification" in window)) { ui.toast("Add the hub to your Home Screen first, then try again"); return; }
    const p = await Notification.requestPermission();
    if (p === "granted") { H.reminders.schedule(); ui.toast("Reminders on while the hub is open"); } else ui.toast("Reminders are off");
  });

  /* ---------- Kiosk ---------- */
  H.act("kiosk", () => {
    const k = document.createElement("div");
    k.className = "kiosk"; k.setAttribute("role", "dialog"); k.setAttribute("aria-label", "Family kiosk");
    let who = "all";
    const draw = () => {
      const now = new Date(), today = U.today(), iso = U.iso(today);
      const chores = L.todayChores(today).filter((c) => who === "all" || c.who === who || c.who === "family");
      const done = chores.filter((c) => L.doneRec(c, today)).length;
      const evs = L.eventsIn(iso, U.iso(U.addDays(today, 1)));
      const meals = L.planFor(iso), side = L.sideNow(), next = L.nextHandoff();
      k.innerHTML = `
        <button class="btn exit" data-x>${I.close} Exit kiosk</button>
        <div class="k-left">
          <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:20px;flex-wrap:wrap">
            <div><div class="eyebrow">${U.fmtDate(now, { weekday: "long", month: "long", day: "numeric" })}</div><div class="clock num">${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</div><div class="h2" style="margin-top:6px">${L.greeting()}, McGees 🌿</div></div>
            <div id="kwx" style="text-align:right"></div>
          </div>
          <section class="hero" style="min-height:0"><div class="slides"></div>
            <div class="hero-in"><div class="greet" style="font-size:30px">${U.esc(L.cheer(today))}</div>
            ${side ? `<div class="say">${L.sideEmoji(side)} ${side === "home" ? "Levi is home with us" : "Levi is at Dad’s"}${next ? ` · ${next.to === "home" ? "comes home" : "goes to Dad’s"} ${U.relDay(next.at).toLowerCase()} ${U.fmtTime(next.at)}` : ""}</div>` : ""}</div></section>
        </div>
        <div class="k-right">
          <div class="card" style="padding:16px"><div class="h3" style="margin-bottom:10px">Today &amp; tomorrow</div>
            ${evs.length ? evs.slice(0, 5).map((e) => `<div style="display:flex;gap:10px;align-items:center;padding:6px 0"><span class="av" style="--c:${L.eventColor(e)};--s:34px">${e.emoji || "•"}</span><div style="flex:1;min-width:0"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${U.esc(e.title)}</div><div class="small muted">${e.occ === iso ? "Today" : "Tomorrow"}${e.start && !e.allDay ? " · " + U.fmtHM(e.start) : ""}</div></div></div>`).join("") : `<div class="muted">Nothing planned. Enjoy the day!</div>`}
            <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">${["breakfast", "lunch", "dinner"].map((sl) => { const p = meals.find((m) => m.slot === sl), r = p && Store.get(p.recipe); return `<span class="chip" style="font-size:14px;padding:8px 12px">${r ? r.emoji + " " + U.esc(r.name) : "—"}</span>`; }).join("")}</div></div>
          <div class="who"><button class="${who === "all" ? "on" : ""}" style="--c:var(--forest)" data-who="all"><span class="av" style="--c:var(--forest);--s:44px">🏡</span>Everyone</button>${H.members().filter((m) => !m.baby).map((m) => `<button class="${who === m.id ? "on" : ""}" style="--c:${m.color}" data-who="${m.id}">${ui.avatar(m, 44)}${U.esc(m.name)}</button>`).join("")}</div>
          <div class="card scroll" style="padding:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div class="h3">Chores · ${done}/${chores.length}</div><div class="bar" style="width:40%"><i style="width:${chores.length ? (done / chores.length) * 100 : 0}%"></i></div></div>
            ${chores.map((c) => { const d = L.doneRec(c, today), m = H.member(c.who); return `<button class="shop-item ${d ? "got" : ""}" style="min-height:72px;font-size:20px" data-chore="${c.id}"><input type="checkbox" class="check" ${d ? "checked" : ""} tabindex="-1" aria-hidden="true" style="--c:${m ? m.color : "#3E5E4A"};width:44px;height:44px"><span style="font-size:28px">${c.emoji || ""}</span><div style="flex:1"><div class="t">${U.esc(c.title)}</div><div class="sub">${d ? `✓ ${U.esc((H.member(d.by) || {}).name || "")}` : U.esc((m || {}).name || "")}</div></div>${ui.avatar(m, 36)}</button>`; }).join("") || `<div class="empty">All done! 🎉</div>`}
          </div>
        </div>`;
      H.Slides.mount(k);
      L.weather().then((w) => { const el = k.querySelector("#kwx"); if (el) el.innerHTML = `<div style="font-size:54px;line-height:1">${L.wmo(w.current.weather_code)[1]}</div><div style="font:300 44px var(--round)" class="num">${Math.round(w.current.temperature_2m)}°</div><div class="small muted">${U.esc(w.locName)}</div>`; }).catch(() => {});
    };
    k.addEventListener("click", async (e) => {
      if (e.target.closest("[data-x]")) { k.remove(); H.kioskTick = null; try { document.exitFullscreen && document.fullscreenElement && document.exitFullscreen(); } catch (_) {} H.render(); return; }
      const w = e.target.closest("[data-who]"); if (w) { who = w.dataset.who; draw(); return; }
      const c = e.target.closest("[data-chore]"); if (c) { await H.toggleChore(c.dataset.chore, { by: who !== "all" ? who : undefined }); setTimeout(draw, 50); }
    });
    H.kioskTick = () => document.contains(k) && !document.querySelector(".scrim") && draw();
    draw(); document.body.appendChild(k);
    try { k.requestFullscreen && k.requestFullscreen().catch(() => {}); } catch (_) {}
    try { navigator.wakeLock && navigator.wakeLock.request("screen").catch(() => {}); } catch (_) {}
  });

  /* ---------- Phase B/C placeholders (nav items are disabled; routes stay safe) ---------- */
  ["routines", "memories"].filter((v) => !H.views[v]).forEach((v) => H.view(v, () => `<div class="card empty" style="padding:60px"><div class="art">🌱</div><div class="h2">Coming in the next phase</div><p class="muted">This section is part of Phase ${v === "memories" ? "C" : "B"}.</p><a class="btn" href="#home">Back home</a></div>`));
})();
