/* ==========================================================================
   MOM & DAD — PIN-protected parent corner for Levi's emotional check-ins,
   love notes & letters, check-in questions, rewards, and extra stars.
   No PIN is ever stored in public code; parents set their own 4-digit PIN
   on first open and a salted SHA-256 hash is synced in Store.settings().
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;
  const KID = "levi";
  const st = { unlocked: false, buf: "", confirmBuf: "", step: "enter", err: "" };

  /* Auto-lock whenever leaving #parents so the shared iPad stays private */
  addEventListener("hashchange", () => {
    if (!/^#parents(\/|$)/.test(location.hash)) { st.unlocked = false; st.buf = ""; st.confirmBuf = ""; st.step = "enter"; st.err = ""; }
  });

  /* Salted SHA-256 (with deterministic fallback if crypto.subtle is unavailable) */
  const hashPin = async (pin, salt) => {
    const text = salt + ":" + pin;
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "f_" + (h >>> 0).toString(16);
  };

  /* ---------- PIN Pad UI ---------- */
  const pinScreen = () => {
    const hasPin = !!Store.settings().parentPinHash;
    const title = !hasPin
      ? (st.step === "confirm" ? "Confirm your 4-digit PIN" : "Create a Mom & Dad PIN")
      : (st.step === "change_old" ? "Enter current PIN" : st.step === "change_new" ? "Enter new 4-digit PIN" : st.step === "change_confirm" ? "Confirm new 4-digit PIN" : "Mom & Dad");
    const sub = !hasPin
      ? (st.step === "confirm" ? "Enter the same 4 digits again." : "Pick a 4-digit PIN to keep Levi’s rewards, notes, and feelings private.")
      : "Enter your 4-digit PIN to unlock.";
    const dots = Array.from({ length: 4 }, (_, i) => `<span class="pin-dot ${i < st.buf.length ? "on" : ""}"></span>`).join("");
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];
    return `<div class="pin-wrap">
      <div class="card pin-card">
        <div class="pin-ico">🔒</div>
        <h1 class="h1" style="margin:6px 0 4px">${title}</h1>
        <p class="small muted" style="margin:0 0 18px">${sub}</p>
        <div class="pin-dots" aria-label="${st.buf.length} of 4 digits entered">${dots}</div>
        ${st.err ? `<div class="pin-err">${U.esc(st.err)}</div>` : `<div class="pin-err"></div>`}
        <div class="pin-pad">${keys.map((k) => `<button type="button" class="pin-key ${k === "C" || k === "⌫" ? "fn" : ""}" data-act="pinKey" data-k="${k}">${k}</button>`).join("")}</div>
      </div>
    </div>`;
  };

  H.act("pinKey", async (el) => {
    const k = el.dataset.k;
    st.err = "";
    if (k === "C") { st.buf = ""; H.render(); return; }
    if (k === "⌫") { st.buf = st.buf.slice(0, -1); H.render(); return; }
    if (st.buf.length >= 4) return;
    st.buf += k;
    if (st.buf.length < 4) { H.render(); return; }

    const s = Store.settings();
    if (!s.parentPinHash || st.step === "change_new" || st.step === "confirm" || st.step === "change_confirm") {
      if (st.step === "enter" || st.step === "change_new") {
        st.confirmBuf = st.buf;
        st.buf = "";
        st.step = st.step === "change_new" ? "change_confirm" : "confirm";
        H.render();
        return;
      }
      if (st.buf !== st.confirmBuf) {
        st.err = "Those PINs didn’t match. Try again.";
        st.buf = ""; st.confirmBuf = "";
        st.step = s.parentPinHash ? "change_new" : "enter";
        H.render();
        return;
      }
      const salt = U.uid() + Date.now().toString(36);
      const hash = await hashPin(st.buf, salt);
      Store.put("settings", Object.assign({}, s, { parentPinSalt: salt, parentPinHash: hash }));
      st.buf = ""; st.confirmBuf = ""; st.step = "enter"; st.unlocked = true;
      ui.toast("Mom & Dad PIN saved 🔒");
      H.render();
      return;
    }

    const hash = await hashPin(st.buf, s.parentPinSalt || "");
    if (hash === s.parentPinHash) {
      st.buf = "";
      if (st.step === "change_old") { st.step = "change_new"; H.render(); return; }
      st.unlocked = true;
      H.render();
    } else {
      st.err = "Wrong PIN. Try again.";
      st.buf = "";
      H.render();
    }
  });

  H.act("parentLock", () => { st.unlocked = false; st.buf = ""; st.step = "enter"; H.render(); });
  H.act("parentChangePin", () => { st.unlocked = false; st.buf = ""; st.confirmBuf = ""; st.step = "change_old"; st.err = ""; H.render(); });

  /* ---------- Moods & Check-Ins ---------- */
  /* Collapsible sections + "Show all" lists so long feedback history never takes over the page */
  const expState = () => Store.local("parentsExpand") || {};
  const isOpen = (k) => !!expState()[k];
  const isCollapsed = (k) => !!expState()["sec_" + k];
  const cap = (k, arr, n = 3) => (isOpen(k) ? arr : arr.slice(0, n));
  const more = (k, total, n = 3) => (total > n ? `<button type="button" class="pt-more" data-act="parentToggle" data-k="${k}">${isOpen(k) ? "Show less ▴" : `Show all ${total} ▾`}</button>` : "");
  const secBtn = (k) => `<button type="button" class="pt-sec" data-act="parentToggle" data-k="sec_${k}" aria-label="${isCollapsed(k) ? "Expand" : "Collapse"} section" aria-expanded="${!isCollapsed(k)}">${isCollapsed(k) ? "▸" : "▾"}</button>`;
  const secBody = (k, html) => (isCollapsed(k) ? "" : html);
  H.act("parentToggle", (el) => { const s = expState(); s[el.dataset.k] = !s[el.dataset.k]; Store.local("parentsExpand", s); H.render(); });
  const MOOD_META = {
    happy: ["😄", "Happy"], excited: ["🤩", "Excited"], calm: ["😌", "Calm"], tired: ["😴", "Tired"],
    sad: ["😢", "Sad"], worried: ["😟", "Worried"], mad: ["😠", "Mad"], silly: ["🤪", "Silly"],
  };
  const moodsSection = () => {
    const cut = Date.now() - 14 * 864e5;
    const list = Store.all("mood", (x) => x.who === KID && x.at >= cut).sort((a, b) => b.at - a.at).slice(0, 20);
    const urgent = list.filter((x) => (x.hug || x.talk || x.mood === "sad" || x.mood === "worried" || x.mood === "mad") && !x.seen);
    return `<section class="card">
      <div class="card-head">
        <div><div class="eyebrow">Emotional Check-In</div><div class="h2">💛 How Levi Is Feeling</div></div>
        <div class="r"><span class="chip">${list.length} in last 14 days</span>${secBtn("moods")}</div>
      </div>
      ${urgent.length ? `<div class="gbanner warn" style="margin-bottom:14px"><span class="gb-i">🤗</span><div class="grow">
        <div class="gb-h">Levi shared a big feeling${urgent.some((x) => x.hug || x.talk) ? " & asked for you" : ""}</div>
        <div class="small muted">${urgent.map((x) => {
          const m = MOOD_META[x.mood] || ["💛", x.mood];
          const req = [x.hug && "asked for a hug 🤗", x.talk && "wants to talk 💬"].filter(Boolean).join(" & ");
          return `${m[0]} ${m[1]}${x.why ? ` (${U.esc(x.why)})` : ""}${req ? ` · <b>${req}</b>` : ""}`;
        }).join(" · ")}</div>
      </div><button class="btn sm primary" data-act="parentMoodSeenAll">Got it ✓</button></div>` : ""}
      ${secBody("moods", `<div class="list">${list.length ? cap("moods", list).map((x) => {
        const m = MOOD_META[x.mood] || ["💛", x.mood];
        const d = new Date(x.at);
        const tags = [x.hug && "🤗 Hug", x.talk && "💬 Talk"].filter(Boolean).join(" · ");
        return `<div class="item">
          <span style="font-size:28px">${m[0]}</span>
          <div class="grow">
            <div class="title">${m[1]}${x.why ? ` · <span class="muted" style="font-weight:500">${U.esc(x.why)}</span>` : ""}</div>
            ${x.note ? `<div class="small" style="margin:2px 0">“${U.esc(x.note)}”</div>` : ""}
            <div class="small muted">${U.relDay(d)} at ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}${tags ? ` · <b style="color:var(--terra)">${tags}</b>` : ""}</div>
          </div>
          ${!x.seen && (x.hug || x.talk || x.mood === "sad" || x.mood === "worried" || x.mood === "mad") ? `<button class="btn sm" data-act="parentMoodSeen" data-id="${x.id}">Got it</button>` : x.seen ? `<span class="chip ok">Seen ✓</span>` : ""}
        </div>`;
      }).join("") : `<div class="empty" style="padding:16px">No mood check-ins yet. Levi can tap his feelings anytime on his page.</div>`}</div>${more("moods", list.length)}`)}
    </section>`;
  };
  H.act("parentMoodSeen", (el) => Store.patch(el.dataset.id, { seen: Date.now() }));
  H.act("parentMoodSeenAll", () => {
    Store.all("mood", (x) => x.who === KID && !x.seen).forEach((x) => Store.patch(x.id, { seen: Date.now() }));
    ui.toast("Marked as seen 💛");
  });

  /* ---------- Notes & Letters to Levi ---------- */
  const NOTE_TEMPLATES = [
    ["🌟", "So proud of you!", "I noticed how hard you tried today. You make our family brighter every single day!"],
    ["💛", "Love you big!", "Just wanted to remind you that Mom and Dad love you no matter what. You’re amazing!"],
    ["🦁", "Be brave today!", "Remember Joshua 1:9 — God is with you wherever you go, and we’re cheering for you!"],
    ["🤗", "Sending a giant hug!", "Can’t wait to give you a huge squeeze and hear all about your day!"],
  ];
  const notesSection = () => {
    const notes = Store.all("parentnote", (x) => x.who === KID).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.at - a.at).slice(0, 12);
    const fromLevi = Store.all("levinote", (x) => x.who === KID).sort((a, b) => b.at - a.at).slice(0, 10);
    return `<section class="card">
      <div class="card-head">
        <div><div class="eyebrow">Encourage &amp; Connect</div><div class="h2">💌 Notes &amp; Letters</div></div>
        <div class="r">${fromLevi.filter((l) => !l.seenAt).length ? `<span class="chip warn">${fromLevi.filter((l) => !l.seenAt).length} new from Levi</span>` : ""}<button class="btn sm primary" data-act="newParentNote">${I.plus} Write note</button>${secBtn("notes")}</div>
      </div>
      ${secBody("notes", `${fromLevi.length ? `<div style="margin-bottom:14px"><div class="h3" style="margin:0 0 8px">✉️ Letters from Levi</div>
        <div class="list">${cap("fromLevi", fromLevi).map((l) => {
          const toLabel = l.to === "ben" ? "Dad" : l.to === "brittney" ? "Mom" : "Mom & Dad";
          return `<div class="item">
            <span style="font-size:28px">${l.emoji || "💛"}</span>
            <div class="grow">
              <div class="title">To ${toLabel}</div>
              <div class="small" style="margin:2px 0">“${U.esc(l.body || "")}”</div>
              <div class="small muted">${U.relDay(new Date(l.at))} at ${new Date(l.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</div>
            </div>
            ${l.seenAt ? `<span class="chip ok">Read ✓</span>` : `<button class="btn sm primary" data-act="parentLeviNoteSeen" data-id="${l.id}">Mark read ✓</button>`}
          </div>`;
        }).join("")}</div>${more("fromLevi", fromLevi.length)}</div>` : ""}
      <div class="h3" style="margin:0 0 8px">💌 Notes &amp; Letters to Levi</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        ${NOTE_TEMPLATES.map(([e, t], i) => `<button type="button" class="btn sm ghost" data-act="quickParentNote" data-i="${i}">${e} ${U.esc(t)}</button>`).join("")}
      </div>
      <div class="list">${notes.length ? cap("notes", notes).map((n) => {
        const by = H.member(n.by);
        return `<div class="item tap" data-act="editParentNote" data-id="${n.id}">
          <span style="font-size:28px">${n.emoji || "💌"}</span>
          <div class="grow">
            <div class="title">${U.esc(n.title || "Note to Levi")} ${n.pinned ? `<span class="chip">Pinned 📌</span>` : ""}</div>
            <div class="small muted">${U.esc((n.body || "").slice(0, 90))}${(n.body || "").length > 90 ? "…" : ""}</div>
            <div class="small muted" style="margin-top:2px">From ${U.esc((by && by.name) || "Mom/Dad")} · ${U.relDay(new Date(n.at))} · ${n.seenAt ? `<b style="color:var(--forest)">Read by Levi ✓</b>` : "Waiting for Levi 💌"}</div>
          </div>
        </div>`;
      }).join("") : `<div class="empty" style="padding:16px">Send Levi a love note or letter—it pops up right at the top of his page!</div>`}</div>${more("notes", notes.length)}`)}
    </section>`;
  };
  const noteForm = (n = {}) => {
    const isNew = !n.id, me = H.me(), defBy = n.by || (["ben", "brittney"].includes(me) ? me : "ben");
    ui.sheet({
      title: isNew ? "Write a note to Levi 💌" : "Edit note", eyebrow: "Appears on Levi’s page",
      body: `<form id="pnf">
        <div class="row2">
          <div class="field"><label>From</label><select class="input" name="by"><option value="ben" ${defBy === "ben" ? "selected" : ""}>Dad</option><option value="brittney" ${defBy === "brittney" ? "selected" : ""}>Mom</option></select></div>
          <div class="field"><label>Icon</label>${ui.emojiPicker("emoji", n.emoji || "💌", ["💌", "💛", "🌟", "🦁", "🙏", "🤗", "🎉", "🏆", "❤️", "🍪"])}</div>
        </div>
        <div class="field"><label>Title</label><input class="input" name="title" required maxlength="60" value="${U.esc(n.title || "")}" placeholder="A note from Dad…"></div>
        <div class="field"><label>Your message or letter</label><textarea class="input" name="body" rows="4" required maxlength="600" placeholder="Write something encouraging, loving, or fun for Levi to read…">${U.esc(n.body || "")}</textarea></div>
        <div class="field"><label style="display:flex;align-items:center;gap:10px"><input type="checkbox" class="check" name="pinned" ${n.pinned ? "checked" : ""}> Pin to top of Levi’s letters</label></div>
      </form>`,
      foot: `${!isNew ? `<button class="btn danger" data-del>${I.trash}</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Send to Levi 💌</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#pnf");
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          Store.put("parentnote", Object.assign({}, n, { who: KID, by: d.by || defBy, emoji: d.emoji || "💌", title: d.title.trim(), body: d.body.trim(), pinned: !!f.pinned.checked, at: n.at || Date.now() }));
          s.close(); ui.toast("Sent to Levi’s page 💌");
        };
        const del = el.querySelector("[data-del]"); if (del) del.onclick = () => { s.close(); ui.softDelete(n.id, "Note removed"); };
      },
    });
  };
  H.act("newParentNote", () => noteForm({}));
  H.act("parentLeviNoteSeen", (el) => { Store.patch(el.dataset.id, { seenAt: Date.now() }); ui.toast("Marked as read 💛"); });
  H.act("editParentNote", (el) => noteForm(Store.get(el.dataset.id)));
  H.act("quickParentNote", (el) => { const [emoji, title, body] = NOTE_TEMPLATES[+el.dataset.i] || NOTE_TEMPLATES[0]; noteForm({ emoji, title, body }); });

  /* ---------- Check-in Questions for Levi ---------- */
  const Q_PROMPTS = [
    ["What was the best part of your day?", "Playing, Family time, School, Laughing, Something else"],
    ["Did anything feel hard or tricky today?", "Schoolwork, A friend, Listening, Sharing, Nothing today!"],
    ["What are you thankful for today?", "Family, Friends, Food, Playtime, Jesus"],
    ["How can Mom or Dad help you today?", "A hug, Help with homework, Play together, Just listen"],
  ];
  const questionsSection = () => {
    const qs = Store.all("parentq", (x) => x.who === KID).sort((a, b) => b.at - a.at).slice(0, 12);
    return `<section class="card">
      <div class="card-head">
        <div><div class="eyebrow">Build Emotional Intelligence</div><div class="h2">💬 Questions for Levi</div></div>
        <div class="r">${qs.filter((q) => (q.answer || q.answerChip)).length ? `<span class="chip ok">${qs.filter((q) => (q.answer || q.answerChip)).length} answered</span>` : ""}<button class="btn sm primary" data-act="newParentQ">${I.plus} Ask question</button>${secBtn("qs")}</div>
      </div>
      ${secBody("qs", `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        ${Q_PROMPTS.map(([q], i) => `<button type="button" class="btn sm ghost" data-act="quickParentQ" data-i="${i}">💬 ${U.esc(q)}</button>`).join("")}
      </div>
      <div class="list">${qs.length ? cap("qs", qs).map((q) => {
        const by = H.member(q.by);
        return `<div class="item">
          <span style="font-size:26px">${q.answer || q.answerChip ? "💛" : "💬"}</span>
          <div class="grow">
            <div class="title">${U.esc(q.question)}</div>
            ${q.answer || q.answerChip ? `<div class="small" style="margin:3px 0;color:var(--forest);font-weight:600">Levi answered: ${q.answerChip ? `[${U.esc(q.answerChip)}] ` : ""}${U.esc(q.answer || "")}</div>`
              : `<div class="small muted">Waiting for Levi’s answer…</div>`}
            <div class="small muted">Asked by ${U.esc((by && by.name) || "Mom/Dad")} · ${U.relDay(new Date(q.at))}</div>
          </div>
          <button class="btn sm ghost" data-act="delParentQ" data-id="${q.id}" aria-label="Remove">${I.trash}</button>
        </div>`;
      }).join("") : `<div class="empty" style="padding:16px">Ask Levi a question! It shows up on his page with easy tap-to-answer choices.</div>`}</div>${more("qs", qs.length)}`)}
    </section>`;
  };
  const qForm = (q = {}) => {
    const me = H.me(), defBy = q.by || (["ben", "brittney"].includes(me) ? me : "ben");
    ui.sheet({
      title: "Ask Levi a question 💬", eyebrow: "Shows on his page",
      body: `<form id="pqf">
        <div class="field"><label>From</label><select class="input" name="by"><option value="ben" ${defBy === "ben" ? "selected" : ""}>Dad</option><option value="brittney" ${defBy === "brittney" ? "selected" : ""}>Mom</option></select></div>
        <div class="field"><label>Question</label><input class="input" name="question" required maxlength="120" value="${U.esc(q.question || "")}" placeholder="What made you smile today?"></div>
        <div class="field"><label>Quick-pick choices (optional, comma-separated)</label><input class="input" name="chips" maxlength="160" value="${U.esc((q.chips || []).join(", "))}" placeholder="Playing, School, Family time, Something else"></div>
      </form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Ask Levi 💬</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#pqf");
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          const chips = (d.chips || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6);
          Store.put("parentq", { who: KID, by: d.by || defBy, question: d.question.trim(), chips, at: Date.now() });
          s.close(); ui.toast("Question posted to Levi’s page 💬");
        };
      },
    });
  };
  H.act("newParentQ", () => qForm({}));
  H.act("quickParentQ", (el) => { const [question, chips] = Q_PROMPTS[+el.dataset.i] || Q_PROMPTS[0]; qForm({ question, chips: chips.split(",").map((x) => x.trim()) }); });
  H.act("delParentQ", (el) => ui.softDelete(el.dataset.id, "Question removed"));

  /* ---------- Rewards & Extra Stars (moved from Chores) ---------- */
  const rewardsSection = () => {
    H.checkLeviMilestones && H.checkLeviMilestones({ quiet: true });
    const st2 = L.stars(KID);
    const rewards = Store.all("reward", (r) => r.who === KID).sort((a, b) => a.cost - b.cost);
    const txs = [
      ...Store.all("bonusstar", (x) => x.who === KID).map((b) => ({ kind: "credit", at: b.at, rec: b })),
      ...Store.all("redeem", (x) => x.who === KID).map((d) => ({ kind: "debit", at: d.at, rec: d })),
    ].sort((a, b) => b.at - a.at).slice(0, 30);
    const txRow = (t) => {
      if (t.kind === "credit") {
        const b = t.rec, by = H.member(b.by);
        return `<div class="item">${ui.avatar(by, 34)}<div class="grow"><div class="title" style="color:var(--forest)">+${b.stars} ⭐${b.note ? ` · ${U.esc(b.note)}` : ""}</div><div class="small muted">From ${U.esc((by && by.name) || "Mom/Dad")} · ${U.relDay(new Date(b.at))}</div></div><button class="btn sm ghost" data-act="undoBonusStar" data-id="${b.id}">Undo</button></div>`;
      }
      const d = t.rec;
      return `<div class="item"><span style="font-size:24px">${d.emoji || "🛍️"}</span><div class="grow"><div class="title" style="color:var(--terra)">−${d.cost} ⭐ · ${U.esc(d.title || "Spent")}</div><div class="small muted">${d.type === "deduct" ? "Deduction" : "Bought"} · ${U.relDay(new Date(d.at))}</div></div><button class="btn sm ghost" data-act="undoBonusStar" data-id="${d.id}">Undo</button></div>`;
    };
    return `<section class="card">
      <div class="card-head">
        <div><div class="eyebrow">Star Bank &amp; Rewards</div><div class="h2">🏦 Levi’s Star Bank &amp; Rewards</div></div>
        <div class="r"><span class="chip ok">⭐ ${st2.balance} available</span><span class="chip">+${st2.earned} / −${st2.spent}</span><button class="btn sm" data-act="giveBonusStars">⭐ Give stars</button><button class="btn sm" data-act="deductStars">➖ Take stars</button><button class="btn sm primary" data-act="newReward" data-who="levi">${I.plus} Add reward</button>${secBtn("bank")}</div>
      </div>
      ${secBody("bank", `<div class="grid" style="grid-template-columns:1fr 1fr;align-items:start;gap:18px">
        <div>
          <div class="h3" style="margin:0 0 8px">🎁 Rewards Shop <span class="small muted" style="font-weight:500">· ${rewards.length}</span></div>
          <div class="list">${rewards.length ? cap("rewards", rewards, 4).map((r) => {
            const canBuy = st2.balance >= r.cost;
            return `<div class="item tap" data-act="editReward" data-id="${r.id}">
              <span style="font-size:26px">${r.emoji || "🎁"}</span>
              <div class="grow"><div class="title">${U.esc(r.title)}</div><div class="small muted">${r.cost} ⭐ price</div></div>
              <span class="chip ${canBuy ? "ok" : ""}">${canBuy ? "Can buy ✓" : `${r.cost - st2.balance} to go`}</span>
            </div>`;
          }).join("") : `<div class="empty" style="padding:14px">No rewards yet. Add one for Levi to save up for!</div>`}</div>${more("rewards", rewards.length, 4)}
        </div>
        <div>
          <div class="h3" style="margin:0 0 8px">💛 Credits &amp; Debits <span class="small muted" style="font-weight:500">· ${txs.length}</span></div>
          <div class="list">${txs.length ? cap("txs", txs, 4).map(txRow).join("") : `<div class="empty" style="padding:14px">Give extra stars for helpfulness or deduct stars with a note why.</div>`}</div>${more("txs", txs.length, 4)}
        </div>
      </div>`)}
    </section>`;
  };

  /* ---------- Levi's Daily Goals (Mom & Dad can backfill prior days) ---------- */
  const goalsSection = () => {
    const goals = Store.all("goal", (g) => !g.done && g.type === "habit" && ((g.who || []).includes(KID) || (g.who || []).includes("family")));
    if (!goals.length) return "";
    const todayD = U.today(), days = Array.from({ length: 10 }, (_, i) => { const d = U.addDays(todayD, i - 9); return { d, k: U.iso(d), lbl: U.dayName(d).slice(0, 2), num: d.getDate() }; });
    return `<section class="card">
      <div class="card-head">
        <div><div class="eyebrow">Backfill Past Days</div><div class="h2">🎯 Levi’s Daily Goals</div></div>
        <div class="r"><span class="small muted">Tap any day to mark or unmark</span>${secBtn("goals")}</div>
      </div>
      ${secBody("goals", `<div class="list">${goals.map((g) => {
        const multi = (g.who || []).includes("family") || (g.who || []).length > 1;
        const checks = multi ? ((g.checksBy && g.checksBy[KID]) || []) : (g.checks || []);
        return `<div class="item" style="flex-direction:column;align-items:stretch;gap:8px">
          <div class="title">${g.emoji || "🎯"} ${U.esc(g.title)}</div>
          <div style="display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px">${days.map((d) => {
            const on = checks.includes(d.k);
            return `<button type="button" class="hd ${on ? "on" : ""} ${d.k === U.iso(todayD) ? "today" : ""}" style="min-height:44px;flex-direction:column;gap:1px" data-act="parentGoalDay" data-id="${g.id}" data-d="${d.k}" title="${U.fmtDate(d.d)}">
              <span style="font-size:10px;opacity:.75">${d.lbl}</span><span>${d.num}</span>
            </button>`;
          }).join("")}</div>
        </div>`;
      }).join("")}</div>`)}
    </section>`;
  };
  H.act("parentGoalDay", (el) => {
    const g = Store.get(el.dataset.id); if (!g) return;
    const k = el.dataset.d, multi = (g.who || []).includes("family") || (g.who || []).length > 1;
    const list = (multi ? ((g.checksBy && g.checksBy[KID]) || []) : (g.checks || [])).slice();
    const idx = list.indexOf(k);
    if (idx >= 0) list.splice(idx, 1); else list.push(k);
    if (multi) Store.patch(g.id, { checksBy: Object.assign({}, g.checksBy || {}, { [KID]: list }) });
    else Store.patch(g.id, { checks: list });
  });

  /* ---------- Main Mom & Dad View ---------- */
  H.view("parents", () => {
    if (!st.unlocked) return pinScreen();
    return `<div class="page-head">
        <div><div class="eyebrow">Private · Mom &amp; Dad</div><h1 class="display">Levi’s Heart &amp; Rewards</h1></div>
        <div class="actions">
          <button class="btn" data-act="parentChangePin">🔑 Change PIN</button>
          <button class="btn primary" data-act="parentLock">🔒 Lock</button>
        </div>
      </div>
      <div class="stack" style="display:flex;flex-direction:column;gap:18px">
        ${moodsSection()}
        ${notesSection()}
        ${questionsSection()}
        ${goalsSection()}
        ${rewardsSection()}
      </div>`;
  });
})();
