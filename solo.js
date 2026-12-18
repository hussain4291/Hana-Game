/* Hana's Game: play against a bot on one device */
(function(){
"use strict";
const $ = s => document.querySelector(s), app = $("#app");
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.random() * (b - a);
const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const Q = window.QBANK.Q;
const TOPICS = [...new Set(Q.map(q => q[0]))];
const GOAL = 20, TIME = 300;
const DIFF = { easy: {name: "Easy 🐢", every: 14, acc: .55}, medium: {name: "Medium 🐇", every: 9, acc: .75}, hard: {name: "Hard 🚀", every: 6, acc: .9} };
const BOTS = ["malik", "yasmin", "kenji", "luna"];
let ac; function blip(f, d = .12, t = "sine", v = .08) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = t; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(ac.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d); o.stop(ac.currentTime + d); } catch (e) {} }
const good = () => { blip(660, .1); setTimeout(() => blip(880, .15), 100); }, bad = () => blip(180, .25, "triangle");

const cfg = { me: LS.get("bp-av") || "yasmin", bot: "malik", diff: "easy", topics: new Set(TOPICS), timer: true };
if (!window.AV_NAME[cfg.me]) cfg.me = "yasmin";

function setup(){
  const pick = (id, list, cur) => `<div class="chips" id="${id}">${list.map(a => `<button data-v="${a}" aria-pressed="${a === cur}">${avHTML(a, 48)}${window.AV_NAME[a] ? `<small style="display:block">${window.AV_NAME[a]}</small>` : ""}</button>`).join("")}</div>`;
  app.innerHTML = `<div class="sx"><h1 class="logo" style="font-size:2.2rem">RACE THE BOT</h1>
  <p class="sub" style="text-align:center">First to <b>${GOAL} coins</b> wins!</p>
  <div class="sec"><h3>You are</h3>${pick("me", window.AV_LIST, cfg.me)}</div>
  <div class="sec"><h3>Race against</h3>${pick("bot", BOTS, cfg.bot)}</div>
  <div class="sec diff"><h3>How hard?</h3><div class="chips" id="diff">${Object.keys(DIFF).map(k => `<button data-v="${k}" aria-pressed="${k === cfg.diff}">${DIFF[k].name}</button>`).join("")}</div></div>
  <div class="sec"><h3>Topics</h3><div class="chips" id="tp">${TOPICS.map(t => `<button data-v="${esc(t)}" aria-pressed="${cfg.topics.has(t)}">${esc(t)}</button>`).join("")}</div></div>
  <div class="sec"><div class="chips"><button id="tmr" aria-pressed="${cfg.timer}">⏱️ 5 minute timer</button></div></div>
  <button class="btn primary block" id="go" style="font-size:1.5rem;width:100%;padding:16px">🏁 Start the race!</button>
  <p style="text-align:center"><a href="index.html" style="color:var(--muted)">← Back</a></p></div>`;
  const single = (id, key) => document.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => { cfg[key] = b.dataset.v; if (key === "me") LS.set("bp-av", cfg.me); document.querySelectorAll(`#${id} button`).forEach(x => x.setAttribute("aria-pressed", x === b)); });
  single("me", "me"); single("bot", "bot"); single("diff", "diff");
  document.querySelectorAll("#tp button").forEach(b => b.onclick = () => { const t = b.dataset.v; if (cfg.topics.has(t)) { if (cfg.topics.size > 1) cfg.topics.delete(t); } else cfg.topics.add(t); b.setAttribute("aria-pressed", cfg.topics.has(t)); });
  $("#tmr").onclick = () => { cfg.timer = !cfg.timer; $("#tmr").setAttribute("aria-pressed", cfg.timer); };
  $("#go").onclick = start;
}

