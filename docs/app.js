{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const P = Object.fromEntries(PHRASES.map(p => [p.id, p])), L = Object.fromEntries(LETTERS.map(l => [l.id, l]));
const get = id => P[id] || L[id];
const SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l6 5V4L8 9zM17 8a5 5 0 0 1 0 8l-1-1.6a3.2 3.2 0 0 0 0-4.8z"/></svg>';

/* ---------- saved state: this browser first, then the account copy ---------- */
const KEY = 'koreanscroll.v1';
let S = { cards: {}, saved: {}, set: { rr: true, auto: false, t: 0 }, days: {}, wiped: 0, read: { j: {}, l: {} } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.cards) S = { ...S, ...o, set: { ...S.set, ...o.set } }; } catch (e) {}
let doc = null, timer = 0;
const plain = () => JSON.parse(JSON.stringify(S));
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  if (doc) { clearTimeout(timer); timer = setTimeout(push, 1500); }
  badge();
}
async function push() { try { await doc.set(plain()); } catch (e) { $('sync').textContent = 'Progress is saved in this browser. The account copy could not be updated just now.'; } }
function merge(o) {
  const w = Math.max(S.wiped || 0, o.wiped || 0), out = {}, sv = {};
  for (const src of [o, S]) {
    for (const [k, c] of Object.entries(src.cards || {})) if (c.t > w && (!out[k] || c.t >= out[k].t)) out[k] = { ...c };
    for (const [k, c] of Object.entries(src.saved || {})) if (!sv[k] || c.t >= sv[k].t) sv[k] = { ...c };
  }
  const rd = { j: {}, l: {} };
  for (const src of [o.read, S.read]) if (src) {
    for (const [k, c] of Object.entries(src.j || {})) if (c.t > w && (!rd.j[k] || c.t >= rd.j[k].t)) rd.j[k] = { ...c };
    for (const [k, t] of Object.entries(src.l || {})) if (t > w) rd.l[k] = Math.max(t, rd.l[k] || 0);
  }
  S = { read: rd, cards: out, saved: sv, set: (o.set && (o.set.t || 0) > (S.set.t || 0)) ? { ...S.set, ...o.set } : S.set, days: { ...(o.days || {}), ...S.days }, wiped: w };
}
async function connect() {
  if (!window.claude || !claude.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const d = db.doc('data/users/' + id + '/progress');
    const snap = await d.get();
    if (snap.metadata && snap.metadata.fromCache) return;
    if (snap.exists) merge(snap.data());
    doc = d; $('sync').textContent = 'Progress is saved to your account, so it follows you between phone and laptop.';
    persist(); paint(); K.readHome();
  } catch (e) {}
}

/* ---------- spaced repetition ---------- */
const GAP = [10 / 60, 6, 24, 72, 168];          // hours after 0, 1, 2… correct answers in a row
const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function meet(id) { if (!S.cards[id]) { const t = Date.now(); S.cards[id] = { b: 0, due: t + 6e5, t }; S.days[dayKey()] = 1; persist(); } }
function grade(id, ok) {
  if (!get(id)) return;
  const c = S.cards[id] || { b: 0 }, t = Date.now(), b = ok ? Math.min(c.b + 1, 4) : 0;
  S.cards[id] = { b, due: t + GAP[b] * 36e5, t }; S.days[dayKey()] = 1; persist();
}
const due = () => Object.keys(S.cards).filter(k => get(k) && S.cards[k].due <= Date.now()).sort((a, b) => S.cards[a].due - S.cards[b].due);
function badge() { const n = due().length; $('badge').hidden = !n; $('badge').textContent = n; }

