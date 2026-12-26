// The Read tab: a Hangul course, letter chart, block builder and word reading.
{
const { $, esc, shuffle, speak, wait, persist, split, stop, setting } = K;
const ALL = Object.keys(JAMO), VOW = new Set('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'), isV = j => VOW.has(j);
const INI = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', MED = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', FIN = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const make = (i, v, f) => String.fromCharCode(0xAC00 + INI.indexOf(i) * 588 + MED.indexOf(v) * 28 + (f ? FIN.indexOf(f) : 0));
const sylOf = j => isV(j) ? make('ㅇ', j) : make(j, 'ㅏ');             // what you hear for a letter
const ENDS = { 'ㄱ': 'k', 'ㄴ': 'n', 'ㄹ': 'l', 'ㅁ': 'm', 'ㅂ': 'p', 'ㅅ': 't', 'ㅇ': 'ng' };
const say = (i, v, f) => (i === 'ㅇ' ? '' : JAMO[i][0]) + JAMO[v][0] + (f ? ENDS[f] : '');
const SAME = [['ㅐ', 'ㅔ'], ['ㅒ', 'ㅖ'], ['ㅙ', 'ㅚ', 'ㅞ']], alike = (a, b) => SAME.some(s => s.includes(a) && s.includes(b));
const FAM = ['ㄱㅋㄲ', 'ㄷㅌㄸ', 'ㅂㅍㅃ', 'ㅈㅊㅉ', 'ㅅㅆ'], fam = (a, b) => FAM.some(f => f.includes(a) && f.includes(b));
const LOOKS = { 'ㅏ': 'ㅓㅑㅗ', 'ㅓ': 'ㅏㅕㅜ', 'ㅗ': 'ㅜㅛㅏ', 'ㅜ': 'ㅗㅠㅓ', 'ㅡ': 'ㅣㅜㅗ', 'ㅣ': 'ㅡㅏㅓ', 'ㄱ': 'ㄴㅋㄷ', 'ㄴ': 'ㄱㄷㄹ', 'ㄷ': 'ㄹㅌㄴ', 'ㄹ': 'ㄷㅌㄴ', 'ㅁ': 'ㅂㅇㄹ', 'ㅂ': 'ㅁㅍㄷ', 'ㅅ': 'ㅈㅊㄱ', 'ㅇ': 'ㅎㅁ', 'ㅈ': 'ㅅㅊㅎ', 'ㅎ': 'ㅇㅊㅈ', 'ㅊ': 'ㅈㅎㅅ', 'ㅋ': 'ㄱㅌㄴ', 'ㅌ': 'ㄷㄹㅋ', 'ㅍ': 'ㅂㅁㅌ', 'ㅑ': 'ㅏㅕㅛ', 'ㅕ': 'ㅓㅑㅠ', 'ㅛ': 'ㅗㅠㅑ', 'ㅠ': 'ㅜㅛㅕ', 'ㅐ': 'ㅏㅑㅖ', 'ㅔ': 'ㅓㅕㅖ', 'ㅖ': 'ㅔㅕㅐ' };

/* ---------- progress: S.read = { j: {letter: {b, n, t}}, l: {lesson: t} } ---------- */
const R = () => { const s = K.S; if (!s.read) s.read = { j: {}, l: {} }; return s.read; };
function mark(js, ok) { const j = R().j, t = Date.now(); for (const x of new Set(js)) { const c = j[x] || { b: 0, n: 0 }; j[x] = { b: ok ? Math.min(c.b + 1, 5) : 0, n: c.n + 1, t }; } K.today(); persist(); }
const strong = j => (R().j[j] || {}).b >= 3, met = j => !!R().j[j], done = l => !!R().l[l.id];
const upTo = n => { const s = new Set(); COURSE.slice(0, n + 1).forEach(l => [...l.new].forEach(j => s.add(j))); return [...s]; };
const nextL = () => COURSE.findIndex(l => !done(l));

/* ---------- drawing a letter ---------- */
function strokes(j) {
  if (PAIRS[j]) { const a = STROKES[PAIRS[j][0]]; return [...a.map(d => [d, 'translate(0 18) scale(.5 .64)']), ...a.map(d => [d, 'translate(49 18) scale(.5 .64)'])]; }
  if (MIX[j]) { const [a, b] = MIX[j]; return [...STROKES[a].map(d => [d, a === 'ㅗ' ? 'translate(0 22) scale(.66)' : a === 'ㅜ' ? 'translate(0 30) scale(.66)' : 'translate(2 34) scale(.66)']), ...STROKES[b].map(d => [d, b === 'ㅣ' ? 'translate(34 0)' : 'translate(42 6) scale(.62 .88)'])]; }
  return STROKES[j].map(d => [d, '']);
}
const pad = j => `<div class="pad"><svg viewBox="0 0 100 100" role="img" aria-label="${j}, drawn stroke by stroke">${strokes(j).map(s => `<path class="gh" d="${s[0]}" transform="${s[1]}"/>`).join('')}<g class="ink">${strokes(j).map((s, i) => `<path pathLength="1" d="${s[0]}" transform="${s[1]}" style="animation-delay:${.25 + i * .5}s"/>`).join('')}</g><g class="mine"></g></svg></div>`;
document.addEventListener('pointerdown', e => {
  const box = e.target.closest('.pad'); if (!box) return;
  const svg = box.querySelector('svg'), pt = ev => { const r = svg.getBoundingClientRect(); return ((ev.clientX - r.left) / r.width * 100).toFixed(1) + ' ' + ((ev.clientY - r.top) / r.height * 100).toFixed(1); };
  box.classList.add('tracing');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); let d = 'M' + pt(e); p.setAttribute('d', d); svg.querySelector('.mine').append(p);
  try { box.setPointerCapture(e.pointerId); } catch (x) {}
  const mv = ev => { if (ev.pointerId === e.pointerId) p.setAttribute('d', d += 'L' + pt(ev)); }, up = ev => { if (ev.pointerId !== e.pointerId) return; box.removeEventListener('pointermove', mv); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); };
  box.addEventListener('pointermove', mv); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
});
const redraw = root => { const b = root.querySelector('.pad'), g = b.querySelector('.ink'); b.classList.remove('tracing'); b.querySelector('.mine').innerHTML = ''; g.replaceWith(g.cloneNode(true)); };

