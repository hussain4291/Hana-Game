/* Shared visuals/sounds extracted from the family game (play.js) so solo mode looks identical. */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ANGEL_MAX = 2;
let wheelRot = 0, fxBusy = false;
function drawCoin(c, x, y, r){
  const g = c.createRadialGradient(x - r * .35, y - r * .35, 1, x, y, r); g.addColorStop(0, "#FFF6B0"); g.addColorStop(.45, "#FFCB2E"); g.addColorStop(1, "#B07A00");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = "#8A5A00"; c.lineWidth = 1.5; c.stroke();
  c.strokeStyle = "rgba(176,122,0,.7)"; c.beginPath(); c.arc(x, y, r * .66, 0, 7); c.stroke();
  c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(x - r * .3, y - r * .38, r * .28, r * .14, -.5, 0, 7); c.fill();
}

/* ---------- characters ---------- */
const ANGEL = `<svg viewBox="0 0 120 130" aria-label="Guardian angel">
  <ellipse cx="60" cy="13" rx="19" ry="5.5" fill="none" stroke="#FFD84D" stroke-width="4"/>
  <path d="M48 62 C18 30 2 52 8 80 C22 76 36 74 48 72Z" fill="#FFF" stroke="#C9D6F2" stroke-width="2"/>
  <path d="M72 62 C102 30 118 52 112 80 C98 76 84 74 72 72Z" fill="#FFF" stroke="#C9D6F2" stroke-width="2"/>
  <path d="M44 60 L76 60 L90 118 L30 118Z" fill="#F4F7FF" stroke="#BFD0F0" stroke-width="2"/>
  <rect x="45" y="72" width="30" height="5" rx="2" fill="#FFD84D"/>
  <path d="M46 66 L28 82" stroke="#F6C9A8" stroke-width="5" stroke-linecap="round"/><path d="M74 66 L94 84" stroke="#F6C9A8" stroke-width="5" stroke-linecap="round"/>
  <path d="M10 76 L36 70 L38 96 C34 108 24 113 21 115 C14 109 8 102 8 92Z" fill="#3D7BFF" stroke="#FFD84D" stroke-width="3"/>
  <path d="M23 81 l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" fill="#FFD84D"/>
  <path d="M100 56 Q120 86 100 116" fill="none" stroke="#8A5A2B" stroke-width="4"/><line x1="100" y1="56" x2="100" y2="116" stroke="#EEE" stroke-width="1.5"/>
  <line x1="84" y1="86" x2="114" y2="86" stroke="#8A5A2B" stroke-width="2.5"/><path d="M114 86 l-6 -4 v8z" fill="#C0C6D0"/>
  <circle cx="60" cy="42" r="17" fill="#F6C9A8"/>
  <path d="M42 44 C40 20 80 20 78 44 C76 32 70 27 60 27 C50 27 44 32 42 44Z" fill="#F2C14E"/><path d="M42 44 C40 52 42 58 46 60 L46 44Z M78 44 C80 52 78 58 74 60 L74 44Z" fill="#F2C14E"/>
  <circle cx="54" cy="43" r="2.3" fill="#2A2A40"/><circle cx="66" cy="43" r="2.3" fill="#2A2A40"/>
  <circle cx="50" cy="49" r="3" fill="#FF9BB0" opacity=".6"/><circle cx="70" cy="49" r="3" fill="#FF9BB0" opacity=".6"/>
  <path d="M55 50 Q60 55 65 50" fill="none" stroke="#B0506A" stroke-width="2" stroke-linecap="round"/></svg>`;