/* ---------- sound ---------- */
let clips = null, run = 0; const urls = {}, au = new Audio();
const loading = fetch('audio.json').then(r => r.ok ? r.json() : Promise.reject()).then(a => { clips = new Map(a); }).catch(() => { clips = new Map(); });
const wait = ms => new Promise(r => setTimeout(r, ms));
function clip(t) {
  if (urls[t]) return urls[t];
  const b = clips && clips.get(t); if (!b) return null;
  const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return urls[t] = URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' }));
}
function voice(t, rate) {                        // resolves when the words have been spoken
  return new Promise(res => {
    const u = clip(t);
    if (u) {
      au.src = u; au.defaultPlaybackRate = au.playbackRate = rate; au.preservesPitch = true;
      au.onended = () => res(true); au.onpause = () => { if (!au.ended) res(false); }; au.onerror = () => res(false);
      au.play().catch(() => res(false));
    } else if (window.speechSynthesis) {
      const m = new SpeechSynthesisUtterance(t); m.lang = 'ko-KR'; m.rate = rate * .9; m.onend = () => res(true); m.onerror = () => res(false);
      speechSynthesis.cancel(); speechSynthesis.speak(m);
    } else res(false);
  });
}
async function speak(list, el, rate = 1, gap = 60) {
  const me = ++run; au.pause(); document.querySelectorAll('.on-air').forEach(e => e.classList.remove('on-air'));
  if (!clips) await loading;
  if (me !== run) return;
  el && el.classList.add('on-air');
  for (const t of [].concat(list)) { if (me !== run) break; await voice(t, rate); await wait(gap); }
  el && el.classList.remove('on-air');
}
async function repeat(t, btn) {                  // hear it slowly, say it in the gap, hear it again
  const me = ++run, was = 'Repeat after me', set = s => { btn.textContent = s; }; au.pause();
  if (!clips) await loading;
  for (const [rate, turn] of [[.7, 1], [1, 1], [1, 0]]) {
    if (me !== run) break;
    set('Listen'); const t0 = Date.now(); await voice(t, rate); if (me !== run) break;
    if (turn) { set('Your turn'); await wait(Math.max(1500, (Date.now() - t0) * 1.35)); }
  }
  set(was);
}

/* ---------- reading blocks ---------- */
const I = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'], IS = 'g kk n d tt r m b pp s ss - j jj ch k t p h'.split(' ');
const V = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'], VS = 'a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'.split(' ');
const F = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'], FS = ['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
function split(ch) { const n = ch.charCodeAt(0) - 0xAC00; if (n < 0 || n > 11171) return null; const i = n / 588 | 0, v = (n % 588) / 28 | 0, f = n % 28; return { i, v, f, w: (i === 11 ? '' : IS[i]) + VS[v] + FS[f] }; }
function readTiles(p) {
  const s = p.rr.split(/[^a-z]+/).filter(Boolean); let k = 0;
  return [...p.ko].map(c => c === ' ' ? '<span class="gap"></span>' : split(c) ? `<button data-a="syl" data-c="${c}" data-s="${s[k]}" aria-pressed="${k === 0}"><span class="ko">${c}</span><small>${s[k++]}</small></button>` : '').join('');
}
function jamo(c, said) {
  const x = split(c), parts = [`<span class="ko">${I[x.i]}</span> ${x.i === 11 ? 'silent' : IS[x.i]}`, `<span class="ko">${V[x.v]}</span> ${VS[x.v]}`];
  if (x.f) parts.push(`<span class="ko">${F[x.f]}</span> ${x.f === 21 ? 'ng' : FS[x.f] + ' at the bottom'}`);
  return `<p>${parts.join(' &nbsp;+&nbsp; ')}</p><p>${said !== x.w ? `On its own this block is “${x.w}”. In this sentence it comes out as “${said}”, because of its neighbours.` : `Together: “${said}”.`}</p>`;
}