function start(){
  const S = { me: 0, bot: 0, left: TIME, over: false, fifty: false, frozen: 0, busy: false, answered: 0 };
  const pool = shuffle(Q.filter(q => cfg.topics.has(q[0])));
  let qi = 0, timers = [];
  const later = (fn, ms) => { const t = setTimeout(() => { if (!S.over) fn(); }, ms); timers.push(t); return t; };
  const D = DIFF[cfg.diff];

  app.innerHTML = `<div class="bar">
    <div class="who"><b>${avHTML(cfg.me, 28)} You <span class="c" id="mc">0 🪙</span></b><div class="track"><i id="mt"></i></div></div>
    <div class="who bot"><b>${avHTML(cfg.bot, 28)} ${window.AV_NAME[cfg.bot]} <span class="c" id="bc">0 🪙</span></b><div class="track"><i id="bt"></i></div></div></div>
    <div class="tm" id="tm"></div><div class="botsay" id="bub"></div><div id="main"></div><div class="feed" id="feed"></div>`;
  const upd = () => { $("#mc").textContent = S.me + " 🪙"; $("#bc").textContent = S.bot + " 🪙"; $("#mt").style.width = Math.min(100, S.me / GOAL * 100) + "%"; $("#bt").style.width = Math.min(100, S.bot / GOAL * 100) + "%"; };
  const feed = t => { const f = $("#feed"); if (f) f.textContent = t; };
  const bub = t => { const b = $("#bub"); if (b) b.textContent = t; };
  const fmt = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const tick = () => { if (S.over) return; if (cfg.timer) { S.left--; $("#tm").textContent = "⏱️ " + fmt(S.left); if (S.left <= 0) return finish(); } else $("#tm").textContent = "First to " + GOAL + "!"; later(tick, 1000); };
  $("#tm").textContent = cfg.timer ? "⏱️ " + fmt(S.left) : "First to " + GOAL + "!";

  function check(){ upd(); if (S.me >= GOAL || S.bot >= GOAL) finish(); }
  function finish(){
    if (S.over) return; S.over = true; timers.forEach(clearTimeout);
    const win = S.me > S.bot, tie = S.me === S.bot;
    if (win) { good(); setTimeout(() => blip(1040, .3), 250); }
    app.innerHTML = `<div class="end"><div class="big">${win ? "🏆" : tie ? "🤝" : "💪"}</div>
      <h1 class="logo" style="font-size:2rem">${win ? "YOU WON!" : tie ? "IT'S A TIE!" : "SO CLOSE!"}</h1>
      <p class="sub">${win ? "MashaAllah! Amazing job! 🌟" : tie ? "Wow, exactly the same!" : "Good try! Let's race again 💗"}</p>
      <p style="font-size:1.4rem">${avHTML(cfg.me, 36)} ${S.me} 🪙 &nbsp;vs&nbsp; ${avHTML(cfg.bot, 36)} ${S.bot} 🪙</p>
      <button class="btn primary block" id="again" style="font-size:1.4rem;width:100%;padding:16px">🔁 Race again</button>
      <p><a href="solo.html" style="color:var(--muted)" id="chg">Change settings</a> · <a href="index.html" style="color:var(--muted)">Home</a></p></div>`;
    $("#again").onclick = start; $("#chg").onclick = e => { e.preventDefault(); setup(); };
    if (win) confetti();
  }

  function question(){
    if (S.over) return; S.busy = false;
    const q = pool[qi++ % pool.length], [topic, text, opts, ans] = q;
    let order = shuffle(opts.map((_, i) => i));
    const gone = S.fifty ? shuffle(order.filter(o => o !== ans)).slice(0, 1) : []; S.fifty = false;
    $("#main").innerHTML = `<div class="qc"><span class="tag">${esc(topic)}</span> <button class="speak" id="spk">🔊 Read to me</button>
      <p class="qtext">${esc(text)}</p><div class="opts">${order.map((o, i) => `<button class="opt ${gone.includes(o) ? "gone" : ""}" data-o="${o}"><span class="l">${"ABC"[i]}</span><span>${esc(opts[o])}</span></button>`).join("")}</div></div>`;
    $("#spk").onclick = () => { try { const clean = t => String(t).replace(/\p{Extended_Pictographic}|\uFE0F|\u20E3/gu, " ").replace(/\s+/g, " ").trim(); speechSynthesis.cancel(); [clean(text)].concat(order.map((o, i) => "ABC"[i] + ". " + clean(opts[o]))).forEach(t => { const u = new SpeechSynthesisUtterance(t); u.rate = .85; speechSynthesis.speak(u); }); } catch (e) {} };
    document.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      if (S.busy || S.over) return; S.busy = true; try { speechSynthesis.cancel(); } catch (e) {}
      const o = +b.dataset.o, ok = o === ans;
      b.classList.add(ok ? "good" : "bad");
      if (!ok) document.querySelector(`.opt[data-o="${ans}"]`).classList.add("good");
      if (ok) { good(); S.me++; check(); if (!S.over) later(() => spin("me"), 700); }
      else { bad(); feed("Not quite! The answer is highlighted 💗"); later(question, 2200); }
    });
  }

  /* wheel */
  const SEG = [
    {k: "c1", l: "+1", c: "#3B82F6"}, {k: "steal", l: "Steal", c: "#E0A800"}, {k: "c2", l: "+2", c: "#22A06B"}, {k: "freeze", l: "Freeze", c: "#7C5CE0"},
    {k: "chest", l: "Chest", c: "#C2410C"}, {k: "fifty", l: "50/50", c: "#E0467C"}, {k: "c3", l: "+3", c: "#0E9AA7"}, {k: "game", l: "Game", c: "#6D28D9"},
    {k: "angel", l: "Angel", c: "#8AA0C8"}, {k: "donut", l: "Doughnut", c: "#F0A020"}
  ];
  function pickSeg(who){
    const w = SEG.map(s => s.k === "donut" ? .5 : 1);
    if (who === "bot") { w[SEG.findIndex(s => s.k === "game")] = 0; w[SEG.findIndex(s => s.k === "fifty")] = 0; w[SEG.findIndex(s => s.k === "donut")] = 0; w[SEG.findIndex(s => s.k === "chest")] = .5; }
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while (r > w[i]) { r -= w[i]; i++; } return i;
  }
  function effect(who, seg){
    const other = who === "me" ? "bot" : "me", nm = who === "me" ? "You" : window.AV_NAME[cfg.bot], k = seg.k;
    const add = n => { S[who] += n; };
    let msg = "";
    if (k === "c1") { add(1); msg = nm + " got +1 🪙"; }
    else if (k === "c2") { add(2); msg = nm + " got +2 🪙"; }
    else if (k === "c3") { add(3); msg = nm + " got +3 🪙"; }
    else if (k === "chest") { const n = 2 + Math.floor(Math.random() * 3); add(n); msg = nm + " opened a chest: +" + n + " 🪙 🎁"; }
    else if (k === "angel") { add(2); msg = nm + " got an angel 😇 +2 🪙"; }
    else if (k === "steal") { if (S[other] > 0 && (who === "me" || S.me > 2)) { S[other]--; add(1); msg = nm + " stole 1 🪙!"; } else { add(1); msg = nm + " got +1 🪙"; } }
    else if (k === "freeze") { if (who === "me") { S.frozen = Date.now() + 10000; msg = "You froze " + window.AV_NAME[cfg.bot] + " for 10 seconds ❄️"; } else { add(1); msg = nm + " got +1 🪙"; } }
    else if (k === "fifty") { S.fifty = true; msg = "50/50! One wrong answer will disappear 🪄"; }
    return msg;
  }
  function spin(who, done){
    if (S.over) return;
    if (who === "bot") { const seg = SEG[pickSeg("bot")]; const m = effect("bot", seg); feed(window.AV_NAME[cfg.bot] + " spun: " + seg.l + ". " + m); S.bot = Math.max(0, S.bot); check(); return; }
    S.busy = true;
    const n = SEG.length, deg = 360 / n, idx = pickSeg("me"), seg = SEG[idx];
    const grad = SEG.map((s, i) => `${s.c} ${i * deg}deg ${(i + 1) * deg}deg`).join(",");
    $("#main").innerHTML = `<p class="qtext" style="text-align:center">Spin the wheel! 🎡</p><div class="wheelw"><div class="ptr">▼</div><div class="wheel" id="wh" style="background:conic-gradient(${grad})">${SEG.map((s, i) => `<span style="transform:rotate(${i * deg + deg / 2 - 90}deg) translate(${"min(26vw,100px)"},-6px)">${s.l}</span>`).join("")}</div></div>
      <button class="btn primary block" id="sp" style="width:100%;font-size:1.5rem;padding:14px">🎡 SPIN</button>`;
    $("#sp").onclick = () => {
      $("#sp").disabled = true; blip(400, .3, "square", .04);
      const target = 360 * 5 + (360 - (idx * deg + deg / 2));
      $("#wh").style.transform = `rotate(${target}deg)`;
      later(async () => {
        if (seg.k === "donut") {
          good();
          try { await window.BPNUKE.cutscene({name: "You", sound: false, button: null, autoCloseMs: 6200, getMessage: async () => ({sub: "A giant doughnut squashed the building! +5 🪙"})}); } catch (e) {}
          S.me += 5; feed("Giant doughnut! +5 🪙 🍩"); check(); if (!S.over) later(question, 500); return;
        }
        if (seg.k === "game") {
          feed("Mini game time! 🎮");
          const el = document.createElement("div"); void el;
          try { window.BPMG.open(Math.random() < .5 ? "stars" : "feed", r => { S.me += (r === false || r === 0) ? 1 : 3; feed("Mini game bonus! 🌟"); check(); if (!S.over) later(question, 400); }); } catch (e) { S.me += 2; check(); later(question, 300); }
          return;
        }
        feed(effect("me", seg)); check(); if (!S.over) later(question, 2000);
      }, 3400);
    };
  }

  /* bot loop */
  function botTurn(){
    if (S.over) return;
    const lead = S.bot - S.me;
    let every = D.every * rnd(.75, 1.25), acc = D.acc;
    if (lead >= 4) { acc -= .15; every *= 1.3; }
    if (S.me - S.bot >= 5) { acc += .05; every *= .9; }
    const wait = Math.max(0, S.frozen - Date.now());
    if (wait) { bub("❄️ Brrr… frozen!"); later(botTurn, wait + 200); return; }
    bub("Hmm… 🤔");
    later(() => {
      if (Math.random() < acc) { bub("Got it! ✅"); S.bot++; check(); if (!S.over) later(() => spin("bot"), 600); }
      else bub("Oops 😅");
      later(botTurn, 1500);
    }, every * 1000);
  }

  function confetti(){
    for (let i = 0; i < 40; i++) { const s = document.createElement("span"); s.textContent = ["🎉", "⭐", "🌙", "🍩", "💗"][i % 5]; s.style.cssText = `position:fixed;top:-30px;left:${Math.random() * 100}vw;font-size:${rnd(18, 36)}px;transition:transform ${rnd(2, 4)}s linear,opacity 4s;z-index:99;pointer-events:none`; document.body.appendChild(s); requestAnimationFrame(() => { s.style.transform = `translateY(${innerHeight + 60}px) rotate(${rnd(-360, 360)}deg)`; s.style.opacity = 0; }); setTimeout(() => s.remove(), 4500); }
  }

  upd(); question(); later(tick, 1000); later(botTurn, 2500);
}
setup();
})();
