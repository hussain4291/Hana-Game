/* Hana Islamic V2: race a bot on one device. Same wheel, cutscenes and sounds as the family game. */
(function(){
"use strict";
const $ = s => document.querySelector(s), app = $("#app");
const FX = window.BPFX, SFX = FX.SFX, ANGEL = FX.ANGEL, DEMON = FX.DEMON;
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.random() * (b - a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const Q = window.QBANK.Q;
const TOPICS = [...new Set(Q.map(q => q[0]))];
const GOAL = 20, TIME = 300;
const STEAL = 3, BOMB = 1, FREEZE_S = 15, TRAP = 2, MG_WIN = 4, ANGEL_MAX = 2, ZEUS = 5, SLIME_S = 30;
const CHEST_VALUES = [0, 1, 0, -1, 2, 0, 1, 0, 3, 1, 0, -1, 0, 1, 0, 0];
const GOOD = new Set(["p1", "p2", "p3", "dbl", "chest", "steal", "freeze", "fifty", "mg", "nuke", "zeus", "slime", "mystery"]);
const DIFF = { easy: {name: "Easy 🐢", every: 14, acc: .55, dmg: .5}, medium: {name: "Medium 🐇", every: 9, acc: .75, dmg: .75}, hard: {name: "Hard 🚀", every: 6, acc: .9, dmg: 1} };
const BOTS = ["malik", "yasmin", "kenji", "luna"];
const COIN = "🪙";

const cfg = { me: LS.get("bp-av") || "yasmin", bot: "malik", diff: "easy", topics: new Set(TOPICS), timer: true };
if (!window.AV_NAME[cfg.me]) cfg.me = "yasmin";
let muted = LS.get("hana-mute") === "1";
const bg = new Audio("music3.mp3"); bg.loop = true; bg.volume = .3;
const musicOn = () => { if (!muted) bg.play().catch(() => {}); else bg.pause(); };
const sfxGood = () => SFX.correct(), sfxBad = () => SFX.wrong();

function setup(){
  const pick = (id, list, cur) => `<div class="chips" id="${id}">${list.map(a => `<button data-v="${a}" aria-pressed="${a === cur}">${avHTML(a, 48)}${window.AV_NAME[a] ? `<small style="display:block">${window.AV_NAME[a]}</small>` : ""}</button>`).join("")}</div>`;
  app.innerHTML = `<div class="sx"><h1 class="logo" style="font-size:2.2rem">RACE THE BOT</h1>
  <p class="sub" style="text-align:center">First to <b>${GOAL} coins</b> wins!</p>
  <div class="sec"><h3>You are</h3>${pick("me", window.AV_LIST, cfg.me)}</div>
  <div class="sec"><h3>Race against</h3>${pick("bot", BOTS, cfg.bot)}</div>
  <div class="sec diff"><h3>How hard?</h3><div class="chips" id="diff">${Object.keys(DIFF).map(k => `<button data-v="${k}" aria-pressed="${k === cfg.diff}">${DIFF[k].name}</button>`).join("")}</div></div>
  <div class="sec"><h3>Topics</h3><div class="chips" id="tp">${TOPICS.map(t => `<button data-v="${esc(t)}" aria-pressed="${cfg.topics.has(t)}">${esc(t)}</button>`).join("")}</div></div>
  <div class="sec"><div class="chips"><button id="tmr" aria-pressed="${cfg.timer}">⏱️ 5 minute timer</button><button id="mus" aria-pressed="${!muted}">🎵 Music</button></div></div>
  <button class="btn primary block" id="go" style="font-size:1.5rem;width:100%;padding:16px">🏁 Start the race!</button>
  <p style="text-align:center"><a href="index.html" style="color:var(--muted)">← Back</a></p></div>`;
  const single = (id, key) => document.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => { cfg[key] = b.dataset.v; if (key === "me") LS.set("bp-av", cfg.me); document.querySelectorAll(`#${id} button`).forEach(x => x.setAttribute("aria-pressed", x === b)); });
  single("me", "me"); single("bot", "bot"); single("diff", "diff");
  document.querySelectorAll("#tp button").forEach(b => b.onclick = () => { const t = b.dataset.v; if (cfg.topics.has(t)) { if (cfg.topics.size > 1) cfg.topics.delete(t); } else cfg.topics.add(t); b.setAttribute("aria-pressed", cfg.topics.has(t)); });
  $("#tmr").onclick = () => { cfg.timer = !cfg.timer; $("#tmr").setAttribute("aria-pressed", cfg.timer); };
  $("#mus").onclick = () => { muted = !muted; LS.set("hana-mute", muted ? "1" : "0"); $("#mus").setAttribute("aria-pressed", !muted); };
  $("#go").onclick = () => { FX.ac(); musicOn(); start(); };
}

function start(){
  const mk = () => ({score: 0, angel: 0, demon: false, dbl: false, frozenUntil: 0, slimedUntil: 0});
  const S = { me: Object.assign(mk(), {fifty: false, mg: false}), bot: mk(), left: TIME, over: false, busy: false };
  const pool = shuffle(Q.filter(q => cfg.topics.has(q[0])));
  let qi = 0, timers = [], chain = Promise.resolve(), toastT = null;
  const botName = window.AV_NAME[cfg.bot], D = DIFF[cfg.diff];
  const later = (fn, ms) => { const t = setTimeout(() => { if (!S.over) fn(); }, ms); timers.push(t); return t; };
  const exclusive = fn => (chain = chain.then(() => S.over ? null : fn()).catch(() => {}));

  app.innerHTML = `<div class="bar">
    <div class="who"><b>${avHTML(cfg.me, 28)} You <span class="c" id="mc">0 🪙</span></b><div class="track"><i id="mt"></i></div><div class="badges" id="mb"></div></div>
    <div class="who bot"><b>${avHTML(cfg.bot, 28)} ${botName} <span class="c" id="bc">0 🪙</span></b><div class="track"><i id="bt"></i></div><div class="badges" id="bb"></div></div></div>
    <div class="tm"><span id="tm"></span> <button class="mutebtn" id="mute">${muted ? "🔇" : "🔊"}</button></div><div class="botsay" id="bub"></div><div id="main"></div><div class="feed" id="feed"></div>`;
  $("#mute").onclick = () => { muted = !muted; LS.set("hana-mute", muted ? "1" : "0"); $("#mute").textContent = muted ? "🔇" : "🔊"; musicOn(); };
  const badges = (p, now) => (p.angel > 0 ? `😇×${p.angel} ` : "") + (p.demon ? "😈 " : "") + (p.dbl ? "✖️2 " : "") + (p.frozenUntil > now ? "❄️ " : "") + (p.slimedUntil > now ? "🧪 " : "");
  const upd = () => { const now = Date.now(); $("#mc").textContent = S.me.score + " 🪙"; $("#bc").textContent = S.bot.score + " 🪙"; $("#mt").style.width = Math.min(100, S.me.score / GOAL * 100) + "%"; $("#bt").style.width = Math.min(100, S.bot.score / GOAL * 100) + "%"; $("#mb").textContent = badges(S.me, now); $("#bb").textContent = badges(S.bot, now); };
  const feed = t => { const f = $("#feed"); if (f) f.textContent = t; };
  const bub = t => { const b = $("#bub"); if (b) b.textContent = t; };
  const toast = (text, kind = "") => { const t = $("#toast"); t.className = "on " + kind; t.innerHTML = text; clearTimeout(toastT); toastT = setTimeout(() => { t.className = kind; }, 3600); };
  const fmt = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const tick = () => { if (S.over) return; if (cfg.timer) { S.left--; $("#tm").textContent = "⏱️ " + fmt(S.left); if (S.left <= 0) return finish(); } else $("#tm").textContent = "First to " + GOAL + "!"; upd(); later(tick, 1000); };
  $("#tm").textContent = cfg.timer ? "⏱️ " + fmt(S.left) : "First to " + GOAL + "!";
  const add = (who, n) => { const p = S[who]; const before = p.score; p.score = Math.max(0, p.score + n); return p.score - before; };
  function check(){ upd(); if (S.me.score >= GOAL || S.bot.score >= GOAL) finish(); }

  function renderComp(){
    const box = $("#comp"), p = S.me; if (!box) return;
    box.innerHTML = (p.demon ? `<div class="comp left" id="cdem">${DEMON("sleep")}<div class="zzz"><span>z</span><span>z</span><span>Z</span></div></div>` : "")
      + (p.angel > 0 ? `<div class="comp right" id="cang"><div class="pips">🛡️×${p.angel}</div>${ANGEL}</div>` : "");
  }
  function confetti(){ for (let i = 0; i < 40; i++) { const s = document.createElement("span"); s.textContent = ["🎉", "⭐", "🌙", "🍩", "💗"][i % 5]; s.style.cssText = `position:fixed;top:-30px;left:${Math.random() * 100}vw;font-size:${rnd(18, 36)}px;transition:transform ${rnd(2, 4)}s linear,opacity 4s;z-index:99;pointer-events:none`; document.body.appendChild(s); requestAnimationFrame(() => { s.style.transform = `translateY(${innerHeight + 60}px) rotate(${rnd(-360, 360)}deg)`; s.style.opacity = 0; }); setTimeout(() => s.remove(), 4500); } }

  function finish(){
    if (S.over) return; S.over = true; timers.forEach(clearTimeout);
    try { bg.pause(); speechSynthesis.cancel(); } catch (e) {}
    ["#fx", "#ov", "#comp"].forEach(s => { const e = $(s); if (e) { e.innerHTML = ""; e.className = ""; } });
    const slime = document.getElementById("slimeov"); if (slime) slime.remove(); const kg = document.getElementById("kg"); if (kg) kg.remove();
    const win = S.me.score > S.bot.score, tie = S.me.score === S.bot.score;
    if (win) { SFX.win(); } else if (!tie) SFX.womp();
    app.innerHTML = `<div class="end"><div class="big">${win ? "🏆" : tie ? "🤝" : "💪"}</div>
      <h1 class="logo" style="font-size:2rem">${win ? "YOU WON!" : tie ? "IT'S A TIE!" : "SO CLOSE!"}</h1>
      <p class="sub">${win ? "MashaAllah! Amazing job! 🌟" : tie ? "Wow, exactly the same!" : "Good try! Let's race again 💗"}</p>
      <p style="font-size:1.4rem">${avHTML(cfg.me, 36)} ${S.me.score} 🪙 &nbsp;vs&nbsp; ${avHTML(cfg.bot, 36)} ${S.bot.score} 🪙</p>
      <button class="btn primary block" id="again" style="font-size:1.4rem;width:100%;padding:16px">🔁 Race again</button>
      <p><a href="solo.html" style="color:var(--muted)" id="chg">Change settings</a> · <a href="index.html" style="color:var(--muted)">Home</a></p></div>`;
    $("#again").onclick = () => { musicOn(); start(); }; $("#chg").onclick = e => { e.preventDefault(); setup(); };
    if (win) confetti();
  }

  /* ---------- result card ---------- */
  function result(icon, title, body){
    if (S.over) return; upd();
    $("#main").innerHTML = `<div class="qc" style="text-align:center"><div class="big">${icon}</div><h1 class="p">${title}</h1>${body || ""}<button class="btn primary block" id="cont" style="margin-top:14px;width:100%;font-size:1.3rem">Next question ➜</button></div>`;
    $("#cont").onclick = () => { SFX.click(); question(); };
  }

  /* ---------- questions ---------- */
  function question(){
    if (S.over) return; S.busy = false; feed("");
    const q = pool[qi++ % pool.length], [topic, text, opts, ans] = q;
    const order = shuffle(opts.map((_, i) => i));
    const gone = S.me.fifty ? shuffle(order.filter(o => o !== ans)).slice(0, Math.max(1, opts.length - 2)) : []; S.me.fifty = false;
    $("#main").innerHTML = `<div class="qc"><span class="tag">${esc(topic)}</span> <button class="speak" id="spk">🔊 Read to me</button>
      <p class="qtext">${esc(text)}</p><div class="opts">${order.map((o, i) => `<button class="opt ${gone.includes(o) ? "gone" : ""}" data-o="${o}"><span class="l">${"ABC"[i]}</span><span>${esc(opts[o])}</span></button>`).join("")}</div></div>`;
    $("#spk").onclick = () => { try { const clean = t => String(t).replace(/\p{Extended_Pictographic}|\uFE0F|\u20E3/gu, " ").replace(/\s+/g, " ").trim(); speechSynthesis.cancel(); [clean(text)].concat(order.map((o, i) => "ABC"[i] + ". " + clean(opts[o]))).forEach(t => { const u = new SpeechSynthesisUtterance(t); u.rate = .85; speechSynthesis.speak(u); }); } catch (e) {} };
    document.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      if (S.busy || S.over) return; S.busy = true; try { speechSynthesis.cancel(); } catch (e) {}
      const o = +b.dataset.o, ok = o === ans;
      b.classList.add(ok ? "good" : "bad");
      if (!ok) document.querySelector(`.opt[data-o="${ans}"]`).classList.add("good");
      if (ok) { sfxGood(); add("me", 1); check(); if (!S.over) later(showWheel, 600); }
      else { sfxBad(); feed("Not quite! The answer is highlighted 💗"); later(question, 2200); }
    });
  }

  /* ---------- wheel (the same canvas wheel as the family game) ---------- */
  const slices = () => FX.BASE_SLICES.filter(s => s.k !== "ext").map(s => (s.k === "mg" && S.me.mg) ? {k: "p2", l: "+2", c: "#2FB86A"} : s);
  function showWheel(){
    return new Promise(resolve => {
      $("#main").innerHTML = `<h2 class="p" style="text-align:center">Spin your wheel!</h2><div class="wheel-box"><div class="pointer"></div><canvas id="wheel"></canvas></div>
        <button class="btn primary block" id="spin" style="font-size:1.5rem;width:100%">🎡 SPIN</button>`;
      const cv = $("#wheel"); FX.drawWheel(cv, slices()); cv.style.transform = `rotate(${FX.getRot() % 360}deg)`; FX.setRot(FX.getRot() % 360);
      $("#spin").onclick = () => {
        $("#spin").disabled = true; SFX.click();
        const Sx = slices(), ang = FX.sliceAngles(Sx), tot = Sx.reduce((a, s) => a + FX.wOf(s), 0);
        let r = Math.random() * tot, k = 0; while (k < Sx.length - 1 && r >= FX.wOf(Sx[k])) { r -= FX.wOf(Sx[k]); k++; }
        const seg = ang[k][1] - ang[k][0], mid = (ang[k][0] + ang[k][1]) / 2, jitter = (Math.random() - .5) * seg * .7, base = FX.getRot() - (FX.getRot() % 360);
        FX.setRot(base + 360 * 5 + (360 - mid) + jitter);
        cv.style.transition = "transform 3s cubic-bezier(.15,.85,.2,1)"; requestAnimationFrame(() => { cv.style.transform = `rotate(${FX.getRot()}deg)`; });
        let t = 0; const iv = setInterval(() => { SFX.tick(); if ((t += 1) > 22) clearInterval(iv); }, 60 + t * 6);
        setTimeout(async () => { cv.style.transition = "none"; try { await exclusive(() => landed(Sx[k], cv)); } catch (e) { result("🎡", "Phew!", `<p class="sub">Something wobbled. Keep going!</p>`); } resolve(); }, 3150);
      };
    });
  }

  async function landed(s, cv){
    const M = S.me;
    if (M.demon && GOOD.has(s.k)) {
      await FX.demonTrap(cv); M.demon = false; renderComp();
      const lost = -add("me", -TRAP); SFX.womp(); check();
      return result("💀", "TRAP!", `<p class="result-pts" style="color:var(--bad)">−${lost} ${COIN}</p><p class="sub">You would have got <b>${esc(s.l)}</b>… but the demon spun it into a trap and ran off laughing.</p>`);
    }
    if (/^p[123]$/.test(s.k)) {
      let pts = +s.k[1]; const was = M.dbl; if (M.dbl) { pts *= 2; M.dbl = false; }
      add("me", pts); SFX.coins(); check();
      return result(COIN, `+${pts} ${COIN}`, was ? `<p class="sub">✖️2 Your double kicked in!</p>` : "");
    }
    if (s.k === "dbl") { M.dbl = true; SFX.win(); upd(); return result("✖️2", "DOUBLE!", `<p class="sub">The coins on your next spin are doubled.</p>`); }
    if (s.k === "fifty") { M.fifty = true; SFX.coins(); return result("🎯", "50/50!", `<p class="sub">A wrong answer vanishes on your next question.</p>`); }
    if (s.k === "angel") {
      const had = M.angel > 0;
      await FX.angelArrives(had); M.angel = ANGEL_MAX; renderComp();
      if (M.demon) { await FX.angelChase(); M.demon = false; M.angel = ANGEL_MAX - 1; renderComp(); upd(); return result("😇", "Demon chased away!", `<p class="sub">Your angel hit the demon with 2 sandals and he ran off. She stays with <b>1 block</b> left.</p>`); }
      upd(); return result("😇", had ? "Fully charged!" : "Guardian Angel!", `<p class="sub">She will block the next <b>${ANGEL_MAX}</b> steals, freezes or Electric Bolts aimed at you.</p>`);
    }
    if (s.k === "demon") {
      if (M.angel > 0) { await FX.angelChase(); M.angel--; renderComp(); upd(); return result("😇", "Demon chased away!", `<p class="sub">Your angel saw him coming! She has <b>${M.angel}</b> block${M.angel === 1 ? "" : "s"} left.</p>`); }
      if (M.demon) return result("😈", "Another demon?", `<p class="sub">One demon is already sleeping on your screen. He doesn't need a friend.</p>`);
      await FX.demonArrives(); M.demon = true; renderComp(); upd();
      return result("😈", "Uh oh…", `<p class="sub">A demon is sleeping on your screen. Next time you land on something good, he wakes up and turns it into a <b>TRAP (−${TRAP})</b>. Only an angel can chase him away.</p>`);
    }
    if (s.k === "chest") return treasure();
    if (s.k === "mystery") return mystery();
    if (s.k === "mg") return miniGameChoice();
    if (s.k === "nuke") return doughnut();
    return attack(s.k);
  }

  function boxes(n, cls, icon, label){ return `<div class="chests">${Array.from({length: n}, (_, i) => `<button class="chestb" ${cls}="${i}"><span>${icon}</span>${label || i + 1}</button>`).join("")}</div>`; }
  function treasure(){
    const vals = [0, 1, 2].map(() => CHEST_VALUES[Math.floor(Math.random() * CHEST_VALUES.length)]);
    $("#main").innerHTML = `<div class="qc" style="text-align:center"><div class="big">🧰</div><h1 class="p">Treasure!</h1><p class="sub">Pick a chest. Some have coins… some are empty… one might bite.</p>${boxes(3, "data-c", "🧰")}</div>`;
    document.querySelectorAll("[data-c]").forEach(b => b.onclick = async () => {
      const pick = +b.dataset.c; document.querySelectorAll("[data-c]").forEach(x => x.disabled = true);
      let v = vals[pick]; const was = S.me.dbl && v > 0; if (was) { v *= 2; S.me.dbl = false; }
      document.querySelectorAll("[data-c]").forEach((x, i) => { const vv = i === pick ? v : vals[i]; x.classList.add("open"); if (i === pick) x.classList.add("sel"); x.innerHTML = `<span>${vv > 0 ? "💰" : vv < 0 ? "🦂" : "🫙"}</span>${vv > 0 ? "+" + vv : vv < 0 ? vv : "0"}`; });
      const applied = v ? add("me", v) : 0; check();
      if (v > 0) SFX.coins(); else if (v < 0) SFX.womp(); else SFX.click();
      await sleep(1400);
      result(v > 0 ? "💰" : v < 0 ? "🦂" : "🫙", v > 0 ? `+${v} ${COIN}` : v < 0 ? `Ouch! ${applied}` : "Empty!", was ? `<p class="sub">✖️2 Double applied!</p>` : "");
    });
  }
  const GOODIES = [{k: "p1", t: "+1", i: "⭐"}, {k: "p2", t: "+2", i: "✨"}, {k: "p3", t: "+3", i: "💎"}, {k: "dbl", t: "Double", i: "✖️2"}, {k: "fifty", t: "50/50", i: "🎯"}, {k: "p1", t: "+1", i: "⭐"}, {k: "p2", t: "+2", i: "✨"}];
  function mystery(){
    const bx = [0, 1, 2].map(() => GOODIES[Math.floor(Math.random() * GOODIES.length)]);
    $("#main").innerHTML = `<div class="qc" style="text-align:center"><div class="big">🎁</div><h1 class="p">Mystery Box!</h1><p class="sub">Pick a box.</p>${boxes(3, "data-m", "🎁")}</div>`;
    document.querySelectorAll("[data-m]").forEach(b => b.onclick = async () => {
      const pick = +b.dataset.m, g = bx[pick]; document.querySelectorAll("[data-m]").forEach(x => x.disabled = true);
      document.querySelectorAll("[data-m]").forEach((x, i) => { x.classList.add("open"); if (i === pick) x.classList.add("sel"); x.innerHTML = `<span>${bx[i].i}</span>${bx[i].t}`; });
      SFX.click(); await sleep(1200);
      if (/^p[123]$/.test(g.k)) { let pts = +g.k[1]; if (S.me.dbl) { pts *= 2; S.me.dbl = false; } add("me", pts); SFX.coins(); check(); return result(g.i, `+${pts} ${COIN}`, ""); }
      if (g.k === "dbl") { S.me.dbl = true; upd(); SFX.win(); return result("✖️2", "DOUBLE!", `<p class="sub">Your next spin is doubled.</p>`); }
      S.me.fifty = true; SFX.coins(); result("🎯", "50/50!", `<p class="sub">A wrong answer vanishes on your next question.</p>`);
    });
  }

  /* mini games (one per race) */
  function miniGameChoice(){
    $("#main").innerHTML = `<div class="qc" style="text-align:center"><div class="big">🎮</div><h1 class="p">Mini game!</h1><p class="sub">You only get <b>one</b> mini game per race. Win = <b>+${MG_WIN} ${COIN}</b>${S.me.dbl ? " (doubled!)" : ""}.</p>
      <button class="btn cyan block" data-g="stars" style="width:100%;margin:6px 0">🦄 Star Catcher</button><button class="btn cyan block" data-g="feed" style="width:100%;margin:6px 0">🍛 Feed Baba</button></div>`;
    document.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
      document.querySelectorAll("[data-g]").forEach(x => x.disabled = true); S.me.mg = true;
      try { window.BPMG.open(b.dataset.g, won => {
        let pts = 0; const was = S.me.dbl && won;
        if (won) { pts = MG_WIN * (S.me.dbl ? 2 : 1); S.me.dbl = false; add("me", pts); check(); }
        result(won ? "🏆" : "💫", won ? `+${pts} ${COIN}!` : "So close!", won ? (was ? `<p class="sub">✖️2 Double applied!</p>` : "") : `<p class="sub">No coins this time.</p>`);
      }); } catch (e) { add("me", 1); check(); result("😕", "Couldn't load the game", `<p class="sub">Have a coin instead.</p>`); }
    });
  }

  /* the giant doughnut */
  async function doughnut(){
    const qs = shuffle(pool).slice(0, 4);
    let ok = false;
    try { ok = await window.BPNUKE.challenge({questions: qs, onLaunch: () => {}}); } catch (e) {}
    if (!ok) return result("🍩", "Oh no!", `<p class="sub">The doughnut fell flat. Nothing got squashed… this time.</p>`);
    try { await window.BPNUKE.cutscene({name: "You", sound: true, button: null, autoCloseMs: 6200, getMessage: async () => ({sub: `${botName} lost half their coins`})}); } catch (e) {}
    const B = S.bot, lost = Math.ceil(B.score / 2); add("bot", -lost); B.angel = 0; B.demon = false; check();
    result("🍩", "GIANT DOUGHNUT!", `<p class="sub">${botName} lost <b>${lost} ${COIN}</b>, and every angel and demon got squashed. 😈</p>`);
  }

  /* attacks on the bot: steal, freeze, electric bolt, slime */
  async function attack(kind){
    const B = S.bot, word = {steal: "steal", freeze: "freeze", zeus: "Electric Bolt", slime: "slime curse"}[kind];
    if (B.angel > 0) { B.angel--; upd(); await FX.angelSpell(botName); return result("😇", "Blocked!", `<p class="sub">${botName}'s angel blocked your ${word}.</p>`); }
    if (kind === "freeze") { B.frozenUntil = Date.now() + FREEZE_S * 1000; SFX.freeze(); upd(); return result("❄️", "Frozen!", `<p class="sub">${botName} can't answer for <b>${FREEZE_S} seconds</b>.</p>`); }
    if (kind === "zeus") {
      try { await window.BPNUKE.zeusThrow({victimName: botName}); } catch (e) {}
      const lost = -add("bot", -ZEUS); upd();
      return result("⚡", "Struck down!", `<p class="sub">The Electric Bolt hit <b>${botName}</b>.${lost ? ` They lost <b>${lost} ${COIN}</b>.` : " They had no coins to lose!"}</p>`);
    }
    if (kind === "slime") {
      try { await window.BPNUKE.witches({victimName: botName}); } catch (e) {}
      FX.clip("splat"); B.slimedUntil = Date.now() + SLIME_S * 1000; upd();
      return result("🧪", "SLIMED!", `<p class="sub">${botName} is covered in slime for ${SLIME_S} seconds and will be slower and make more mistakes.</p>`);
    }
    // steal: the bot hides gold and a bomb, you pick a chest
    const o = shuffle([0, 1, 2]), gold = o[0], bomb = o[1];
    $("#main").innerHTML = `<div class="qc" style="text-align:center"><div class="big">🏴‍☠️</div><h1 class="p">Robbing ${botName}…</h1><p class="sub">Pick a chest. 💰 = <b>+${STEAL} ${COIN}</b> · 💣 = <b>−${BOMB} ${COIN}</b> · 🫙 = nothing</p>${boxes(3, "data-c", "🧰")}</div>`;
    document.querySelectorAll("[data-c]").forEach(b => b.onclick = async () => {
      const pick = +b.dataset.c; document.querySelectorAll("[data-c]").forEach(x => x.disabled = true);
      const outcome = pick === gold ? "gold" : pick === bomb ? "bomb" : "empty"; let amt = 0;
      if (outcome === "gold") { amt = Math.min(STEAL, B.score); add("bot", -amt); add("me", amt); FX.clip("nani"); }
      else if (outcome === "bomb") { amt = Math.min(BOMB, S.me.score); add("me", -amt); add("bot", amt); }
      document.querySelectorAll("[data-c]").forEach((x, i) => { x.classList.add("open"); if (i === pick) x.classList.add("sel"); x.innerHTML = `<span>${i === gold ? "💰" : i === bomb ? "💣" : "🫙"}</span>${i === pick ? "YOU" : ""}`; });
      if (outcome === "gold") SFX.coins(); else if (outcome === "bomb") SFX.boom(); else SFX.womp();
      check(); await sleep(1500);
      if (outcome === "gold") result("💰", amt ? `You stole ${amt} ${COIN}!` : "Found the gold…", amt ? `<p class="sub">Robbed <b>${botName}</b>. 😈</p>` : `<p class="sub">…but ${botName} had no coins to take!</p>`);
      else if (outcome === "bomb") result("💣", "BOOM!", `<p class="sub">You opened ${botName}'s bomb${amt ? ` and lost <b>${amt} ${COIN}</b> to them` : ""}.</p>`);
      else result("🫙", "Empty!", `<p class="sub">${botName} outsmarted you. Nothing happens.</p>`);
    });
  }

  /* ---------- things the bot does to you ---------- */
  function frozenOverlay(secs){
    return new Promise(resolve => {
      const d = document.createElement("div");
      d.style.cssText = "position:fixed;inset:0;z-index:95;display:grid;place-items:center;text-align:center;background:rgba(40,120,170,.88);color:#fff;font-family:Bungee,'Arial Black',sans-serif";
      d.innerHTML = `<div><div style="font-size:5rem">🥶</div><div style="font-size:2rem">FROZEN!</div><div style="font-size:1.1rem;font-family:Nunito,sans-serif">${botName} froze you</div><div id="fzn" style="font-size:3.5rem">${secs}</div></div>`;
      document.body.appendChild(d); SFX.freeze();
      let n = secs; const iv = setInterval(() => { n--; const e = $("#fzn"); if (e) e.textContent = n; if (n <= 0 || S.over) { clearInterval(iv); d.remove(); resolve(); } }, 1000);
    });
  }
  async function botHits(kind){
    const M = S.me, k = D.dmg, label = {steal: "steal", freeze: "freeze", zeus: "Electric Bolt", slime: "slime curse"}[kind];
    if (M.angel > 0) { M.angel--; renderComp(); upd(); toast(`😇 Your angel blocked ${botName}'s ${label}!`, "good"); SFX.magic(); return; }
    if (kind === "steal") { const amt = Math.min(Math.max(1, Math.round(STEAL * k)), M.score); if (amt) { add("me", -amt); add("bot", amt); } FX.clip("nani"); toast(`🏴‍☠️ ${botName} stole ${amt ? amt + " 🪙" : "nothing (you had no coins)"} from you!`, "bad"); return; }
    if (kind === "freeze") { M.frozenUntil = Date.now() + 1; await frozenOverlay(Math.max(4, Math.round(FREEZE_S * k))); return; }
    if (kind === "zeus") { const lost = Math.min(Math.max(1, Math.round(ZEUS * k)), M.score); add("me", -lost); try { await window.BPNUKE.zapped({from: botName, lost}); } catch (e) {} return; }
    if (kind === "slime") { try { await window.BPNUKE.witches({victimName: "You"}); } catch (e) {} FX.clip("splat"); const stop = window.BPNUKE.slimed(); setTimeout(stop, SLIME_S * 1000 * k); toast(`🧪 ${botName} slimed you!`, "bad"); }
  }
  const BOT_W = [["p1", 1], ["p2", 1], ["p3", 1], ["dbl", .5], ["angel", 1], ["demon", .5], ["chest", 1], ["mystery", 1], ["steal", 1], ["freeze", .8], ["zeus", .5], ["slime", .5], ["nuke", .3]];
  function botSpin(force){
    const B = S.bot, M = S.me;
    const w = BOT_W.filter(([k]) => !(k === "nuke" && M.score < 4) && !(k === "demon" && B.demon)).map(([k, x]) => [k, x]);
    let r = Math.random() * w.reduce((a, [, x]) => a + x, 0), key = w[0][0]; for (const [k, x] of w) { if (r < x) { key = k; break; } r -= x; }
    if (typeof force === "string") key = force;
    exclusive(async () => {
      if (B.demon && GOOD.has(key)) { B.demon = false; const l = -add("bot", -TRAP); upd(); toast(`😈 ${botName}'s demon turned the spin into a trap! (−${l} 🪙)`, "good"); return; }
      if (/^p[123]$/.test(key)) { let n = +key[1]; if (B.dbl) { n *= 2; B.dbl = false; } add("bot", n); toast(`${botName} spun +${n} ${COIN}`); }
      else if (key === "dbl") { B.dbl = true; toast(`${botName} spun ✖️2 Double`); }
      else if (key === "angel") { if (B.demon) { B.demon = false; B.angel = ANGEL_MAX - 1; } else B.angel = ANGEL_MAX; toast(`😇 ${botName} got a guardian angel`); }
      else if (key === "demon") { if (B.angel > 0) { B.angel--; toast(`😇 ${botName}'s angel chased a demon away`); } else { B.demon = true; toast(`😈 A demon moved in on ${botName}`); } }
      else if (key === "chest" || key === "mystery") { const n = [0, 1, 1, 2, 3][Math.floor(Math.random() * 5)]; add("bot", n); toast(`${botName} opened a ${key === "chest" ? "🧰 chest" : "🎁 mystery box"}: ${n ? "+" + n + " " + COIN : "empty!"}`); }
      else if (key === "nuke") {
        try { await window.BPNUKE.cutscene({name: botName, sound: true, button: null, autoCloseMs: 6200, getMessage: async () => ({sub: `You lost some coins`})}); } catch (e) {}
        const lost = Math.floor(M.score * .5 * D.dmg); add("me", -lost); M.angel = 0; M.demon = false; renderComp(); toast(`🍩 ${botName}'s giant doughnut squashed ${lost} of your coins!`, "bad");
      }
      else await botHits(key);
      check();
    });
  }

  /* ---------- the bot's brain ---------- */
  function botTurn(){
    if (S.over) return;
    const B = S.bot, M = S.me, lead = B.score - M.score;
    let every = D.every * rnd(.75, 1.25), acc = D.acc;
    if (lead >= 4) { acc -= .15; every *= 1.3; }
    if (M.score - B.score >= 5) { acc += .05; every *= .9; }
    if (B.slimedUntil > Date.now()) { acc -= .2; every *= 1.4; }
    const wait = Math.max(0, B.frozenUntil - Date.now());
    if (wait) { bub("❄️ Brrr… frozen!"); later(botTurn, wait + 200); return; }
    bub("Hmm… 🤔");
    later(() => {
      if (Math.random() < acc) { bub("Got it! ✅"); add("bot", 1); check(); if (!S.over) later(botSpin, 600); }
      else bub("Oops 😅");
      later(botTurn, 1500);
    }, every * 1000);
  }

  window.__solo = {S, land: k => { $("#main").innerHTML = "<div id=\"dbgw\"></div>"; const cv = document.createElement("canvas"); cv.style.cssText = "width:300px;height:300px"; $("#main").appendChild(cv); FX.drawWheel(cv, slices()); return exclusive(() => landed(slices().find(x => x.k === k), cv)); }, bot: k => botSpin(k)};
  upd(); renderComp(); question(); later(tick, 1000); later(botTurn, 2500);
}
setup();
})();