/* ---------- learning cards ---------- */
const size = k => { const n = k.length; return n <= 3 ? 'clamp(64px,24vw,120px)' : n <= 6 ? 'clamp(44px,14.5vw,84px)' : n <= 9 ? 'clamp(38px,11.5vw,66px)' : 'clamp(32px,9.4vw,52px)'; };
const col = t => `--c:${TOPICS[t].c};--k:${TOPICS[t].k}`;
const rr = s => S.set.rr ? `<span class="rr">${esc(s)}</span>` : '';
const saveBtn = id => `<button class="save" data-a="save" aria-pressed="${!!(S.saved[id] && S.saved[id].on)}" aria-label="Save card"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-5-6 5z"/></svg></button>`;
function stage(c, tab) {
  if (L[c.id]) {
    if (tab === 'say') return [`<div class="in lets"><div class="tiles">${c.tiles.map(t => `<button data-a="play" data-t="${t[3]}"><span class="ko">${t[0]}</span><small>${t[1]}</small>${t[2] ? `<em>${t[2]}</em>` : ''}</button>`).join('')}</div></div>`, c.sub];
    if (tab === 'read') return [`<div class="in"><div class="rows">${c.words.map(w => `<button data-a="word" data-t="${w[0]}"><span class="ko" style="font-size:44px">${w[0]}</span><small data-r="${esc(w[1] + ' · ' + w[2])}">Say it, then tap</small></button>`).join('')}</div></div>`, 'Sound out each word yourself first. Tapping plays it and shows the answer.'];
    return [`<div class="in"><p class="tip" style="font-size:21px;font-weight:600">${c.tip}</p></div>`, 'One thing worth remembering from this card.'];
  }
  if (tab === 'say') return [`<div class="in"><button class="big" data-a="play" data-t="${esc(c.ko)}" style="--s:${size(c.ko)}"><span class="ko">${c.ko}</span>${rr(c.rr)}<span class="en">${c.en}</span></button></div>${art(c.art)}<div class="acts"><button data-a="play" data-t="${esc(c.ko)}">Play</button><button data-a="slow" data-t="${esc(c.ko)}">Slow</button><button class="alt" data-a="repeat" data-t="${esc(c.ko)}">Repeat after me</button></div>`, c.say];
  if (tab === 'read') { const f = [...c.ko].find(split), s = c.rr.split(/[^a-z]/)[0]; return [`<div class="in"><div class="tiles">${readTiles(c)}</div><div class="jamo" aria-live="polite">${jamo(f, s)}</div></div>`, 'Tap a block to take it apart. The small text is how it sounds inside this sentence.']; }
  if (tab === 'swap') return [`<div class="in"><div class="rows">${[[c.ko, c.rr, c.en], ...c.sw].map(s => `<button data-a="play" data-t="${esc(s[0])}"><span class="ko">${s[0]}</span><small>${S.set.rr ? esc(s[1]) + ' · ' : ''}${s[2]}</small></button>`).join('')}</div></div>`, 'Same idea, different words. Tap one to hear it, then say it back.'];
  return [`<div class="in"><p style="font-weight:600">You may hear</p><button class="bubble" data-a="play" data-t="${esc(c.hear[0])}"><span class="ko">${c.hear[0]}</span><small>${S.set.rr ? esc(c.hear[1]) + ' · ' : ''}${c.hear[2]}</small></button><p class="tip">${c.tip}</p></div>`, 'Listen for this so the answer doesn’t catch you out.'];
}
function learn(c) {
  const T = TOPICS[c.t], tabs = L[c.id] ? [['say', 'Letters'], ['read', 'Words'], ['tip', 'Tip']] : [['say', 'Say'], ['read', 'Read'], ['swap', 'Swap'], ['tip', 'Reply']];
  if (c.id[0] === 'n' && L[c.id]) tabs[0][1] = 'Numbers';
  const [h, t] = stage(c, 'say'), st = S.cards[c.id];
  return `<section class="card" data-id="${c.id}" style="${col(c.t)}"><div class="top"><b><i style="background:${T.c}"></i>${T.n}</b><span>${st ? (st.b >= 3 ? 'Known' : 'Seen before') : 'New'}</span></div><h2>${c.q}</h2><div class="stage">${h}</div><p class="say">${t}</p><div class="tabs" role="tablist">${tabs.map((x, i) => `<button role="tab" data-a="tab" data-tab="${x[0]}" aria-selected="${!i}">${x[1]}</button>`).join('')}${saveBtn(c.id)}</div></section>`;
}

