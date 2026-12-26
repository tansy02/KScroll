// node tests/content.mjs: every Korean block has one sound chunk, every line has a recording, every card is in the feed.
import fs from 'node:fs'; import assert from 'node:assert/strict';
const read = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const D = new Function(read('data.js') + ';return {PHRASES,LETTERS,PRICES,MENU,COUNTS,ORDER,TOPICS}')();
const audio = new Map(JSON.parse(read('audio.json'))); let n = 0;
const line = (ko, rr) => { n++; assert(audio.has(ko), 'no audio: ' + ko); if (rr) assert.equal(rr.split(/[^a-z]+/).filter(Boolean).length, ko.replace(/[^가-힣]/g, '').length, 'sound guide: ' + ko); };
for (const p of D.PHRASES) { assert(D.TOPICS[p.t]); line(p.ko, p.rr); p.sw.forEach(s => line(s[0], s[1])); line(p.hear[0], p.hear[1]); }
for (const l of D.LETTERS) { l.tiles.forEach(t => line(t[3])); l.words.forEach(w => line(w[0], w[1])); }
D.PRICES.forEach(p => line(p[0])); D.MENU.forEach(s => s[2].forEach(m => line(m[0], m[1]))); Object.values(D.COUNTS).flat().forEach(c => line(c[0], c[1]));
assert.deepEqual([...D.ORDER].sort(), [...D.PHRASES, ...D.LETTERS].map(x => x.id).sort());
const C = new Function(read('course.js') + ';return {STROKES,PAIRS,MIX,JAMO,COURSE,CLEAR}')();
const V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', I = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', F = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
for (const j of [...I, ...V]) { assert(C.JAMO[j], 'no card ' + j); assert(C.STROKES[j] || C.PAIRS[j] || C.MIX[j], 'no strokes ' + j); line(V.includes(j) ? String.fromCharCode(0xAC00 + 11 * 588 + V.indexOf(j) * 28) : String.fromCharCode(0xAC00 + I.indexOf(j) * 588)); }
// a lesson may only use letters taught so far (bottom letters from lesson 8, moving sounds in lesson 12)
const seen = new Set(), ends = new Set(['']);
for (const l of C.COURSE) { [...l.new].forEach(j => seen.add(j)); [...(l.end || '')].forEach(j => ends.add(j));
  for (const w of l.words) { line(w[0], w[1]); for (const ch of w[0]) { const n = ch.charCodeAt(0) - 0xAC00, i = I[n / 588 | 0], v = V[n % 588 / 28 | 0], f = F[n % 28];
    if (!seen.has(i) && i !== 'ㅇ') assert.fail('early ' + l.id + w[0] + i); if (!seen.has(v)) assert.fail('early ' + l.id + w[0] + v); if (!ends.has(f) && !l.slide) assert.fail('early bottom ' + l.id + w[0] + f); } } }
console.log('ok:', n, 'lines,', D.ORDER.length, 'cards');