function DEMON(state){
  const eyes = state === "sleep" ? `<path d="M34 56 q6 5 12 0 M54 56 q6 5 12 0" stroke="#3A0010" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : state === "scared" ? `<ellipse cx="40" cy="55" rx="8" ry="10" fill="#FFF"/><ellipse cx="60" cy="55" rx="8" ry="10" fill="#FFF"/><circle cx="40" cy="56" r="2.5"/><circle cx="60" cy="56" r="2.5"/><path d="M32 42 l12 4 M68 42 l-12 4" stroke="#3A0010" stroke-width="3"/>`
    : `<ellipse cx="40" cy="55" rx="7" ry="6" fill="#FFF"/><ellipse cx="60" cy="55" rx="7" ry="6" fill="#FFF"/><circle cx="42" cy="56" r="3"/><circle cx="58" cy="56" r="3"/><path d="M31 46 l13 5 M69 46 l-13 5" stroke="#3A0010" stroke-width="3.5" stroke-linecap="round"/>`;
  const mouth = state === "sleep" ? `<ellipse cx="50" cy="73" rx="3.5" ry="2.5" fill="#3A0010"/>`
    : state === "scared" ? `<path d="M38 74 q4 -4 8 0 q4 4 8 0 q4 -4 8 0" stroke="#3A0010" stroke-width="3" fill="none"/>`
    : `<path d="M34 68 Q50 92 66 68Z" fill="#3A0010"/><path d="M38 69 l4 6 l3 -6z M55 69 l4 6 l3 -6z" fill="#FFF"/>`;
  return `<svg viewBox="0 0 100 100" aria-label="Demon">
    <path d="M70 80 C94 86 96 62 86 58" stroke="#B0102A" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M86 58 l-5 -9 l10 3z" fill="#B0102A"/>
    <path d="M26 58 C8 44 6 64 14 72 C18 66 22 64 26 66Z M74 58 C92 44 94 64 86 72 C82 66 78 64 74 66Z" fill="#7A0A1E"/>
    <ellipse cx="50" cy="62" rx="28" ry="26" fill="#E0283F"/>
    <path d="M30 44 L22 18 L42 38Z M70 44 L78 18 L58 38Z" fill="#F5E6C8" stroke="#C9B48A" stroke-width="1.5"/>
    <ellipse cx="38" cy="88" rx="8" ry="4" fill="#7A0A1E"/><ellipse cx="62" cy="88" rx="8" ry="4" fill="#7A0A1E"/>
    ${eyes}${mouth}</svg>`;
}
const SANDAL = `<svg viewBox="0 0 40 60" width="40"><ellipse cx="20" cy="32" rx="14" ry="26" fill="#3D9BFF" stroke="#1A4F9A" stroke-width="2"/><path d="M8 30 Q20 14 32 30" stroke="#FFD23F" stroke-width="5" fill="none"/><circle cx="20" cy="17" r="3" fill="#FFD23F"/></svg>`;
let AC = null;
function ac(){ if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state !== "running") { try { AC.resume(); } catch (e) {} } return AC; }
function tone(f, start, dur, type = "sine", vol = .15, f2){
  const a = ac(); if (!a) return;
  const t = a.currentTime + start, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
}
// sound clips: NANI! when someone is robbed, a paint splat when someone is slimed, an electric shock for the Electric Bolt
const CLIPS = {};
function clip(name){ try { let a = CLIPS[name]; if (!a) { a = CLIPS[name] = new Audio(name + ".mp3"); a.preload = "auto"; } a.currentTime = 0; a.volume = 1; a.play().catch(() => {}); } catch (e) {} }
const SITE = location.href.split(/[?#]/)[0].replace(/\/[^\/]*$/, ""), YTOK = (new URLSearchParams(location.search).get("y") || "13").toLowerCase();
const SFX = {
  click(){ tone(700, 0, .05, "triangle", .1); }, tick(){ tone(1400, 0, .03, "square", .05); },
  correct(){ [660, 880, 1320].forEach((f, i) => tone(f, i * .09, .2, "sine", .16)); }, wrong(){ tone(220, 0, .3, "sawtooth", .1, 140); },
  coins(){ [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * .07, .16, "triangle", .12)); },
  womp(){ tone(300, 0, .25, "sawtooth", .1, 150); tone(200, .22, .4, "sawtooth", .1, 90); },
  win(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .25, "square", .08)); },
  alarm(){ for (let i = 0; i < 4; i++) { tone(880, i * .25, .12, "square", .09); tone(660, i * .25 + .12, .12, "square", .09); } },
  boom(){ tone(120, 0, .6, "sawtooth", .2, 40); },
  freeze(){ [2093, 1760, 1568, 1319, 1175].forEach((f, i) => tone(f, i * .07, .4, "sine", .08)); },
  laugh(){ [0, .22, .44, .66].forEach((t, i) => { tone(330 - i * 20, t, .16, "sawtooth", .12, 250 - i * 20); }); },
  magic(){ [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, i * .08, .5, "sine", .09)); },
  thwack(){ tone(160, 0, .12, "square", .18, 70); tone(900, 0, .05, "triangle", .1); },
  snore(){ tone(110, 0, .6, "sawtooth", .05, 90); }
};
SFX.__tone = tone;
window.BP_SFX = SFX;
const BASE_SLICES = [
  {k: "p1", l: "+1", c: "#3D9BFF"}, {k: "steal", l: "Steal", i: "🏴‍☠️", c: "#E0A800"}, {k: "p2", l: "+2", c: "#2FB86A"}, {k: "demon", l: "Demon", i: "😈", c: "#A0002E"},
  {k: "chest", l: "Treasure", i: "🧰", c: "#C77700"}, {k: "angel", l: "Angel", i: "😇", c: "#E8EEFF", ink: "#0A1A3D"}, {k: "p1", l: "+1", c: "#3D9BFF"},
  {k: "freeze", l: "Freeze", i: "❄️", c: "#5FD3F0", ink: "#06304A"}, {k: "p3", l: "+3", c: "#9B5DE5"}, {k: "p2", l: "+2", c: "#2FB86A"},
  {k: "nuke", l: "DOUGHNUT", i: "🍩", c: "#FFD400", ink: "#5A1A40"}, {k: "dbl", l: "Double", i: "✖️", c: "#FF7A2F"}, {k: "zeus", l: "Bolt", i: "⚡", c: "#2A3B8F"},
  {k: "demon", l: "Demon", i: "😈", c: "#A0002E"}, {k: "fifty", l: "50/50", i: "🎯", c: "#FF4F8B"}, {k: "mystery", l: "Mystery", i: "🎁", c: "#7A2FD9"}, {k: "slime", l: "Slime", i: "🧪", c: "#1E9E3A"},
  {k: "p2", l: "+2", c: "#2FB86A"}, {k: "angel", l: "Angel", i: "😇", c: "#E8EEFF", ink: "#0A1A3D"}, {k: "ext", l: "EXTINCT", i: "☄️", c: "#1A0A00", ink: "#FF8A3A", w: .6},
  {k: "p1", l: "+1", c: "#3D9BFF"}, {k: "mg", l: "Mini game", i: "🎮", c: "#4B2FD9"}
];
const wOf = s => s.w || 1;
function sliceAngles(S){ const tot = S.reduce((a, s) => a + wOf(s), 0); let acc = 0; return S.map(s => { const a0 = acc / tot * 360; acc += wOf(s); return [a0, acc / tot * 360]; }); }
const TRAP_SLICES = BASE_SLICES.map((s, i) => ({k: "trap", l: "TRAP", i: "💀", c: i % 2 ? "#2A0008" : "#7A0016"}));
function drawWheel(cv, S){
  S = S || slices();
  const n = S.length, dpr = window.devicePixelRatio || 1, size = cv.clientWidth;
  cv.width = size * dpr; cv.height = size * dpr;
  const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = size / 2, ang = sliceAngles(S);
  S.forEach((s, i) => {
    const a0 = -Math.PI / 2 + ang[i][0] * Math.PI / 180, seg = (ang[i][1] - ang[i][0]) * Math.PI / 180;
    c.beginPath(); c.moveTo(r, r); c.arc(r, r, r, a0, a0 + seg); c.closePath(); c.fillStyle = s.c; c.fill();
    c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 2; c.stroke();
    c.save(); c.translate(r, r); c.rotate(a0 + seg / 2); c.textAlign = "right"; c.textBaseline = "middle"; c.fillStyle = s.ink || "#FFF";
    c.font = `900 ${Math.round(size * .04)}px Nunito, sans-serif`; c.fillText(s.l, r - size * .035, 0);
    if (s.i) { c.font = `${Math.round(size * .045)}px sans-serif`; c.fillText(s.i, r - size * .25, 0); }
    else drawCoin(c, r - size * .27, 0, size * .022);
    c.restore();
  });
  c.beginPath(); c.arc(r, r, size * .09, 0, 7); c.fillStyle = "#0A1A3D"; c.fill(); c.lineWidth = 4; c.strokeStyle = "#FFD23F"; c.stroke();
}
function fxOn(){ const f = $("#fx"); f.className = "on"; f.innerHTML = ""; f.style.background = ""; fxBusy = true; return f; }
function fxOff(){ const f = $("#fx"); f.className = ""; f.innerHTML = ""; f.style.background = ""; fxBusy = false; }
function sprite(f, html, w, x, y){ const d = document.createElement("div"); d.className = "sp"; d.style.width = w + "px"; d.innerHTML = html; d.style.transform = `translate(${x}px,${y}px)`; f.appendChild(d); return d; }
const place = (d, x, y, extra = "") => { d.style.transform = `translate(${x}px,${y}px) ${extra}`; };
function pop(f, text, x, y, color){ const p = document.createElement("div"); p.className = "pop"; p.textContent = text; p.style.left = x + "px"; p.style.top = y + "px"; if (color) p.style.color = color; f.appendChild(p); setTimeout(() => p.remove(), 900); }
function sparkles(f, x, y, n = 18){ for (let i = 0; i < n; i++) { const s = document.createElement("span"); s.className = "sparkle"; s.textContent = i % 3 ? "✦" : "✨"; const a = Math.random() * 7, d = 40 + Math.random() * 110; s.style.left = x + "px"; s.style.top = y + "px"; s.style.setProperty("--dx", Math.cos(a) * d + "px"); s.style.setProperty("--dy", Math.sin(a) * d + "px"); s.style.animationDelay = (Math.random() * .4) + "s"; f.appendChild(s); setTimeout(() => s.remove(), 1900); } }
function anim(ms, step){ return new Promise(res => { const t0 = performance.now(); (function f(now){ const t = now - t0; step(Math.min(t, ms), t); if (t < ms) requestAnimationFrame(f); else res(); })(t0); }); }
async function demonArrives(){
  const f = fxOn(), W = innerWidth, H = innerHeight;
  f.innerHTML = `<div class="txt">😈 A demon has moved in…</div>`;
  const d = sprite(f, DEMON("awake"), 110, W / 2 - 55, -140);
  await anim(700, t => place(d, W / 2 - 55, -140 + (H * .4 + 140) * Math.min(1, t / 600) - (t > 600 ? Math.sin((t - 600) / 100 * Math.PI) * 20 : 0)));
  SFX.laugh(); f.insertAdjacentHTML("beforeend", `<div class="bubble" style="left:${Math.min(W - 160, W / 2 + 40)}px; top:${H * .4 - 10}px">heh heh…</div>`);
  await sleep(900); d.innerHTML = DEMON("sleep"); SFX.snore();
  f.querySelector(".bubble").textContent = "*yawn* … zzz";
  await anim(700, t => { const k = t / 700; place(d, (W / 2 - 55) * (1 - k) + 8 * k, H * .4 + (H - 120 - H * .4) * k, `scale(${1 - .22 * k})`); });
  fxOff();
}
// the angel flies in (or powers up if she's already here)
async function angelArrives(refill){
  const f = fxOn(), W = innerWidth, H = innerHeight;
  if (refill) {
    $("#comp").innerHTML = "";
    f.innerHTML = `<div class="beam" style="right:-24px"></div><div class="txt">⚡ Your angel is FULLY CHARGED! 🛡️🛡️</div>`;
    const a = sprite(f, ANGEL, 96, W - 104, H - 150);
    SFX.magic(); sparkles(f, W - 56, H - 100, 24);
    await anim(1800, t => place(a, W - 104, H - 150 - Math.sin(t / 1800 * Math.PI) * 60, `rotate(${t / 1800 * 360}deg) scale(${1 + .4 * Math.sin(t / 1800 * Math.PI)})`));
    return fxOff();
  }
  f.innerHTML = `<div class="txt">😇 A guardian angel is protecting you!</div>`;
  const a = sprite(f, ANGEL, 150, W / 2 - 75, -200);
  SFX.magic();
  await anim(700, t => place(a, W / 2 - 75, -200 + (H * .3 + 200) * (t / 700)));
  sparkles(f, W / 2, H * .3 + 80, 22); await sleep(900);
  await anim(700, t => { const k = t / 700; place(a, (W / 2 - 75) * (1 - k) + (W - 120) * k, H * .3 + (H - 170 - H * .3) * k, `scale(${1 - .4 * k})`); });
  fxOff();
}
// she chases the demon around the screen, throwing sandals: 2 hits and he runs away
async function angelChase(){
  const f = fxOn(), W = innerWidth, H = innerHeight;
  $("#comp").innerHTML = "";
  f.style.background = "rgba(4,12,32,.45)";
  f.innerHTML = `<div class="txt">😇 Your angel is chasing the demon away!</div>`;
  const d = sprite(f, DEMON("scared"), 90, 20, H - 130), a = sprite(f, ANGEL, 110, W - 120, H - 160);
  let dx = 20, dy = H - 130, ax = W - 120, ay = H - 160, hits = 0, flash = 0;
  const throwAt = [800, 2100], thrown = [];
  await anim(4400, t => {
    if (t < 3000) { dx = W * .5 - 45 + Math.sin(t / 360) * W * .34; dy = H * .45 + Math.sin(t / 230) * H * .14; }
    else dx = Math.min(dx, W * .5) - (t - 3000) * .9;
    ax += ((t < 3800 ? dx + 110 : W - 120) - ax) * .07; ay += ((t < 3800 ? dy - 40 : H - 160) - ay) * .07;
    if (flash > 0) flash -= 16;
    place(d, dx, dy, `${flash > 0 ? "scale(1.15)" : ""} rotate(${Math.sin(t / 60) * 8}deg)`); d.style.filter = flash > 0 ? "brightness(3)" : "";
    place(a, ax, ay);
    throwAt.forEach((at, i) => {
      if (t >= at && !thrown[i]) { const s = sprite(f, SANDAL, 38, ax, ay + 40); thrown[i] = {s, x0: ax, y0: ay + 40, t0: t}; tone(600, 0, .1, "triangle", .08, 300); }
      const th = thrown[i]; if (!th || th.done) return;
      const k = Math.min(1, (t - th.t0) / 420);
      place(th.s, th.x0 + (dx + 30 - th.x0) * k, th.y0 + (dy + 20 - th.y0) * k - Math.sin(k * Math.PI) * 60, `rotate(${k * 900}deg)`);
      if (k >= 1) { th.done = true; th.s.remove(); hits++; flash = 220; SFX.thwack(); pop(f, hits === 2 ? "OW!! 😭" : "OW!", dx + 20, dy - 20); }
    });
    if (t > 3000 && !f.querySelector(".bubble")) f.insertAdjacentHTML("beforeend", `<div class="bubble" style="left:16px; top:${H * .3}px">I'll be back!! 😤</div>`);
  });
  fxOff();
}
// the demon wakes up, grabs your wheel and spins it onto a TRAP
async function demonTrap(cv){
  const f = fxOn(), W = innerWidth, H = innerHeight, r = cv.getBoundingClientRect();
  $("#comp").innerHTML = "";
  const d = sprite(f, DEMON("awake"), 100, 10, H - 130);
  f.insertAdjacentHTML("beforeend", `<div class="txt">😈 The demon woke up!</div>`);
  await sleep(500); d.innerHTML = DEMON("laugh"); SFX.laugh();
  f.insertAdjacentHTML("beforeend", `<div class="bubble" style="left:20px; top:${H - 190}px">MWAHAHAHA!</div>`);
  await sleep(700);
  const tx = r.left + r.width / 2 - 50, ty = r.top + r.height / 2 - 50;
  await anim(600, t => { const k = t / 600; place(d, 10 + (tx - 10) * k, H - 130 + (ty - H + 130) * k - Math.sin(k * Math.PI) * 120); });
  drawWheel(cv, TRAP_SLICES); SFX.laugh();
  wheelRot += 360 * 4 + 9;
  cv.style.transition = "transform 1.8s cubic-bezier(.15,.85,.2,1)"; requestAnimationFrame(() => { cv.style.transform = `rotate(${wheelRot}deg)`; });
  await anim(1900, t => place(d, tx, ty, `rotate(${t * .9}deg)`));
  cv.style.transition = "none";
  await anim(500, t => place(d, tx - (t / 500) * W, ty - (t / 500) * 200));
  fxOff();
}
// shown on the attacker's screen when the victim's angel blocks them
async function angelSpell(victimName){
  const f = fxOn(), W = innerWidth, H = innerHeight;
  f.style.background = "rgba(20,30,70,.6)";
  f.innerHTML = `<div class="txt">😇 ${esc(victimName)}'s angel appears…</div>`;
  const a = sprite(f, ANGEL, 180, W, H * .3);
  SFX.magic();
  await anim(600, t => place(a, W - (W / 2 + 90) * (t / 600), H * .3));
  sparkles(f, W / 2, H * .3 + 90, 30); setTimeout(() => sparkles(f, W / 2, H * .3 + 90, 30), 500);
  await anim(1100, t => place(a, W / 2 - 90, H * .3 - Math.sin(t / 1100 * Math.PI) * 30, `rotate(${Math.sin(t / 120) * 6}deg)`));
  const wf = document.createElement("div"); wf.className = "whiteflash"; f.appendChild(wf); tone(2093, 0, .8, "sine", .12);
  await sleep(150); wf.style.opacity = "0";
  f.querySelector(".txt").textContent = `BLOCKED by ${victimName}'s angel!`;
  await sleep(1500); fxOff();
}

window.BPFX = {ANGEL, DEMON, SANDAL, SFX, tone, ac, clip, BASE_SLICES, sliceAngles, wOf, TRAP_SLICES, drawWheel, fxOn, fxOff, demonArrives, angelArrives, angelChase, demonTrap, angelSpell, sparkles, pop, anim, sprite, place,
  getRot: () => wheelRot, setRot: v => { wheelRot = v; }, busy: () => fxBusy};
})();