/* ---------- checks ---------- */
const won = n => '₩' + n.toLocaleString('en-US');
function makeCheck(id, mode) {
  if (mode === 'price') { const p = id || shuffle(PRICES)[0]; return { mode, id: null, t: 'pay', head: 'How much is it?', play: p[0], opts: shuffle([p, ...shuffle(PRICES.filter(x => x !== p)).slice(0, 3)]).map(x => [won(x[1]), x === p]), after: `<span class="ko">${p[0]}</span>` }; }
  const c = get(id);
  if (L[id]) {
    const letters = c.tiles.length > 0 && Math.random() < .5, pool = letters ? c.tiles.map(t => [t[0], t[1], t[3]]) : c.words.map(w => [w[0], w[2], w[0]]);
    const a = shuffle(pool)[0], far = LETTERS.flatMap(l => letters ? l.tiles.map(t => [t[0], t[1]]) : l.words.map(w => [w[0], w[2]]));
    const names = new Set([a[1]]), wrong = []; for (const x of shuffle(pool).concat(shuffle(far))) if (!names.has(x[1]) && wrong.length < 3) { names.add(x[1]); wrong.push(x); }
    const w = c.words.find(w => w[0] === a[0]);
    return { mode: 'read', id, t: c.t, head: letters ? 'What sound or number is this?' : 'Read it. What does it mean?', ko: a[0], opts: shuffle([[a[1], true], ...wrong.map(x => [x[1], false])]), after: letters ? `${a[0]} is “${a[1]}”.` : `${a[0]} is said “${w[1]}”.`, sound: a[2] };
  }
  if (mode === 'speak') return { mode, id, t: c.t, head: c.en, ko: c.ko, rr: c.rr, sound: c.ko };
  if (mode === 'hear') { const o = shuffle(PHRASES.filter(x => x.hear[2] !== c.hear[2])).slice(0, 3); return { mode, id, t: c.t, head: 'What did they just say?', play: c.hear[0], opts: shuffle([[c.hear[2], true], ...o.map(x => [x.hear[2], false])]), after: `<span class="ko">${c.hear[0]}</span> ${c.hear[1]}` }; }
  const o = shuffle(PHRASES.filter(x => x.id !== id && x.t === c.t)).concat(shuffle(PHRASES.filter(x => x.t !== c.t))).slice(0, 3), opts = shuffle([[c.en, true], ...o.map(x => [x.en, false])]);
  return { mode, id, t: c.t, head: mode === 'listen' ? 'Listen. What does it mean?' : 'Read it. What does it mean?', play: mode === 'listen' ? c.ko : null, ko: mode === 'read' ? c.ko : null, opts, after: `<span class="ko">${c.ko}</span> ${c.rr}`, sound: c.ko };
}
const modeFor = id => { const c = S.cards[id], b = c ? c.b : 0; return ['listen', 'read', 'speak'][Math.min(b, 2)]; };
const live = new WeakMap();
function checkHTML(q, next) {
  const sp = q.mode === 'speak';
  const inner = q.play ? `<div class="in" style="display:grid;place-content:center;justify-items:center;gap:10px"><button data-a="play" data-t="${esc(q.play)}" aria-label="Play" style="width:88px;height:88px;border-radius:50%;background:var(--k);color:var(--c);display:grid;place-items:center">${SPK.replace('<svg', '<svg width="42" fill="currentColor"')}</button><button data-a="slow" data-t="${esc(q.play)}" style="font-weight:600;padding:0 16px">Play slowly</button></div>`
    : sp ? `<div class="in" style="display:grid;align-content:center"><span class="hid" style="font-weight:600;font-size:20px">Say it out loud in Korean, then check.</span></div>`
    : `<div class="in" style="display:grid;place-content:center;text-align:center"><span class="ko" style="font-size:${size(q.ko)}">${q.ko}</span></div>`;
  return `<section class="card check" style="${col(q.t)}"><div class="top"><b><i style="background:${TOPICS[q.t].c}"></i>Quick check</b><span>${{ speak: 'Speaking', listen: 'Listening', hear: 'Listening', read: 'Reading', price: 'Numbers' }[q.mode]}</span></div>${sp ? '<p class="ask">How do you say this?</p>' : ''}<h2>${q.head}</h2><div class="stage">${inner}</div>${sp ? '<div class="opts"><button data-a="reveal" style="text-align:center">Show and play the answer</button></div>' : `<div class="opts">${q.opts.map((o, i) => `<button data-a="opt" data-i="${i}">${esc(o[0])}</button>`).join('')}</div>`}<div class="fb" aria-live="polite"></div>${next ? '<button class="pill" data-a="next" hidden>Next</button>' : ''}</section>`;
}
function put(box, html, q, how = 'beforeend') { box.insertAdjacentHTML(how, html); const el = box.lastElementChild; if (q) live.set(el, q); return el; }
function finish(card, q, ok) {
  q.done = true; q.ok = ok; if (q.id) grade(q.id, ok);
  const n = card.querySelector('[data-a=next]'); if (n) { n.hidden = false; n.focus({ preventScroll: true }); if (ses) ses.right += ok; }
}