/* ---------- home ---------- */
const tone = j => strong(j) ? 'known' : met(j) ? 'met' : '';
const cell = j => `<button class="${tone(j)}" data-r="letter" data-j="${j}"><span class="ko">${j}</span><small>${j === 'ㅇ' ? '– / ng' : JAMO[j][0]}</small></button>`;
const GROUPS = [['Vowels', 'ㅏㅓㅗㅜㅡㅣ'], ['With a y', 'ㅑㅕㅛㅠ'], ['“eh” vowels', 'ㅐㅔㅖㅒ'], ['Sliding vowels', 'ㅘㅝㅟㅚㅙㅢㅞ'], ['Consonants', 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅎ'], ['With a puff of air', 'ㅊㅋㅌㅍ'], ['Doubled', 'ㄲㄸㅃㅆㅉ']];
let bi = 'ㅁ', bv = 'ㅜ', bf = 'ㄹ';
function home() {
  const n = nextL(), L = COURSE[n < 0 ? 0 : n], known = ALL.filter(strong).length, c = COURSE.filter(done).length;
  $('rhome').innerHTML = `<h1>Read Hangul</h1><p class="mut">Learn the letters first. By lesson 3 you can read real menu words.</p>
<div class="next"><span class="ko" aria-hidden="true">${L.new || L.words[0][0]}</span><div><p>${n < 0 ? 'Course finished' : c ? 'Next lesson' : 'Start here'}</p><h2>${n < 0 ? 'Keep it fresh' : `${n + 1}. ${L.n}`}</h2></div><button data-r="${n < 0 ? 'weak' : 'lesson'}" data-n="${n}">${n < 0 ? 'Review letters' : c ? 'Continue' : 'Start lesson 1'}</button></div>
<div class="quick"><button data-r="weak" ${ALL.some(met) ? '' : 'disabled'}><b>Review letters</b><small>${ALL.some(met) ? 'Weakest first' : 'After your first lesson'}</small></button><button data-r="words" ${c ? '' : 'disabled'}><b>Read words</b><small>${c ? 'Only letters you’ve covered' : 'After your first lesson'}</small></button></div>
<h2>Lessons</h2><ol class="path">${COURSE.map((l, i) => `<li><button data-r="lesson" data-n="${i}"><i class="${done(l) ? 'ok' : i === n ? 'now' : ''}">${done(l) ? '✓' : i + 1}</i><span><b>${l.n}</b><small class="ko">${l.new ? [...l.new].join(' ') : l.end ? [...l.end].join(' ') + ' at the bottom' : l.words.slice(0, 3).map(w => w[0]).join('  ')}</small></span></button></li>`).join('')}</ol>
<h2>Build a block</h2><p class="mut">Pick a letter from each row and hear what it makes.</p><div class="build" id="build"></div>
<h2>Letter chart</h2><p class="mut">Tap a letter to hear it, watch it drawn and trace it. ${known} of ${ALL.length} known.</p>
${GROUPS.map(g => `<h3>${g[0]}</h3><div class="chart">${[...g[1]].map(cell).join('')}</div>`).join('')}
<label class="set" for="s-first" style="margin-top:20px"><span>Reading first: Discover shows the letter cards before phrases</span><input type="checkbox" id="s-first" ${K.S.set.first !== false ? 'checked' : ''}></label>`;
  $('s-first').onchange = e => setting('first', e.target.checked); build();
}
function build() {
  const c = make(bi, bv, bf), row = (k, set, cur) => `<div class="keys" role="group" aria-label="${{ i: 'First letter', v: 'Vowel', f: 'Bottom letter' }[k]}">${set.map(x => `<button data-r="key" data-k="${k}" data-j="${x}" aria-pressed="${x === cur}">${x || 'none'}</button>`).join('')}</div>`;
  const w = COURSE.flatMap(l => l.words).find(w => w[0] === c);
  $('build').innerHTML = `<button class="blk" data-r="hearblk" aria-label="Play ${c}"><span class="ko">${c}</span><b>${say(bi, bv, bf)}</b><small>${w ? w[2] : 'Tap to hear'}</small></button><div><p>First</p>${row('i', [...'ㅇㄱㄴㄷㄹㅁㅂㅅㅈㅎㅊㅋㅌㅍ'], bi)}<p>Vowel</p>${row('v', [...'ㅏㅓㅗㅜㅡㅣㅐㅔㅑㅕㅛㅠ'], bv)}<p>Bottom</p>${row('f', ['', ...'ㄱㄴㄹㅁㅂㅅㅇ'], bf)}</div>`;
}

/* ---------- one letter ---------- */
const letterHTML = j => `<div class="let">${pad(j)}<div class="about"><h2><span class="ko">${j}</span> ${j === 'ㅇ' ? 'silent, or ng' : JAMO[j][0]}</h2><p><b>Sound:</b> ${JAMO[j][1]}</p><p><b>Remember:</b> ${JAMO[j][2]}</p><div class="row"><button class="pill" data-r="hear" data-t="${sylOf(j)}">Hear ${sylOf(j)}</button><button class="ghost" data-r="redraw">Draw again</button></div><p class="mut">${j === 'ㅇ' ? 'You will hear 아: the circle itself is silent.' : isV(j) ? `Written with the silent circle: ${sylOf(j)}.` : `Consonants need a vowel, so you hear it with ㅏ: ${sylOf(j)}.`} Trace it with your finger.</p></div></div>`;

/* ---------- questions ---------- */
const pick = (a, n, ok) => { const o = []; for (const x of a) if (o.length < n && ok(x, o)) o.push(x); return o; };
function near(j, pool) { return [...new Set([...(LOOKS[j] || ''), ...shuffle(pool), ...shuffle(ALL)])].filter(x => x !== j && isV(x) === isV(j) && !alike(x, j) && (!fam(x, j) || pool.includes(x))); }
function qSee(j, pool) {                                              // letter -> sound
  const o = pick(near(j, pool), 3, (x, o) => JAMO[x][0] !== JAMO[j][0] && !o.some(y => JAMO[y][0] === JAMO[x][0]));
  return { js: [j], head: 'Which sound is this?', big: j, opts: shuffle([[JAMO[j][0], 1], ...o.map(x => [JAMO[x][0], 0])]), play: sylOf(j), after: `<span class="ko">${j}</span> is ${j === 'ㅇ' ? 'silent at the start of a block' : `“${JAMO[j][0]}”`}. ${JAMO[j][2]}` };
}
function qHear(j, pool) {                                             // sound -> block
  if (!CLEAR.includes(sylOf(j)) || j === 'ㅇ') return qSee(j, pool);
  const o = pick(near(j, pool), 3, (x, o) => !fam(x, j) && !o.some(y => alike(x, y)));
  return { js: [j], head: 'Which one do you hear?', auto: sylOf(j), opts: shuffle([[sylOf(j), 1], ...o.map(x => [sylOf(x), 0])]), ko: 1, play: sylOf(j), after: `<span class="ko">${sylOf(j)}</span> is “${isV(j) ? JAMO[j][0] : JAMO[j][0] + 'a'}”.` };
}
function qBlock(pool, ends, must) {                                   // read a block
  const cs = pool.filter(j => !isV(j)).concat('ㅇ'), vs = pool.filter(isV), any = a => shuffle(a)[0];
  const i = must && !isV(must) ? must : any(cs), v = must && isV(must) ? must : any(vs), f = ends ? any([...ends]) : '';
  const ans = say(i, v, f), alt = [];
  for (const x of shuffle(near(v, vs)).slice(0, 4)) if (MED.includes(x)) alt.push(say(i, x, f));
  for (const x of shuffle(near(i, cs)).slice(0, 4)) if (INI.includes(x)) alt.push(say(x, v, f));
  if (f) for (const x of shuffle([...ends])) alt.push(say(i, v, x), say(i, v));
  const o = pick(shuffle(alt), 3, (x, o) => x !== ans && !o.includes(x)), c = make(i, v, f);
  return { js: [i, v, ...(f ? [f] : [])].filter(j => JAMO[j]), head: 'Read this block', big: c, opts: shuffle([[ans, 1], ...o.map(x => [x, 0])]), play: c, after: `<span class="ko">${[i, v, f].filter(Boolean).join(' + ')}</span> makes “${ans}”.` };
}
const wordJ = w => [...w].flatMap(c => { const x = split(c); return [INI[x.i], MED[x.v]]; }).filter(j => JAMO[j]);
const qWord = w => ({ js: wordJ(w[0]), word: w, head: 'Read it out loud, then check', big: w[0], play: w[0] });
const qMean = (w, pool) => ({ js: wordJ(w[0]), head: 'Read it. What does it mean?', big: w[0], opts: shuffle([[w[2], 1], ...pick(shuffle(pool), 3, (x, o) => x[2] !== w[2] && !o.includes(x)).map(x => [x[2], 0])]), play: w[0], after: `<span class="ko">${w[0]}</span> ${w[1]}` });

/* ---------- a run through cards and questions ---------- */
let run = null;
function lesson(n) {
  const l = COURSE[n], nw = [...l.new], pool = upTo(n), old = shuffle(upTo(n - 1)).slice(0, 2), st = [{ intro: l }];
  nw.forEach((j, i) => { st.push({ letter: j }); if (i % 2 || i === nw.length - 1) nw.slice(i - i % 2, i + 1).forEach(x => st.push(qSee(x, nw))); });
  if (l.end) for (const f of l.end) st.push(qBlock(pool, f), qBlock(pool, l.end));
  else if (!l.slide) { shuffle(nw).slice(0, 4).forEach(j => st.push(qHear(j, pool))); nw.concat(old).slice(0, 6).forEach(j => st.push(qBlock(pool, '', j))); }
  const ws = shuffle(l.words), half = Math.ceil(ws.length / 2);
  ws.slice(0, half).forEach(w => st.push(qWord(w))); ws.slice(half).forEach(w => st.push(qMean(w, COURSE.flatMap(x => x.words))));
  start(st, l.n, l);
}
function weak() {
  const j = R().j, m = ALL.filter(met).sort((a, b) => j[a].b - j[b].b || j[a].t - j[b].t).slice(0, 10), pool = ALL.filter(met); if (!m.length) return;
  const vs = pool.some(isV);
  start(shuffle(m).map((x, i) => i % 3 === 2 && vs ? qBlock(pool, '', x) : i % 3 ? qHear(x, pool) : qSee(x, pool)), 'Letter review');
}
function words() {
  const last = COURSE.reduce((a, l, i) => done(l) ? i : a, 0), all = COURSE.slice(0, last + 1).flatMap(l => l.words);
  start(shuffle(all).slice(0, 10).map((w, i) => i % 2 ? qMean(w, COURSE.flatMap(x => x.words)) : qWord(w)), 'Read words');
}
function start(st, name, l) { run = { st, i: 0, name, l, right: 0, asked: 0 }; $('rhome').hidden = true; $('rrun').hidden = false; step(); }
function quit() { run = null; stop(); $('rrun').hidden = true; $('rhome').hidden = false; home(); $('read').scrollTop = 0; }
function step() {
  stop(); const box = $('rrun'), s = run.st[run.i]; $('read').scrollTop = 0;
  if (!s) {
    if (run.l) { R().l[run.l.id] = Date.now(); K.today(); persist(); }
    const n = run.l ? COURSE.indexOf(run.l) + 1 : 0, more = run.l && n < COURSE.length;
    box.innerHTML = `<div class="score"><strong>${run.right} / ${run.asked}</strong><p>right first time</p>${run.l ? `<p>You can now read:</p><p class="ko" style="font-size:28px">${run.l.words.map(w => w[0]).join(' &nbsp; ')}</p>` : ''}${more ? `<button class="pill" data-r="lesson" data-n="${n}">Next: ${COURSE[n].n}</button>` : ''}<button class="ghost" data-r="quit">Back to Read</button></div>`; return;
  }
  const bar = `<div class="bar"><button class="ghost" data-r="quit">Close</button><div><i style="width:${100 * run.i / run.st.length}%"></i></div><span>${run.i + 1} / ${run.st.length}</span></div>`;
  const next = t => `<button class="pill wide" data-r="next">${t}</button>`;
  if (s.intro) box.innerHTML = bar + `<div class="q"><h1>${s.intro.n}</h1><p class="lead">${s.intro.intro}</p><p class="ko glyphs">${s.intro.new ? [...s.intro.new].join(' ') : s.intro.end ? '무 → 물' : '얼 + 음'}</p>${next('Start')}</div>`;
  else if (s.letter) { if (!met(s.letter)) { R().j[s.letter] = { b: 0, n: 0, t: Date.now() }; persist(); } box.innerHTML = bar + `<div class="q">${letterHTML(s.letter)}${next('Next')}</div>`; speak(sylOf(s.letter)); }
  else {
    s.tried = s.tried || 0; s.over = false;
    box.innerHTML = bar + `<div class="q"><h2>${s.head}</h2><div class="glyph">${s.big ? `<span class="ko" style="font-size:${s.big.length > 3 ? 'clamp(52px,17vw,96px)' : 'clamp(84px,28vw,150px)'}">${s.big}</span>` : `<button class="again" data-r="hear" data-t="${s.auto}">Play again</button>`}</div>${s.word ? '<div class="opts"><button data-r="show" style="text-align:center">Show and play</button></div>' : `<div class="opts two">${s.opts.map((o, i) => `<button data-r="opt" data-i="${i}" ${s.ko ? 'class="ko" style="font-size:36px;text-align:center"' : ''}>${esc(o[0])}</button>`).join('')}</div>`}<div class="fb" aria-live="polite"></div></div>`;
    if (s.auto) speak(s.auto);
  }
}
function result(ok) {
  const s = run.st[run.i], q = $('rrun').querySelector('.q'); if (s.over) return; s.over = true;
  if (!s.tried) { run.asked++; run.right += ok ? 1 : 0; } mark(s.js, ok);
  if (!ok && s.tried < 2) run.st.push({ ...s, tried: s.tried + 1, opts: s.opts && shuffle(s.opts) });
  q.insertAdjacentHTML('beforeend', '<button class="pill wide" data-r="next">Next</button>'); q.lastElementChild.focus({ preventScroll: true }); q.lastElementChild.scrollIntoView({ block: 'nearest' });
}

/* ---------- taps ---------- */
$('read').addEventListener('click', e => {
  const b = e.target.closest('[data-r]'); if (!b) return; const a = b.dataset.r, s = run && run.st[run.i];
  if (a === 'lesson') lesson(+b.dataset.n); else if (a === 'weak') weak(); else if (a === 'words') words(); else if (a === 'quit') quit();
  else if (a === 'next') { run.i++; step(); }
  else if (a === 'hear') speak(b.dataset.t, b); else if (a === 'redraw') redraw(b.closest('.let'));
  else if (a === 'letter') { const j = b.dataset.j; run = { st: [], i: 0 }; $('rhome').hidden = true; $('rrun').hidden = false; $('read').scrollTop = 0; $('rrun').innerHTML = `<div class="bar"><button class="ghost" data-r="quit">Close</button></div><div class="q">${letterHTML(j)}<h2 style="margin-top:18px">In real words</h2><div class="list">${COURSE.flatMap(l => l.words).filter(w => [...w[0]].some(c => { const x = split(c); return [INI[x.i], MED[x.v], FIN[x.f]].includes(j); })).slice(0, 5).map(w => `<div><button class="go" data-r="hear" data-t="${w[0]}"><span class="ko">${w[0]}</span><small>${w[1]} · ${w[2]}</small></button></div>`).join('') || '<p class="mut">Too rare for the word list. You will seldom meet it on a menu.</p>'}</div></div>`; speak(sylOf(j)); }
  else if (a === 'key') { if (b.dataset.k === 'i') bi = b.dataset.j; else if (b.dataset.k === 'v') bv = b.dataset.j; else bf = b.dataset.j; const sc = [...document.querySelectorAll('.keys')].map(k => k.scrollLeft); build(); document.querySelectorAll('.keys').forEach((k, i) => { k.scrollLeft = sc[i]; }); $('build').querySelector(`[data-k="${b.dataset.k}"][data-j="${b.dataset.j}"]`).focus({ preventScroll: true }); speak(make(bi, bv, bf)); }
  else if (a === 'hearblk') speak(make(bi, bv, bf));
  else if (a === 'opt') { if (s.over) return; const ok = !!s.opts[b.dataset.i][1]; $('rrun').querySelectorAll('[data-r=opt]').forEach((x, i) => { if (s.opts[i][1]) x.classList.add('good'); else if (x === b) x.classList.add('bad'); }); $('rrun').querySelector('.fb').innerHTML = `<b>${ok ? 'Correct.' : 'Not quite.'}</b> ${s.after}`; result(ok); speak(s.play); }
  else if (a === 'show') { $('rrun').querySelector('.opts').innerHTML = `<div class="answer"><b>${s.word[1]}</b><span>${s.word[2]}</span></div><div class="two"><button data-r="self" data-ok="">Not yet</button><button data-r="self" data-ok="1">I read it</button></div>`; speak(s.play); }
  else if (a === 'self') { if (s.over) return; b.classList.add(b.dataset.ok ? 'good' : 'bad'); result(!!b.dataset.ok); }
});
K.readHome = () => { if (!run) home(); };
if (!$('read').hidden) home();
}
