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
console.log('ok:', n, 'lines,', D.ORDER.length, 'cards');