/* ---------- Discover feed ---------- */
const feed = $('feed'); let topic = null, shown = new Set(), step = 0, pend = [], seenIO;
function nextItem() {
  step++;
  if (pend.length && pend[0][1] <= step) { const id = pend.shift()[0]; return makeCheck(id, modeFor(id)); }
  const fresh = (S.set.first !== false ? ORDER.filter(id => get(id).t === 'hangul').concat(ORDER.filter(id => get(id).t !== 'hangul')) : ORDER).filter(id => !shown.has(id) && (!topic || get(id).t === topic) && (topic || !S.cards[id]));
  const late = due().filter(id => !shown.has('r' + id) && (!topic || get(id).t === topic));
  if (late.length && (step % 4 === 0 || !fresh.length)) { shown.add('r' + late[0]); return makeCheck(late[0], modeFor(late[0])); }
  if (fresh.length) { shown.add(fresh[0]); pend.push([fresh[0], step + 3]); return get(fresh[0]); }
  if (pend.length) { const id = pend.shift()[0]; return makeCheck(id, modeFor(id)); }
  const all = ORDER.filter(id => !topic || get(id).t === topic), id = shuffle(all)[0];
  return makeCheck(id, shuffle(['listen', 'read', 'speak', 'hear'])[0]);
}
function grow(n) { for (let i = 0; i < n; i++) { const x = nextItem(), el = x.mode ? put(feed, checkHTML(x), x) : put(feed, learn(x)); seenIO.observe(el); } }
function startFeed(t, first) {
  topic = t || null; shown = new Set(); step = 0; pend = []; feed.innerHTML = ''; feed.scrollTop = 0;
  if (seenIO) seenIO.disconnect();
  seenIO = new IntersectionObserver(es => es.forEach(e => {
    const el = e.target; clearTimeout(el._t); if (!e.isIntersecting) return;
    const id = el.dataset.id, q = live.get(el);
    el._t = setTimeout(() => { if (id) meet(id); if (S.set.auto && touched) { const p = id && P[id]; if (p) speak(p.ko); else if (q && q.play && !q.done) speak(q.play); } }, 900);
    if (!el.nextElementSibling || !el.nextElementSibling.nextElementSibling) grow(4);
  }), { root: feed, threshold: .6 });
  if (first) { shown.add(first); step++; pend.push([first, 4]); seenIO.observe(put(feed, learn(get(first)))); }
  grow(4);
}
let touched = false; addEventListener('pointerdown', () => { touched = true; }, { once: true });

/* ---------- Practice ---------- */
let ses = null;
function startSession(kind) {
  let qs;
  const known = ORDER.filter(id => S.cards[id]), base = kind === 'speak' || kind === 'listen' || kind === 'read' || kind === 'hear' ? shuffle(known.filter(id => P[id])).concat(ORDER.filter(id => P[id] && !S.cards[id])).slice(0, 10) : [];
  if (kind === 'due') qs = due().slice(0, 15).map(id => makeCheck(id, modeFor(id)));
  else if (kind === 'price') qs = shuffle(PRICES).slice(0, 10).map(p => makeCheck(p, 'price'));
  else qs = shuffle(base).map(id => makeCheck(id, kind));
  if (!qs.length) return;
  ses = { qs, i: 0, right: 0, kind }; $('ppage').hidden = true; $('session').hidden = false; showQ();
}
function showQ() {
  const s = $('session'); run++; au.pause();
  if (ses.i >= ses.qs.length) { s.innerHTML = `<div class="score"><strong>${ses.right} / ${ses.qs.length}</strong><p>${ses.right === ses.qs.length ? 'All correct.' : 'Missed cards come back in about 10 minutes.'}</p><button class="pill" data-a="quit">Done</button></div>`; return; }
  const q = ses.qs[ses.i];
  s.innerHTML = `<div class="bar"><button class="ghost" data-a="quit">Close</button><div><i style="width:${100 * ses.i / ses.qs.length}%"></i></div><span>${ses.i + 1} / ${ses.qs.length}</span></div>`;
  put(s, checkHTML(q, true), q); if (q.play) speak(q.play);
}
function quit() { ses = null; run++; au.pause(); $('session').hidden = true; $('ppage').hidden = false; paint(); }

/* ---------- Order ---------- */
const cart = {}, open = new Set(), items = MENU.flatMap(s => s[2]);
function drawBoard() {
  $('board').innerHTML = MENU.map(s => `<h3 class="ko">${s[0]} <small>${s[1]}</small></h3>` + s[2].map(m => { const n = cart[m[0]] || 0; return `<div class="it"><button class="nm" data-a="dish" data-t="${m[0]}" aria-expanded="${open.has(m[0])}"><span class="ko">${m[0]}</span><span>${m[4].toLocaleString('en-US')}</span></button><div class="cnt">${n ? `<button data-a="less" data-t="${m[0]}" aria-label="Remove one">−</button><span>${n}</span>` : ''}<button data-a="more" data-t="${m[0]}" aria-label="Add one">+</button></div>${open.has(m[0]) ? `<p class="x"><b>${m[1]}</b> · ${m[2]}${m[5] ? ' · ' + ['', 'mildly spicy', 'spicy', 'very spicy'][m[5]] : ''}</p>` : ''}</div>`; }).join('')).join('');
  const on = items.filter(m => cart[m[0]]);
  if (!on.length) { $('tick').innerHTML = '<p class="mut">Tap + on a few dishes and your order appears here as one sentence.</p>'; return; }
  const parts = on.map(m => { const c = COUNTS[m[3]][cart[m[0]] - 1]; return [m[0], c[0], m[1] + ' ' + c[1]]; }), sum = on.reduce((a, m) => a + m[4] * cart[m[0]], 0);
  order = { ko: parts.map(p => p[0] + ' ' + p[1]).join(', ') + ' 주세요', seq: parts.flatMap(p => [p[0], p[1]]).concat('주세요') };
  $('tick').innerHTML = `<p class="ko">${order.ko}</p>${S.set.rr ? `<small>${parts.map(p => p[2]).join(', ')} ju-se-yo</small>` : ''}<div class="row"><button class="pill" data-a="sayorder">Play</button><button class="ghost" data-a="show">Show to staff</button><button class="ghost" data-a="clear">Clear</button><span style="margin-left:auto;align-self:center;font-weight:600">${won(sum)}</span></div>`;
}
let order = null;

/* ---------- Explore and You ---------- */
const row = c => { const l = !!L[c.id]; return `<div><button class="go" data-a="open" data-id="${c.id}"><span class="ko">${l ? c.tiles.slice(0, 4).map(t => t[0]).join(' ') : c.ko}</span><small>${l ? c.q : (S.set.rr ? esc(c.rr) + ' · ' : '') + c.en}</small></button>${l ? '' : `<button class="spk" data-a="play" data-t="${esc(c.ko)}" aria-label="Play ${esc(c.en)}">${SPK}</button>`}</div>`; };
function find() {
  const q = $('find').value.trim().toLowerCase(), hit = [];
  if (!q) { $('found').innerHTML = ORDER.map(id => get(id)).sort((a, b) => Object.keys(TOPICS).indexOf(a.t) - Object.keys(TOPICS).indexOf(b.t)).map(row).join(''); return; }
  const has = (...s) => s.join(' ').toLowerCase().includes(q) || s.join(' ').toLowerCase().replace(/-/g, '').includes(q);
  PHRASES.forEach(p => { if (has(p.ko, p.rr, p.en, p.q)) hit.push(row(p)); [...p.sw, p.hear].forEach(s => { if (has(...s)) hit.push(row({ id: p.id, ko: s[0], rr: s[1], en: s[2] })); }); });
  LETTERS.forEach(l => { if (has(l.q, l.sub, ...l.tiles.map(t => t[0] + ' ' + t[1]), ...l.words.flat())) hit.push(row(l)); });
  items.forEach(m => { if (has(m[0], m[1], m[2])) hit.push(`<div><button class="go" data-a="play" data-t="${m[0]}"><span class="ko">${m[0]}</span><small>${m[1]} · ${m[2]}</small></button><button class="spk" data-a="play" data-t="${m[0]}" aria-label="Play">${SPK}</button></div>`); });
  $('found').innerHTML = hit.join('') || '<p class="mut" style="padding:16px 0">No match. Try a single word, such as “beer” or “toilet”.</p>';
}
function paint() {
  badge();
  const by = t => ORDER.filter(id => get(id).t === t), seen = ORDER.filter(id => S.cards[id]).length, known = ORDER.filter(id => S.cards[id] && S.cards[id].b >= 2).length, n = due().length;
  $('topics').innerHTML = Object.entries(TOPICS).map(([k, t]) => { const a = by(k); return `<button data-a="topic" data-id="${k}" style="${col(k)}">${t.n}<small>${a.filter(i => S.cards[i]).length} of ${a.length} seen</small></button>`; }).join('');
  $('duen').textContent = n; $('duet').textContent = n ? (n === 1 ? 'card ready to review' : 'cards ready to review') : seen ? 'cards due right now. Keep scrolling, or run a drill.' : 'cards due. Swipe a few cards in Discover first.';
  document.querySelector('[data-go=due]').hidden = !n;
  $('nums').innerHTML = [[seen, 'of ' + ORDER.length + ' cards seen'], [known, 'recalled twice or more'], [Object.keys(S.days).length, Object.keys(S.days).length === 1 ? 'day practised' : 'days practised']].map(x => `<div><strong>${x[0]}</strong><span>${x[1]}</span></div>`).join('');
  $('progs').innerHTML = Object.entries(TOPICS).map(([k, t]) => { const a = by(k), s = a.filter(i => S.cards[i]).length; return `<div class="prog"><span>${t.n}</span><div><i style="width:${100 * s / a.length}%;background:${t.c}"></i></div><span>${s}/${a.length}</span></div>`; }).join('');
  const sv = ORDER.filter(id => S.saved[id] && S.saved[id].on); $('saved').innerHTML = sv.map(id => row(get(id))).join('') || '<p class="mut">Tap the bookmark on a card to keep it here.</p>';
  $('s-rr').checked = S.set.rr; $('s-auto').checked = S.set.auto; find(); drawBoard();
}

/* ---------- navigation and taps ---------- */
const VIEWS = ['feed', 'read', 'explore', 'practice', 'order', 'you']; let cur = '', feedTop = 0;
function go(v, quiet) {
  if (!VIEWS.includes(v)) v = 'feed'; if (v === cur) { if (v === 'feed' && topic && !quiet) startFeed(); return; }
  if (cur === 'feed') feedTop = feed.scrollTop; cur = v; run++; au.pause(); VIEWS.forEach(x => { $(x).hidden = x !== v; });
  document.querySelectorAll('nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (v !== 'feed') paint(); if (v === 'read') K.readHome(); if (v === 'feed') feed.scrollTop = feedTop; if (!quiet) location.hash = v;
}
addEventListener('hashchange', () => go(location.hash.slice(1), true));
document.querySelector('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) return startSession(b.dataset.go);
  const a = b.dataset.a, t = b.dataset.t, card = b.closest('.card'), id = b.dataset.id || (card && card.dataset.id), q = card && live.get(card);
  if (a === 'play') speak(t, b); else if (a === 'slow') speak(t, b, .65); else if (a === 'repeat') repeat(t, b);
  else if (a === 'word') { const s = b.querySelector('small'); s.textContent = s.dataset.r; speak(t, b); }
  else if (a === 'syl') { card.querySelectorAll('[data-a=syl]').forEach(x => x.setAttribute('aria-pressed', x === b)); card.querySelector('.jamo').innerHTML = jamo(b.dataset.c, b.dataset.s); }
  else if (a === 'tab') { run++; au.pause(); const [h, s] = stage(get(id), b.dataset.tab); card.querySelector('.stage').innerHTML = h; card.querySelector('.say').innerHTML = s; card.querySelectorAll('[data-a=tab]').forEach(x => x.setAttribute('aria-selected', x === b)); }
  else if (a === 'save') { const on = !(S.saved[id] && S.saved[id].on); S.saved[id] = { on, t: Date.now() }; b.setAttribute('aria-pressed', on); persist(); }
  else if (a === 'opt') {
    if (q.done) return; const ok = q.opts[b.dataset.i][1];
    card.querySelectorAll('[data-a=opt]').forEach((x, i) => { if (q.opts[i][1]) x.classList.add('good'); else if (x === b) x.classList.add('bad'); });
    card.querySelector('.fb').innerHTML = `<b>${ok ? 'Correct.' : 'Not quite.'}</b> ${q.after}`; finish(card, q, ok); if (q.sound || q.play) speak(q.sound || q.play);
  }
  else if (a === 'reveal') {
    card.querySelector('.in').innerHTML = `<button class="big" data-a="play" data-t="${esc(q.ko)}" style="--s:${size(q.ko)}"><span class="ko">${q.ko}</span><span class="rr">${esc(q.rr)}</span></button>`;
    card.querySelector('.opts').innerHTML = '<div class="two"><button data-a="self" data-ok="">Not yet</button><button data-a="self" data-ok="1">I had it</button></div>'; speak(q.ko);
  }
  else if (a === 'self') { if (q.done) return; b.classList.add(b.dataset.ok ? 'good' : 'bad'); card.querySelector('.fb').textContent = b.dataset.ok ? 'Good. It will come back later.' : 'It will come back in about 10 minutes.'; finish(card, q, !!b.dataset.ok); }
  else if (a === 'next') { ses.i++; showQ(); } else if (a === 'quit') quit();
  else if (a === 'topic') { go('feed'); startFeed(id); } else if (a === 'open') { go('feed'); startFeed(null, id); }
  else if (a === 'dish') { open.has(t) ? open.delete(t) : open.add(t); speak(t); drawBoard(); }
  else if (a === 'more') { cart[t] = Math.min(4, (cart[t] || 0) + 1); drawBoard(); } else if (a === 'less') { cart[t]--; drawBoard(); }
  else if (a === 'clear') { items.forEach(m => delete cart[m[0]]); drawBoard(); }
  else if (a === 'sayorder') speak(order.seq, null, 1, 20);
  else if (a === 'show') { const d = document.createElement('div'); d.className = 'show'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Order to show staff'); d.innerHTML = `<p class="ko">${order.ko}</p><button class="ghost" data-a="hide" style="background:#111;color:#fff">Close</button>`; document.body.append(d); d.querySelector('button').focus(); }
  else if (a === 'hide') b.closest('.show').remove();
  else if (b.id === 'copyp') { const code = JSON.stringify({ kscroll: 1, ...plain() }); navigator.clipboard.writeText(code).then(() => { $('pmsg').textContent = 'Copied. Open Kscroll on the other device, paste it here and tap Add progress.'; }, () => { $('pbox').value = code; $('pbox').select(); $('pmsg').textContent = 'Select all of the text in the box and copy it.'; }); }
  else if (b.id === 'addp') {
    let o = null; try { o = JSON.parse($('pbox').value); } catch (e) {}
    if (!o || o.kscroll !== 1 || typeof o.cards !== 'object' || !o.cards) { $('pmsg').textContent = 'That is not a Kscroll progress code. Copy it again and paste all of it.'; return; }
    const num = x => typeof x === 'number' && isFinite(x), cards = {}, saved = {}, days = {};
    ORDER.forEach(k => { const c = o.cards[k], v = o.saved && o.saved[k]; if (c && num(c.b) && num(c.due) && num(c.t)) cards[k] = { b: Math.max(0, Math.min(4, c.b | 0)), due: c.due, t: c.t }; if (v && num(v.t)) saved[k] = { on: !!v.on, t: v.t }; });
    Object.keys(o.days || {}).forEach(d => { if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(d)) days[d] = 1; });
    const read = { j: {}, l: {} }, or = o.read || {};
    for (const [k, c] of Object.entries(or.j || {})) if (JAMO[k] && c && num(c.b) && num(c.t)) read.j[k] = { b: Math.max(0, Math.min(5, c.b | 0)), n: num(c.n) ? c.n : 0, t: c.t };
    COURSE.forEach(l => { if (or.l && num(or.l[l.id])) read.l[l.id] = or.l[l.id]; });
    S.wiped = 0; merge({ cards, saved, days, read }); persist(); paint(); startFeed(); $('pbox').value = ''; $('pmsg').textContent = 'Added progress for ' + Object.keys(cards).length + ' cards and ' + Object.keys(read.l).length + ' reading lessons.';
  }
  else if (b.id === 'reset') { if (b.dataset.sure) { S = { ...S, cards: {}, days: {}, read: { j: {}, l: {} }, wiped: Date.now() }; persist(); paint(); startFeed(); b.textContent = 'Progress cleared'; delete b.dataset.sure; } else { b.dataset.sure = 1; b.textContent = 'Tap again to erase'; setTimeout(() => { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Reset progress'; } }, 4000); } }
});
$('find').addEventListener('input', find);
for (const k of ['rr', 'auto']) $('s-' + k).addEventListener('change', e => { S.set[k] = e.target.checked; S.set.t = Date.now(); persist(); if (k === 'rr') startFeed(topic); paint(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { const d = document.querySelector('.show'); if (d) d.remove(); }
  if (cur !== 'feed' || e.target.matches('input') || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault(); feed.scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * feed.clientHeight, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
});
window.K = { $, esc, shuffle, speak, wait, persist, split, get S() { return S; }, readHome() {}, stop() { run++; au.pause(); }, today() { S.days[dayKey()] = 1; },
  setting(k, v) { S.set[k] = v; S.set.t = Date.now(); persist(); startFeed(topic); } };
go(location.hash.slice(1) || 'feed', true); startFeed(); badge(); setInterval(badge, 30000); connect();
}
