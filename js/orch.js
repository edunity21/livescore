// LIVE SCORE · 편성 엔진 — 실제 악기 편성(인원수)에 맞춰 사람이 연주할 수 있는 파트로 계산해 묶는다
// · 한 사람이 동시에 내는 음: 관악기·노래 1음, 현악 1음(합주는 인원만큼 나눠 3성부까지 한 보표에), 키보드는 두 손(손마다 한 옥타브 안 3음),
//   기타는 한 사람에 한 보표(1 = 리듬·코드, 2 = 리드·아르페지오), 드럼은 두 손 + 큰북
// · MIDI(수노 스템)는 그대로 옮기지 않고 재료(화음·리듬·윤곽)로만 써서 이 규칙으로 다시 계산한다
// · 구간(Intro/Verse/Chorus)마다 역할·셈여림·주법을 정한다 — 소리가 조금 비어도 실제로 연주할 수 있는 악보
import { BAR, LINE, KEYS, MAJOR, pc, chordTones, bassOf, keyAtS, barStart, barOf, barLen, meterAtBar, useMeter, is44, METER, groupSplit, beatStarts, groupStarts, baseGenre, baseMood } from './core.js?v=61';

// ── 박자 도우미 ── 4/4는 예전 무늬 그대로, 다른 박자(홑·겹·혼합)는 박·묶음에 맞춰 만든다
const H2 = c => is44() ? (c.d >= 16 ? [[0, 8], [8, 8]] : [[0, c.d]]) : (c.d >= BAR ? groupSplit(c.d) : [[0, c.d]]); // 반 마디씩 → 묶음씩
const H1 = c => is44() ? (c.d >= 16 ? [[0, 16]] : [[0, c.d]]) : [[0, c.d]];
// 마디 안 자리: beats 박 · groups 묶음 · eighths 8분 · off 엇박(겹박자는 셋째 8분) · strum ↓↓↑ · back 뒷박(작은북·탬버린)
function barPos(kind) {
  const bs = beatStarts(), gs = groupStarts(), bl = METER.beats;
  switch (kind) {
    case 'beats': return bs;
    case 'groups': return gs;
    case 'eighths': { const o = []; for (let u = 0; u < BAR; u += 2) o.push(u); return o; }
    case 'off': return bs.map((b, i) => b + (bl[i] === 6 ? 4 : 2));
    case 'strum': { const o = []; bs.forEach((b, i) => { o.push(b); if (bl[i] === 6) o.push(b + 4); else if (i > 0) o.push(b + 2); }); return o; }
    case 'back': { const o = bs.filter(b => !gs.includes(b)); return o.length ? o : gs.slice(1).length ? gs.slice(1) : [bs[bs.length - 1]]; }
  }
  return [0];
}
// 화음 구간 c 안의 마디 자리(pos) → [[구간 안 자리, 다음 자리까지 길이]] (마디에 맞춰 놓는다)
function posIn(c, pos) {
  const us = []; for (let bi = barOf(c.s); barStart(bi) < c.s + c.d; bi++) { const b = barStart(bi); pos.forEach(x => { const a = b + x; if (a >= c.s && a < c.s + c.d && x < barLen(bi)) us.push(a - c.s); }); }
  us.sort((a, b) => a - b); if (!us.length || us[0] > 0) us.unshift(0);
  return [...new Set(us)].map((u, i, a) => [u, (a[i + 1] ?? c.d) - u]);
}
// 타악 무늬(4/4가 아닐 때): 묶음 첫 박 큰북(한 박짜리 묶음은 큰북·작은북 번갈아), 뒷박 작은북
function percX(k, last, busy) {
  if (last) return [[0, ['kick']]];
  const gs = groupStarts(), out = [];
  gs.forEach((g, i) => out.push([g, [i % 2 && METER.groups[i] <= 6 && METER.kind !== 'simple' ? 'snare' : 'kick']]));
  if (k !== 'intro') barPos('back').forEach(b => { if (!gs.includes(b)) out.push([b, ['snare']]); });
  if (busy) barPos('off').forEach(b => out.push([b, ['kick']]));
  return out;
}

// cat: 편성 칸 묶음 · disp: 적는 음 옥타브(리코더는 한 옥타브 아래로 적는다) · trans: 이조 악기(기보음 = 실음 + trans, 파트보에서 쓴다)
export const ENS = {
  vocal: { name: '노래', sub: 'Voc.', max: 40, def: 4, unit: '명', cat: 'voice' },
  flute: { name: '플루트', sub: 'Fl.', max: 6, range: [67, 91], gm: 73, snd: 'flute', clef: 'treble', divisi: 2, cat: 'wind' },
  recorder: { name: '리코더', sub: 'Rec.', max: 30, range: [72, 88], gm: 74, snd: 'recorder', clef: 'treble', divisi: 2, disp: -12, cat: 'wind' },
  clarinet: { name: '클라리넷', sub: 'Cl.', max: 6, range: [52, 79], gm: 71, snd: 'reed', clef: 'treble', divisi: 2, trans: 2, cat: 'wind' },
  sax: { name: '알토 색소폰', sub: 'A.Sax', max: 4, range: [51, 75], gm: 65, snd: 'sax', clef: 'treble', divisi: 2, trans: 9, cat: 'wind' },
  trumpet: { name: '트럼펫', sub: 'Tpt.', max: 4, range: [58, 79], gm: 56, snd: 'trumpet', clef: 'treble', divisi: 2, trans: 2, cat: 'wind' },
  trombone: { name: '트롬본', sub: 'Tbn.', max: 4, range: [43, 67], gm: 57, snd: 'brass', clef: 'bass', divisi: 2, cat: 'wind' },
  oboe: { name: '오보에', sub: 'Ob.', max: 3, range: [58, 86], gm: 68, snd: 'reed', clef: 'treble', divisi: 2, cat: 'wind' },
  bassoon: { name: '바순', sub: 'Bsn.', max: 3, range: [34, 65], gm: 70, snd: 'reed', clef: 'bass', divisi: 2, cat: 'wind' },
  horn: { name: '호른', sub: 'Hn.', max: 4, range: [41, 72], gm: 60, snd: 'brass', clef: 'treble', divisi: 2, trans: 7, cat: 'wind' },
  violin: { name: '바이올린', sub: 'Vn.', max: 8, range: [55, 88], gm: 40, snd: 'violin', clef: 'treble', divisi: 2, cat: 'string' },
  violin2: { name: '바이올린 2', sub: 'Vn. 2', max: 8, range: [55, 81], gm: 40, snd: 'violin', clef: 'treble', divisi: 2, cat: 'string' },
  viola: { name: '비올라', sub: 'Va.', max: 6, range: [48, 74], gm: 41, snd: 'violin', clef: 'alto', divisi: 2, cat: 'string' },
  strings: { name: '스트링', sub: 'Str.', max: 12, range: [55, 84], gm: 48, snd: 'strings', clef: 'treble', divisi: 3, cat: 'string' },
  cello: { name: '첼로', sub: 'Vc.', max: 4, range: [36, 64], gm: 42, snd: 'cello', clef: 'bass', cat: 'string' },
  contrabass: { name: '콘트라베이스', sub: 'Cb.', max: 3, range: [28, 52], gm: 43, snd: 'cello', clef: 'bass', cat: 'string' },
  harp: { name: '하프', sub: 'Hp.', max: 1, range: [36, 91], gm: 46, snd: 'harp', cat: 'string' },
  guitar: { name: '기타', sub: 'Gtr.', max: 2, range: [40, 76], gm: 27, snd: 'guitar', clef: 'treble-8', cat: 'band' },
  uke: { name: '우쿨렐레', sub: 'Uke', max: 30, range: [60, 79], gm: 24, snd: 'uke', clef: 'treble', cat: 'band' },
  keys: { name: '키보드', sub: 'Kbd.', max: 1, gm: 0, snd: 'keys', cat: 'band' },
  bass: { name: '베이스기타', sub: 'B.', max: 1, range: [28, 55], gm: 33, snd: 'bass', clef: 'bass', cat: 'band' },
  mallet: { name: '실로폰', sub: 'Xyl.', max: 4, range: [65, 93], gm: 13, snd: 'mallet', clef: 'treble', cat: 'perc' },
  timpani: { name: '팀파니', sub: 'Timp.', max: 1, range: [41, 57], gm: 47, snd: 'timp', clef: 'bass', cat: 'perc' },
  drums: { name: '드럼', sub: 'Dr.', max: 1, snd: 'drums', clef: 'perc', cat: 'perc' },
  cajon: { name: '카혼', sub: 'Caj.', max: 2, snd: 'drums', clef: 'perc', cat: 'perc' },
  tamb: { name: '탬버린', sub: 'Tamb.', max: 4, snd: 'drums', clef: 'perc', cat: 'perc' },
};
export const ENS_CATS = { voice: '노래', wind: '관악기', string: '현악기', band: '기타 · 건반 · 베이스', perc: '타악기' };
// 총보 순서: 목관 → 금관 → 현 → 리듬 섹션 → 타악기
export const ENS_ORDER = ['flute', 'recorder', 'oboe', 'clarinet', 'bassoon', 'sax', 'horn', 'trumpet', 'trombone', 'violin', 'violin2', 'strings', 'viola', 'cello', 'contrabass', 'harp', 'guitar', 'uke', 'keys', 'bass', 'timpani', 'mallet', 'drums', 'cajon', 'tamb'];
// 관현악 총보 순서: 목관 → 금관 → 팀파니·타악기 → 하프 → 건반 → 현악(맨 아래)
export const ORCH_ORDER = ['flute', 'recorder', 'oboe', 'clarinet', 'bassoon', 'sax', 'horn', 'trumpet', 'trombone', 'timpani', 'mallet', 'drums', 'cajon', 'tamb', 'harp', 'guitar', 'uke', 'keys', 'bass', 'violin', 'violin2', 'strings', 'viola', 'cello', 'contrabass'];
export const defaultEns = () => ({ vocal: 4, flute: 0, recorder: 0, oboe: 0, clarinet: 0, bassoon: 0, sax: 0, horn: 0, trumpet: 0, trombone: 0, violin: 0, violin2: 0, strings: 0, viola: 0, cello: 0, contrabass: 0, harp: 0, guitar: 1, uke: 0, keys: 1, bass: 1, timpani: 0, mallet: 0, drums: 1, cajon: 0, tamb: 0 });
// 미리 짜 둔 편성
// v51: 4가지 → 20가지 — 묶음(grp)마다 장르·분위기도 함께 고른다(고른 뒤 편성 칸에서 사람 수를 고치면 된다)
export const PRESET_GROUPS = { pop: '대중음악 · 밴드', class: '학급 합주', orch: '관현악 · 실내악', voice: '노래 중심' };
const NB = { guitar: 0, keys: 0, bass: 0, drums: 0 }; // 기본 밴드를 비우고 시작
export const PRESETS = {
  band: { grp: 'pop', name: '밴드', ens: defaultEns(), genre: 'pop', mood: 'bright' },
  rock: { grp: 'pop', name: '록 밴드(기타 둘)', genre: 'rock', mood: 'power', ens: { vocal: 4, guitar: 2, keys: 1, bass: 1, drums: 1 } },
  brasspop: { grp: 'pop', name: '브라스 팝(혼 섹션)', genre: 'pop', mood: 'power', ens: { vocal: 4, sax: 2, trumpet: 2, trombone: 1, guitar: 1, keys: 1, bass: 1, drums: 1 } },
  dance: { grp: 'pop', name: '댄스 · K-팝', genre: 'dance', mood: 'bright', ens: { vocal: 6, keys: 1, guitar: 1, bass: 1, drums: 1, strings: 4 } },
  hiphop: { grp: 'pop', name: '힙합 비트', genre: 'hiphop', mood: 'power', ens: { vocal: 4, keys: 1, bass: 1, drums: 1, ...{ guitar: 0 } } },
  acoustic: { grp: 'pop', name: '어쿠스틱 트리오(기타·카혼)', genre: 'acoustic', mood: 'calm', ens: { vocal: 4, guitar: 1, bass: 1, cajon: 1, ...{ keys: 0, drums: 0 } } },
  ballad: { grp: 'pop', name: '피아노 발라드 + 현악', genre: 'ballad', mood: 'calm', ens: { vocal: 4, keys: 1, strings: 6, cello: 1, bass: 1, ...{ guitar: 0, drums: 0 } } },
  class: { grp: 'class', name: '리코더 · 우쿨렐레', genre: 'acoustic', mood: 'bright', ens: { ...NB, vocal: 20, recorder: 8, uke: 8, mallet: 2, keys: 1, cajon: 1, tamb: 2 } },
  classrec: { grp: 'class', name: '리코더 합주 + 피아노', genre: 'acoustic', mood: 'calm', ens: { ...NB, vocal: 12, recorder: 16, keys: 1, tamb: 1 } },
  classuke: { grp: 'class', name: '우쿨렐레 반 합주', genre: 'acoustic', mood: 'bright', ens: { ...NB, vocal: 15, uke: 20, cajon: 2, tamb: 2 } },
  orff: { grp: 'class', name: '실로폰 · 타악 합주(오르프)', genre: 'acoustic', mood: 'bright', ens: { ...NB, vocal: 15, mallet: 4, recorder: 6, cajon: 2, tamb: 4, keys: 1 } },
  classband: { grp: 'class', name: '반 밴드(리코더·기타·건반·드럼)', genre: 'pop', mood: 'bright', ens: { vocal: 10, recorder: 8, guitar: 1, keys: 1, bass: 1, drums: 1, tamb: 2 } },
  orch: { grp: 'orch', name: '관현악(학교 오케스트라)', genre: 'orch', mood: 'bright', ens: { ...NB, vocal: 4, flute: 2, oboe: 1, clarinet: 2, bassoon: 1, horn: 2, trumpet: 2, trombone: 1, timpani: 1, harp: 1, violin: 6, violin2: 6, viola: 4, cello: 3, contrabass: 1 } },
  windband: { grp: 'orch', name: '관악합주(윈드 오케스트라)', genre: 'orch', mood: 'power', ens: { ...NB, vocal: 4, flute: 4, clarinet: 6, sax: 4, horn: 2, trumpet: 4, trombone: 3, contrabass: 1, timpani: 1, mallet: 2, drums: 1 } },
  chamber: { grp: 'orch', name: '현악 합주 + 피아노', genre: 'orch', mood: 'calm', ens: { ...NB, vocal: 4, violin: 4, violin2: 4, viola: 2, cello: 2, contrabass: 1, keys: 1 } },
  quartet: { grp: 'orch', name: '현악 4중주', genre: 'orch', mood: 'calm', ens: { ...NB, vocal: 2, violin: 1, violin2: 1, viola: 1, cello: 1 } },
  woodwind: { grp: 'orch', name: '목관 5중주', genre: 'orch', mood: 'calm', ens: { ...NB, vocal: 2, flute: 1, oboe: 1, clarinet: 1, horn: 1, bassoon: 1 } },
  brass: { grp: 'orch', name: '금관 앙상블', genre: 'orch', mood: 'power', ens: { ...NB, vocal: 2, trumpet: 2, horn: 2, trombone: 2, timpani: 1 } },
  cinema: { grp: 'orch', name: '영화음악(현악·호른·팀파니·하프)', genre: 'orch', mood: 'power', ens: { ...NB, vocal: 4, strings: 8, cello: 2, contrabass: 1, horn: 4, trombone: 2, timpani: 1, harp: 1 } },
  choir: { grp: 'voice', name: '합창 + 피아노', genre: 'ballad', mood: 'calm', ens: { ...NB, vocal: 30, keys: 1 } },
  pianotrio: { grp: 'voice', name: '노래 + 피아노 3중주(바이올린·첼로)', genre: 'ballad', mood: 'calm', ens: { ...NB, vocal: 4, violin: 1, cello: 1, keys: 1 } },
};
const HANDS = ['crash', 'snare', 'tom', 'ride', 'hat']; // 드러머의 두 손: 앞쪽이 먼저

// ── 작은 도구 ──
const clip = (ns, a, b) => ns.filter(n => n.s >= a && n.s < b).map(n => ({ ...n, d: Math.min(n.d, b - n.s) })).filter(n => n.d > 0);
function fit(p, lo, hi) { while (p < lo) p += 12; while (p > hi) p -= 12; return p < lo ? p + 12 : p; }
// 선율을 악기 음역으로 옮기기(v51): 음마다 옥타브를 고르면 선율이 위아래로 왔다 갔다 한다
//  → 프레이즈(한 박 넘게 쉬는 곳까지)째 같은 옥타브로 옮기고, 앞 프레이즈와 같은 옮김을 아낀다 · 그래도 음역을 넘는 음만 그 음을 접는다
function phraseFit(ns, lo, hi, alt = null) {
  if (!ns.length) return [];
  const sorted = ns.slice().sort((a, b) => a.s - b.s), mid = (lo + hi) / 2, phrases = []; let cur = [];
  sorted.forEach((n, i) => { const pv = sorted[i - 1]; if (pv && n.s - (pv.s + pv.d) >= 4) { phrases.push(cur); cur = []; } cur.push(n); });
  if (cur.length) phrases.push(cur);
  const ps = sorted.map(n => n.p).sort((a, b) => a - b), base = Math.round((mid - ps[ps.length >> 1]) / 12) * 12;
  let prevSh = base; const out = [];
  for (const ph of phrases) {
    let best = null;
    for (const sh of [base - 24, base - 12, base, base + 12, base + 24]) {
      const over = ph.reduce((a, n) => a + (n.p + sh < lo ? lo - n.p - sh : n.p + sh > hi ? n.p + sh - hi : 0), 0), cnt = ph.filter(n => n.p + sh < lo || n.p + sh > hi).length;
      const avg = ph.reduce((a, n) => a + n.p, 0) / ph.length + sh;
      const cost = cnt * 10 + over * .5 + Math.abs(avg - mid) / 12 + (sh !== prevSh ? 1.2 : 0) + (sh !== base ? .5 : 0);
      if (!best || cost < best.cost) best = { sh, cost };
    }
    prevSh = best.sh;
    let last = null;
    ph.forEach(n => {
      let p = n.p + best.sh;
      if (p < lo || p > hi) { // 그래도 음역 밖: 옥타브로 접으면 7도·9도로 뛴다 → 바로 앞 음에 가까운 그 자리 화음음(있으면)과 견줘 가까운 쪽
        const f = fit(p, lo, hi), a = alt && last != null ? alt(n, last, lo, hi) : null;
        p = a != null && Math.abs(a - last) < Math.abs(f - last) ? a : f;
      }
      last = p; out.push({ ...n, p });
    });
  }
  return out;
}
function tonesIn(pcs, lo, hi) { const out = []; for (let p = lo; p <= hi; p++) if (pcs.includes(pc(p))) out.push(p); return out; }
function nearest(cands, prev) { return cands.reduce((b, p) => (b == null || Math.abs(p - prev) < Math.abs(b - prev) ? p : b), null); }
function mono(ns) {
  const by = new Map(); ns.forEach(n => { const o = by.get(n.s); if (!o || n.p > o.p) by.set(n.s, n); });
  const out = [...by.values()].sort((a, b) => a.s - b.s).map(n => ({ ...n }));
  for (let i = 0; i < out.length - 1; i++) if (out[i].s + out[i].d > out[i + 1].s) out[i].d = out[i + 1].s - out[i].s;
  return out.filter(n => n.d > 0);
}
function onsets(src) { // 같은 자리 음 묶기 → [{s, d, ps(높은 음부터)}]
  const by = new Map();
  src.forEach(n => (n.chord || [n.p]).forEach(p => { if (!by.has(n.s)) by.set(n.s, { s: n.s, d: n.d, ps: [] }); const g = by.get(n.s); g.ps.push(p); g.d = Math.min(g.d, n.d); }));
  const gs = [...by.values()].sort((a, b) => a.s - b.s);
  gs.forEach((g, i) => { g.ps = [...new Set(g.ps)].sort((a, b) => b - a); if (gs[i + 1]) g.d = Math.min(g.d, gs[i + 1].s - g.s); });
  return gs.filter(g => g.d > 0);
}
function lineFrom(src, k, [lo, hi]) { // 여러 음 재료 → k번째 성부(0 = 맨 위), 악기 음역으로 옥타브째 옮김
  const gs = onsets(src).filter(g => g.ps.length > k);
  if (!gs.length) return [];
  const raw = gs.map(g => ({ p: g.ps[k], s: g.s, d: g.d }));
  return mono(phraseFit(raw, lo, hi)); // v51: 프레이즈째 옮김(예전: 음마다 접어 옥타브가 왔다 갔다)
}
function below3(p, tonic) { // 음계를 따라 3도 아래
  if (!MAJOR.includes(pc(p - tonic))) return null;
  let q = p, n = 0; while (n < 2) { q--; if (MAJOR.includes(pc(q - tonic))) n++; }
  return q;
}
const secOf = (sections, s) => { let cur = sections[0] || { name: 'Verse', s: 0 }; for (const x of sections) if (x.s <= s) cur = x; return cur; };
const kindOf = name => (/^(Intro|Interlude|Outro)/.test(name) ? 'intro' : /^Chorus/.test(name) ? 'chorus' : 'verse');

// ── 드럼: 한 사람(두 손 + 큰북) ──
export function kitOf(p) {
  if (p === 35 || p === 36) return 'kick';
  if ([37, 38, 39, 40].includes(p)) return 'snare';
  if ([41, 43, 45, 47, 48, 50].includes(p)) return 'tom';
  if ([49, 52, 55, 57].includes(p)) return 'crash';
  if ([51, 53, 59].includes(p)) return 'ride';
  return 'hat';
}
export function playableKit(kit) {
  const set = new Set(kit);
  if (set.has('crash')) { set.delete('hat'); set.delete('ride'); }
  const hands = HANDS.filter(k => set.has(k)).slice(0, 2);
  return [...(set.has('kick') ? ['kick'] : []), ...hands];
}
function drumPart(hits, a, b) {
  const by = new Map();
  hits.forEach(h => { if (h.s < a || h.s >= b) return; if (!by.has(h.s)) by.set(h.s, new Set()); h.kit.forEach(k => by.get(h.s).add(k)); });
  const ss = [...by.keys()].sort((x, y) => x - y);
  return ss.map((s, i) => { const kit = playableKit([...by.get(s)]); return { s, d: Math.min((ss[i + 1] ?? b) - s, 4, barStart(barOf(s) + 1) - s), p: { kick: 36, snare: 38, tom: 45, crash: 49, ride: 51, hat: 42 }[kit[0]], kit }; }).filter(n => n.kit.length);
}

// ── 화음 쌓기 ──
// 7화음은 셋이 맡으면 5음을 빼고(뿌리·3음·7음), 넷이면 모두 — 증6은 증6 음정(♭6·♯4)을 꼭 남긴다
// 9·13화음(v59): 뿌리는 베이스가 맡고 위 성부는 3·7·9음(·13음) — 재즈 피아노의 뿌리 뺀 보이싱
const vset = (pcs, n) => (pcs.length >= 5 ? (n < 4 ? [pcs[1], pcs[3], pcs[4]] : pcs.length >= 6 ? [pcs[1], pcs[3], pcs[4], pcs[5]] : [pcs[1], pcs[2], pcs[3], pcs[4]]) : pcs.length > 3 && n < 4 ? [pcs[0], pcs[1], pcs[3]] : pcs);
// 성부 진행 비용: 가까운 음으로(공통음은 그대로) · 병행 5도·8도는 피한다
//  ctx(3판부터): {pb, b} 앞·지금 베이스 — 맨 윗성부(와 맨 아랫성부)가 베이스와 병행 8도·5도로 움직이지 않게(이끎음을 베이스와 겹쳐 함께 해결하는 것도 여기서 걸린다)
function vlCost(prev, v, ctx) {
  let c = v.reduce((a, p) => a + Math.min(...prev.map(q => Math.abs(p - q))), 0);
  if (prev.length === v.length) for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
    const a = pc(prev[j] - prev[i]), b = pc(v[j] - v[i]);
    if ((a === 7 && b === 7) || (a === 0 && b === 0)) { const di = v[i] - prev[i], dj = v[j] - prev[j]; if (di && dj && Math.sign(di) === Math.sign(dj)) c += 6; }
  }
  if (ctx && ctx.res && prev.length === v.length) { // 4판: 해결 — 7화음의 7음은 2도 아래(또는 그대로), 딸림 → 으뜸(4도 위 뿌리)이면 윗성부 3음(이끎음)은 반음 위로
    const { sev, lt } = ctx.res;
    for (let k = 0; k < v.length; k++) { const d = v[k] - prev[k]; if (sev != null && pc(prev[k]) === sev && !(d === 0 || d === -1 || d === -2)) c += 4; }
    const top = v.length - 1; if (lt != null && pc(prev[top]) === lt && v[top] - prev[top] !== 1) c += 6;
  }
  if (ctx && ctx.noTop != null && pc(v[v.length - 1]) === ctx.noTop) c += 6;
  if (ctx && ctx.pb != null && ctx.b !== ctx.pb) {
    const db = ctx.b - ctx.pb;
    [[prev[prev.length - 1], v[v.length - 1], 8], [prev[0], v[0], 3]].forEach(([p0, p1, w]) => {
      const i0 = pc(p0 - ctx.pb), i1 = pc(p1 - ctx.b), dv = p1 - p0;
      if (i0 === i1 && (i0 === 0 || i0 === 7) && dv && Math.sign(dv) === Math.sign(db)) c += w;
    });
  }
  return c;
}
function closeVoicing(pcs, prev, lo, hi, n = 3, ctx = null) { // 앞 화음에서 가장 적게 움직이는 밀집 화음(n음)
  const P0 = ctx && ctx.pcs ? ctx.pcs : pcs, P = vset(P0, n); // 5판: ctx.pcs — 노래와 반음으로 부딪치는 음을 뺀(바꾼) 구성음
  const search = (L, H = hi, B = hi - 7, PP = P) => {
    let best = null; const P = PP, m = P.length;
    for (let inv = 0; inv < m; inv++) {
      const ord = P.map((_, j) => P[(inv + j) % m]);
      for (let base = L; base <= B; base++) {
        if (pc(base) !== ord[0]) continue;
        const v = [base]; for (let k = 1; k < m; k++) { let q = v[k - 1] + 1; while (pc(q) !== ord[k]) q++; v.push(q); }
        if (v[m - 1] > H) continue;
        const cost = prev ? vlCost(prev, v, ctx) : Math.abs(v[1] - (L + hi) / 2);
        if (!best || cost < best.cost) best = { v, cost };
      }
    }
    return best;
  };
  let best = search(lo);
  // v45 고침: 자리가 좁으면(4판 오른손 — 노래가 낮을 때) 맞는 화음을 못 찾아 엉뚱한 화음(G·B·D)으로 떨어지던 것 — 맨 아래 음을 위까지, 그래도 없으면 아래·위로 조금씩 넓혀 찾는다
  //  7화음은 먼저 뿌리를 뺀 자리(3·5·7음 — 뿌리는 베이스가 맡는다)로, 그래도 없으면 위로 조금(노래 위로 살짝) 넘겨 찾는다
  if (!best) { const RL = P0.length > 3 && n < 4 && ctx && ['7', 'maj7', 'm7', 'm7b5'].includes(ctx.q) ? P0.slice(1, 4) : null; best = search(lo, hi, hi) || (RL && search(lo, hi, hi, RL)) || search(lo, hi + 3, hi + 3) || search(lo - 3, hi + 3, hi + 3) || search(lo - 5, hi + 5, hi + 5) || search(lo - 12, hi + 12, hi + 12); }
  // 3판: 노래가 낮아 위가 막혀 베이스와 병행을 피할 자리가 없으면, 그 화음만 단3도 아래까지 내려 찾아본다
  //  4판: 7음·이끎음을 해결할 자리가 없을 때도 — 다만 조금이라도 나아질 때만(비용 3 넘게 줄 때 · 5판은 2)
  if (ctx && prev && best && (ctx.res ? best.cost > vlCost(prev, best.v, null) : vlCost(prev, best.v, { pb: ctx.pb, b: ctx.b }) > vlCost(prev, best.v, null))) { const b2 = search(lo - 3); if (b2 && b2.cost + (ctx.res ? (ctx.e5 ? 2 : 3) : 0) < best.cost) best = b2; }
  const v = best ? best.v : [lo, lo + 4, lo + 7];
  return n >= v.length ? v : n === 3 ? [v[0], v[v.length - 2], v[v.length - 1]] : n === 2 ? [v[0], v[v.length - 1]] : [v[v.length - 1]]; // 인원이 적으면 바깥 성부부터
}
function guitarShape(c, tonic, power) { // 기타 한 사람이 잡을 수 있는 모양(실음)
  const r = fit(pc(tonic + c.r), 40, 51), t = chordTones(c, tonic), f5 = pc(t[2] - t[0]) || 7;
  if (power) return [r, r + f5, r + 12];
  return [r, r + f5, r + 12, fit(t[1], r + 13, r + 24), ...(t.length > 3 ? [fit(t[3], r + 13, r + 24)] : [])].filter((p, i, a) => p <= 69 && a.indexOf(p) === i);
}

// ── 본체 ──
// o: {melody, chords, key, bars, start, end, intro, sections, lead, genre, mood, ens, chorusBar(b), sources?, old?:{drums,bass}}
export function orchestrate(o) {
  const { chords, key, melody = [] } = o;
  const style = o.style || o.genre || 'pop', genre = baseGenre(style), mood = baseMood(o.moodX || o.mood || 'bright'); // v51: 새 장르·분위기는 바탕 짜임 + 저마다의 반주 리듬
  // 장르마다 반주 리듬(16분음표 자리) — 기타 스트로크 · 우쿨렐레 · 키보드 오른손
  const STRUM = { kids: [0, 4, 8, 12], march: [4, 12], trot: [4, 12], country: [0, 4, 8, 12], citypop: [0, 6, 10, 14], funk: [2, 6, 10, 14], jazz: [4, 12], bossa: [0, 6, 12], reggae: [4, 12], lofi: [0, 10], rnb: [0, 6, 10], cinema: [0, 8] }[style];
  const RH = { kids: [[0, 4], [4, 4], [8, 4], [12, 4]], march: [[4, 4], [12, 4]], trot: [[4, 4], [12, 4]], country: [[4, 4], [12, 4]], citypop: [[0, 6], [6, 4], [10, 6]], funk: [[2, 2], [6, 2], [10, 2], [14, 2]], jazz: [[4, 2], [10, 4]], bossa: [[0, 6], [6, 6], [12, 4]], reggae: [[4, 2], [12, 2]], lofi: [[0, 16]], rnb: [[0, 6], [6, 10]] }[style];
  const start = o.start ?? 0, end = o.end ?? barStart(o.bars || 0);
  const ens = { ...defaultEns(), ...(o.ens || {}) };
  const src = o.sources || {}, old = o.old || {}, lead = o.lead || [];
  const sections = o.sections && o.sections.length ? o.sections : [{ s: start, name: 'Verse' }];
  const tonic = (KEYS[key] || KEYS.C).tonic;
  // 베이스 위 화음음(기본 자리는 5음, 자리바꿈이면 뿌리)
  const up5 = (c, r) => { const t = chordTones(c, tonic), tg = c.b != null && pc(c.b) !== pc(c.r) ? t[0] : t[2]; return r + (pc(tg - r) || 7); };
  const lastS = chords.length ? chords[chords.length - 1].s : 0;
  // 성부 진행 다듬기(3판부터): 화음을 쌓을 때 앞·지금 베이스(베이스기타 자리 E1~D♯2)를 함께 본다
  const bassP = c => 28 + pc(bassOf(c, tonic) - 4);
  const vctx = c => {
    if (!o.vl) return null; const i = chords.indexOf(c), pv = i > 0 ? chords[i - 1] : null, x = { pb: pv ? bassP(pv) : null, b: bassP(c), q: c.q };
    if ((o.eng || 1) >= 4 && pv) { // 4판: 앞 화음의 7음 · 딸림→으뜸 해결이면 이끎음(앞 화음 3음)
      const t = chordTones(pv, tonic), q = pv.q;
      const ltBass = pc(bassOf(pv, tonic)) === t[1]; // 앞 딸림화음이 3음 자리바꿈이면 이끎음은 베이스가 맡아 해결 — 윗성부에 겹치지 않는다
      x.res = { sev: ['7', 'maj7', 'm7', 'm7b5', 'dim7'].includes(q) && t.length > 3 ? t[3] : null, lt: ['', '7'].includes(q) && pc(c.r - pv.r) === 5 && !ltBass ? t[1] : null };
    }
    if ((o.eng || 1) >= 4 && ['', '7'].includes(c.q) && c.b != null) { const t = chordTones(c, tonic); if (pc(bassOf(c, tonic)) === t[1]) x.noTop = t[1]; } // 4판: 3음 자리바꿈 딸림형 화음 — 맨 윗성부에 베이스의 3음(이끎음)을 겹치지 않게
    if ((o.eng || 1) >= 5) x.e5 = 1;
    if ((o.eng || 1) >= 5) { // 5판: 노래가 화음음 바로 위 반음이면(단2도·단9도로 부딪침) 반주는 그 음을 쌓지 않는다
      const t = chordTones(c, tonic), e = c.s + c.d, seg = melody.filter(m => m.p != null && Math.min(m.s + m.d, e) - Math.max(m.s, c.s) >= 4);
      // ① 7화음: 화음 동안 노래가 한 박 넘게 7음의 반음 위(예: Cmaj7에 노래 도 — 시와 부딪침)면 7음 대신 5음(3화음으로)
      if (['7', 'maj7', 'm7'].includes(c.q) && t.length > 3 && seg.some(m => pc(m.p - t[3]) === 1)) x.pcs = t.slice(0, 3);
      // ② 걸림음(4-3): 화음이 시작할 때 노래가 뿌리 위 4도로 한 박 넘게 걸려 있으면(예: G7에 노래 도 → 시) 3음 대신 그 4도 — sus4로 쌓는다(베이스가 3음이면 그대로)
      const m0 = seg.find(m => m.s <= c.s && m.s + m.d > c.s);
      if (m0 && ['', '7', 'maj7'].includes(c.q) && pc(t[1] - t[0]) === 4 && pc(m0.p - t[1]) === 1 && pc(bassOf(c, tonic)) !== t[1]) x.pcs = (x.pcs || t).map((p, k) => (k === 1 ? pc(m0.p) : p));
      // ③ 3음 자리바꿈 딸림7화음(G7/B · A7/C♯): 이끎음은 베이스가 맡으니 위 성부는 뿌리·5음·7음만(이끎음을 겹치지 않는다)
      if (c.q === '7' && t.length > 3 && pc(bassOf(c, tonic)) === t[1]) x.pcs = [t[0], t[2], t[3]];
    }
    return x;
  };
  const rockish = genre === 'rock' || genre === 'pop' || mood === 'power';
  const soft = genre === 'ballad' || genre === 'acoustic' || mood === 'calm';
  const electric = !soft && genre !== 'acoustic';
  const kindAt = s => kindOf(secOf(sections, s).name);
  const parts = [];
  // 셈여림: 구간이 바뀔 때만(같으면 다시 쓰지 않는다)
  const dynFor = (role) => { const out = []; let last = null; if (E8) { const LV = { 1: 'p', 2: 'mp', 3: 'mf', 4: 'mf', 5: 'f' }; for (let b = barOf(Math.max(start, 0)); barStart(b) < end; b++) { const l = lvBar(b), m = role === 'lead' && l >= 4 ? 'f' : LV[l]; if (m !== last) { out.push({ s: barStart(b), m }); last = m; } } if (start < 0 && out.length) out[0] = { ...out[0], s: start }; return out; } sections.forEach(x => { const k = kindOf(x.name); const m = k === 'intro' ? (role === 'lead' ? 'mf' : 'mp') : k === 'chorus' ? 'mf' : 'mp'; if (m !== last) { out.push({ s: x.s, m }); last = m; } }); return out; };
  const add = (id, info, notes, extra = {}) => {
    const players = extra.players ?? 1;
    const nm = extra.name ?? `${info.name}${players > 1 ? ` (${players}명)` : players === 1 && info.divisi ? '(솔로)' : ''}`;
    parts.push({ id, inst: info.snd, gm: info.gm, name: nm, sub: extra.sub ?? info.sub, clef: extra.clef ?? info.clef, players, band: true, notes: clip(notes, start, end), dyn: extra.dyn ?? dynFor(extra.role), tech: extra.tech || [], ...(info.disp ? { disp: info.disp } : {}), ...(info.trans ? { trans: info.trans } : {}), ...Object.fromEntries(Object.entries(extra).filter(([k]) => ['disp', 'group', 'drum', 'slash'].includes(k))) });
  };
  const E6 = (o.eng || 1) >= 6; // 6판(v51): 선율 옥타브를 프레이즈째 · 왼손·실로폰 가까운 자리로 · 아랫성부는 화음을 따라
  const altTone = (n, last, lo, hi) => { const c = chordAt(n.s); if (!c) return null; return nearest(tonesIn(chordTones(c, tonic), lo, hi), last); };
  const leadIn = (range) => E6 ? phraseFit(lead, range[0], range[1], altTone) : lead.map(n => ({ ...n, p: fit(n.p + 12 * Math.round(((range[0] + range[1]) / 2 - n.p) / 12), range[0], range[1]) })); // 6판: 전주 훅도 프레이즈째(예전: 음마다 가운데로 끌어와 선율 모양이 깨졌다)
  // 후렴이 없으면(수노 곡처럼 Intro·Verse만) 노래 구간 전체를 '주 구간'으로 본다
  const mainK = sections.some(x => kindOf(x.name) === 'chorus') ? 'chorus' : 'verse';
  // ── 8판(v56): 곡 흐름(에너지 1~5) — 같은 반주 무늬를 처음부터 끝까지 되풀이하지 않는다 ──
  //  전주 2 · 1절 2 → 2절 3 → 후렴 4 → 마지막 후렴 5 · 간주 2 · 후주 1
  //  후렴 표시가 없는 곡(학생 곡에 흔함)은 노래 구간을 8마디씩: 앞 8마디 2 → 가운데 3 → 마지막 8마디 4(절정)
  //  4마디 끝 필인 · 더 큰 구간 앞 빌드업 · 2마디마다 A/B 무늬 — 모두 사람이 실제로 칠 수 있는 범위에서
  const E8 = (o.eng || 1) >= 8, plain = !STRUM; // plain: 저마다 그루브가 있는 장르(펑크·보사·레게 …)는 그 무늬를 지킨다
  const secList = sections.map((x, i) => ({ ...x, kind: kindOf(x.name), e: sections[i + 1] ? sections[i + 1].s : end }));
  { const occ = {}; secList.forEach(x => { occ[x.kind] = (occ[x.kind] || 0) + 1; x.occ = occ[x.kind]; x.bars = Math.max(1, barOf(Math.max(x.s, x.e - 1)) - barOf(x.s) + 1); });
    const nCh = occ.chorus || 0;
    secList.forEach(x => { x.lv = x.kind === 'intro' ? (/^Outro/.test(x.name) ? 1 : 2) : x.kind === 'chorus' ? (x.occ === nCh && nCh > 1 ? 5 : 4) : mainK === 'verse' ? 2 : x.occ >= 2 ? 3 : 2; }); }
  const secAt = s => { let cur = secList[0]; for (const x of secList) if (x.s <= s) cur = x; return cur; };
  const lvAt = s => {
    if (!E8 || !secList.length) return 3;
    const x = secAt(s), b = barOf(s) - barOf(x.s);
    if (mainK === 'verse' && x.kind === 'verse') { if (x.bars <= 8) return x.occ >= 2 ? 3 : 2; if (b < 8) return 2; return b >= x.bars - 8 ? 4 : 3; } // 후렴이 없는 곡: 앞 8마디 2 · 마지막 8마디 4(절정) · 그 사이 3
    return x.lv;
  };
  const lvBar = b => lvAt(barStart(b));
  const secEndBar = b => { const x = secAt(barStart(b)); return barStart(b + 1) >= x.e; };
  const phraseEnd = b => { const x = secAt(barStart(b)); return (b - barOf(x.s)) % 4 === 3 && !secEndBar(b); }; // 4마디 끝(구간 끝은 구간 필인이 따로)
  const oddBar = s => (barOf(s) - barOf(secAt(s).s)) % 2 === 1; // 2마디 무늬의 B
  const octFit = (ns, [lo, hi]) => { if (!ns.length) return []; if (E6) return mono(phraseFit(ns, lo, hi, altTone)); const med = ns.map(n => n.p).sort((a, b) => a - b)[ns.length >> 1]; const sh = Math.round(((lo + hi) / 2 - med) / 12) * 12; return mono(ns.map(n => ({ ...n, p: fit(n.p + sh, lo, hi) }))); }; // 6판: 프레이즈째
  const melIn = k => melody.filter(m => m.p != null && m.s >= 0 && kindAt(m.s) === k).map(m => ({ p: m.p, s: m.s, d: m.d }));
  // 그 자리의 조 · 그 자리 화음(전조·반음계 화성에서도 어울리게)
  const tonicAt = s => (KEYS[keyAtS(Math.max(0, s), key)] || KEYS.C).tonic;
  const chordAt = s => { let c = null; for (const x of chords) { if (x.s <= s) c = x; else break; } return c; };
  // 아랫성부(3도·6도 아래): 그 자리 화음음 가운데 3~9반음 아래에서 가장 가까운 음 — 없으면 음계 3도
  const harmBelow = (p, s) => { const c = chordAt(s); if (c) { const t = chordTones(c, tonic); for (let d = 3; d <= 9; d++) if (t.includes(pc(p - d))) return p - d; } return below3(p, tonicAt(s)); };
  // 노래 아래 화음 선율(v51): 노래 음이 화음음이거나 한 박 넘게 끌면 그 자리 화음음 가운데 3도 → 6도 → 4·5도 아래(앞 음과 가까운 것),
  //  짧은 경과음은 그 자리 조의 음계 3도 아래로 나란히 — 예전에는 화음을 보지 않고 늘 원래 조의 3도 아래라 센박에 화음 밖 음이 나왔다(전조한 곳은 조도 어긋남)
  const harmUnder = ns => { let prev = null; const rank = d => (d === 3 || d === 4 ? 0 : d === 8 || d === 9 ? 1 : 2);
    const stepDown = (p, n, t0) => { if (!MAJOR.includes(pc(p - t0))) return null; let q = p, k = 0; while (k < n) { q--; if (MAJOR.includes(pc(q - t0))) k++; } return q; }; // 음계로 n칸 아래(3도 = 2칸, 6도 = 5칸)
    return ns.map(m => {
      const c = chordAt(m.s), t = c ? chordTones(c, tonic) : null, ct = t && t.includes(pc(m.p)); let cs = [];
      if (t && (ct || m.d >= 4)) for (let d = 3; d <= 9; d++) { if (t.includes(pc(m.p - d))) cs.push({ q: m.p - d, r: rank(d) }); }
      if (!cs.length) { const t0 = tonicAt(m.s); [[2, 0], [5, 1]].forEach(([n, r]) => { const q = stepDown(m.p, n, t0); if (q != null) cs.push({ q, r }); }); if (!cs.length) cs.push({ q: m.p - 3, r: 0 }); } // 짧은 경과음: 음계 3도 또는 6도 아래 — 앞 음과 가까운 쪽(나란히 움직이게)
      const cost = x => x.r * 1.2 + (prev != null ? Math.abs(x.q - prev) * .5 : 0); // 3도 > 6도 > 4·5도 · 앞 음과 가까운 것(성부가 한 자리를 지키게)
      const q = cs.sort((a, b) => cost(a) - cost(b))[0].q;
      prev = q; return { ...m, p: q };
    }); };
  const withThird = (ns, range, n) => n < 2 ? ns : ns.map(x => { const q = harmBelow(x.p, x.s); return q == null || q < range[0] ? x : { ...x, chord: [q, x.p] }; });
  // 학생 연주용으로 쉽게: 16분음표처럼 아주 짧은 음은 앞 음에 붙인다
  const easy = ns => { const out = []; mono(ns).forEach(n => { const l = out[out.length - 1]; if (n.d < 2 && l && l.s + l.d >= n.s) { l.d += n.d; return; } out.push({ ...n, d: Math.max(2, n.d) }); }); return mono(out); };
  // 길잡이음 대선율: 화음의 3음을 앞 음에서 가장 가깝게 잇고, 박을 나누면 이웃 화음음으로 살짝 움직인다
  // 대선율(v21): 길잡이음(3음 · 7화음이면 7음)을 가까이 잇고(7음은 다음 화음의 3음으로 2도 내려 해결),
  //  노래가 길게 끌거나 쉬는 곳에서는 다음 길잡이음까지 음계로 걸어가며(경과음) 노래와 반대로 움직인다 · 노래와 2도로 부딪치면 다른 화음음
  const melAt = s => { const m = melody.find(x => x.p != null && x.s <= s && x.s + x.d > s); return m ? m.p : null; };
  const melLow = (a, b) => { let lo = null; melody.forEach(x => { if (x.p != null && x.d >= 2 && x.s < b && x.s + x.d > a) lo = lo == null ? x.p : Math.min(lo, x.p); }); return lo; };
  const melBusy = (a, b) => melody.filter(x => x.p != null && x.s >= a && x.s < b).length;
  const scaleNear = (p, s, dir) => { const t = tonicAt(s); let q = p; do { q += dir; } while (!MAJOR.includes(pc(q - t)) && Math.abs(q - p) < 3); return q; };
  function guide(range, pat, players = 1) {
    const out = []; let prev = Math.round((range[0] + range[1]) / 2);
    const gOf = (c, from) => { const t = chordTones(c, tonic), want = t.length > 3 ? [t[1], t[3]] : [t[1]]; return nearest(tonesIn(want, range[0], range[1]), from) ?? nearest(tonesIn(t, range[0], range[1]), from); };
    const clash = (p, s) => { const m = melAt(s); return m != null && Math.abs(p - m) <= 2 && Math.abs(p - m) > 0; };
    chords.forEach((c, ci) => {
      const t = chordTones(c, tonic); let g = gOf(c, prev);
      if (g == null) return;
      if (clash(g, c.s)) { const alt = nearest(tonesIn(t, range[0], range[1]).filter(x => !clash(x, c.s)), g); if (alt != null) g = alt; }
      prev = g;
      const nc = chords[ci + 1], quiet = melBusy(c.s + (c.d >> 1), c.s + c.d) <= 1; // 뒤 반이 조용하면 걸어간다
      if (c.s !== lastS && nc && quiet && c.d >= 8 && kindAt(c.s) !== 'intro') {
        const half = c.d >> 1, tgt = gOf(nc, g) ?? g, dir = Math.sign(tgt - g) || (melAt(c.s) != null && melAt(c.s) > g ? -1 : 1);
        out.push({ p: g, s: c.s, d: half });
        let q = g; const step = half >= 8 ? 4 : 2;
        for (let u = half; u < c.d; u += step) { const nx = scaleNear(q, c.s + u, dir); if ((dir > 0 && nx >= tgt) || (dir < 0 && nx <= tgt) || nx < range[0] || nx > range[1]) break; q = nx; if (!clash(q, c.s + u)) out.push({ p: q, s: c.s + u, d: Math.min(step, c.d - u) }); }
        const last = out[out.length - 1]; if (last.s + last.d < c.s + c.d) last.d = c.s + c.d - last.s;
        return;
      }
      (c.s === lastS ? [[0, c.d]] : pat(c)).forEach(([u, d], k) => {
        if (u >= c.d) return;
        let p = g; if (k % 2 === 1) { const a = nearest(tonesIn([t[0], t[2]], range[0], range[1]), g); if (a != null && Math.abs(a - g) <= 5 && !clash(a, c.s + u)) p = a; }
        out.push({ p, s: c.s + u, d: Math.min(d, c.d - u) });
      });
    });
    const res = mono(out);
    if (players > 1) res.forEach(n => { const q = harmBelow(n.p, n.s); if (q != null && q >= range[0]) n.chord = [q, n.p]; }); // 둘 이상이면 아랫성부도(악기 음역 안에서만)
    return res;
  }
  // 베이스 진행(v21): 두 박 넘게 끄는 음은 다음 화음 앞 한 박을 경과음·반음 접근음으로(벌스는 음계 2도, 후렴은 반음)
  function approachBass(ns, range) {
    if (['dance', 'hiphop'].includes(genre) || !is44()) return ns;
    const out = [];
    mono(ns).forEach((n, i, arr) => {
      const nx = arr[i + 1], k = kindAt(n.s); n = { ...n };
      if (nx && n.s + n.d === nx.s && n.d >= 8 && k !== 'intro' && nx.s <= lastS && chords.some(c => c.s === nx.s) && nx.p !== n.p) {
        const t = nx.p, up = t > n.p, a = (k === mainK && !soft) ? t + (up ? -1 : 1) : scaleNear(t, nx.s, up ? -1 : 1);
        if (a >= range[0] && a <= range[1] && a !== n.p) { n.d -= 4; out.push(n); out.push({ p: a, s: n.s + n.d, d: 4 }); return; }
      }
      out.push(n);
    });
    return out;
  }
  const hookOr = (range, ns) => mono([...leadIn(range), ...ns]);
  const lastLong = (range, ns) => { const c = chords.find(x => x.s === lastS); if (!c) return ns; const t = chordTones(c, tonic), p = nearest(tonesIn([t[0]], range[0], range[1]), ns.length ? ns[ns.length - 1].p : range[0] + 7); return p == null ? ns : mono([...ns.filter(n => n.s < c.s), { p, s: c.s, d: c.d }]); };
  // 타악기: 마디마다 무늬(구간에 따라)
  function patHits(fn) { const hits = []; for (let b = barOf(start); barStart(b) < end; b++) { const s0 = barStart(b), L = barLen(b); useMeter(meterAtBar(b), () => fn(kindAt(s0), s0 + L >= end)).forEach(([u, kit]) => { if (u < L) hits.push({ s: s0 + u, kit }); }); } return hits; }
  function percNotes(hits) {
    const by = new Map(); hits.forEach(h => { if (h.s < start || h.s >= end) return; if (!by.has(h.s)) by.set(h.s, new Set()); h.kit.forEach(k => by.get(h.s).add(k)); });
    const ss = [...by.keys()].sort((x, y) => x - y);
    return ss.map((s, i) => { const kit = [...by.get(s)]; return { s, d: Math.min((ss[i + 1] ?? end) - s, 4, barStart(barOf(s) + 1) - s), p: { kick: 36, snare: 38, tamb: 54 }[kit[0]] || 38, kit }; });
  }

  // 플루트(관악기 독주/합주): 전주는 훅 선율, 벌스는 쉼, 후렴은 노래를 옥타브 위로 — 2명 이상이면 3도 아래를 함께
  if (ens.flute > 0) {
    const info = ENS.flute, n = Math.min(ens.flute, info.divisi);
    let top = src.flute && src.flute.length ? lineFrom(src.flute, 0, info.range) : null;
    if (!top || !top.length) {
      top = leadIn(info.range);
      top = mono([...top, ...octFit(melIn(mainK), info.range)]);
    }
    const ns = top.map(x => { if (n < 2) return x; const q = harmBelow(x.p, x.s); return q == null || q < info.range[0] ? x : { ...x, chord: [q, x.p] }; });
    add('flute', info, ns, { players: ens.flute, role: 'lead' });
  }
  // 리코더(반 전체도): 전주 훅 + 주 구간 노래 선율을 쉽게 — 2명 이상이면 3도 아래를 함께
  if (ens.recorder > 0) {
    const info = ENS.recorder, n = Math.min(ens.recorder, info.divisi);
    const ns = easy(hookOr(info.range, octFit(melIn(mainK), info.range)));
    add('rec', info, withThird(lastLong(info.range, ns), info.range, n), { players: ens.recorder, role: 'lead', tech: ns.length ? [{ s: ns[0].s, text: '한 옥타브 아래로 적음' }] : [] });
  }
  // 클라리넷: 벌스는 길잡이음 대선율(길게), 주 구간은 노래의 3도 아래 화음 선율
  if (ens.clarinet > 0) {
    const info = ENS.clarinet, n = Math.min(ens.clarinet, info.divisi);
    const cm = mainK === 'chorus' ? guide(info.range, c => H2(c), n).filter(x => kindAt(x.s) === 'verse') : [];
    const har = octFit(E6 ? harmUnder(melIn(mainK)) : melIn(mainK).map(m => ({ ...m, p: below3(m.p, tonic) ?? m.p - 3 })), info.range); // 6판: 그 자리 화음·조를 따르는 아랫성부
    add('cl', info, easy([...cm, ...har]), { players: ens.clarinet });
  }
  // 알토 색소폰: 벌스는 길게, 주 구간은 팝 혼 리프(엇박 찌르기)
  if (ens.sax > 0) {
    const info = ENS.sax, n = Math.min(ens.sax, info.divisi);
    const ns = guide(info.range, c => kindAt(c.s) === mainK ? (is44() ? [[0, 3], [6, 2], [10, 4]] : H2(c).map(([u, d]) => [u, Math.max(2, d >> 1)])) : kindAt(c.s) === 'intro' ? [] : H1(c), n);
    add('sax', info, ns, { players: ens.sax, tech: sections.filter(x => kindOf(x.name) === mainK).slice(0, 1).map(x => ({ s: x.s, text: '짧고 힘있게' })) });
  }
  // 트럼펫: 전주 훅 + 주 구간 노래 선율(밝게) — 수노 관악 스템이 있으면 그 맨 위 선율
  if (ens.trumpet > 0) {
    const info = ENS.trumpet, n = Math.min(ens.trumpet, info.divisi);
    let ns = src.brass && src.brass.length ? lineFrom(src.brass, 0, info.range) : [];
    if (!ns.length) ns = easy(hookOr(info.range, octFit(melIn(mainK), info.range)));
    add('tpt', info, withThird(lastLong(info.range, ns), info.range, n), { players: ens.trumpet, role: 'lead' });
  }
  // 트롬본: 후렴과 끝에서 길게(근음·3음) — 2명 이상이면 두 음
  if (ens.trombone > 0) {
    const info = ENS.trombone, n = Math.min(ens.trombone, info.divisi), ns = [];
    if (src.brass && src.brass.length) { const a = lineFrom(src.brass, 0, info.range), b = n > 1 ? lineFrom(src.brass, 1, info.range) : []; a.forEach(x => { const y = b.find(z => z.s === x.s); ns.push(y && y.p < x.p ? { ...x, chord: [y.p, x.p] } : x); }); }
    else {
      let hiP = 57, loP = 50;
      chords.forEach(c => {
        if (kindAt(c.s) !== 'chorus' && c.s !== lastS) return;
        const t = chordTones(c, tonic);
        hiP = nearest(tonesIn([t[1], t[2]], 50, 64), hiP); loP = nearest(tonesIn([t[0]], 43, hiP - 3), loP) ?? hiP - 7;
        const ps = n > 1 ? [loP, hiP] : [hiP];
        (c.s === lastS ? [[0, c.d]] : H2(c)).forEach(([u, d]) => ns.push({ p: ps[0], s: c.s + u, d, chord: ps.length > 1 ? ps : undefined }));
      });
    }
    add('tbn', info, ns, { players: ens.trombone });
  }
  // 바이올린: 전주 훅 · 벌스 높은 길잡이음 · 주 구간 노래를 옥타브 위로 — 수노 현악 스템이 있으면 맨 위 선율
  if (ens.violin > 0) {
    const info = ENS.violin, n = Math.min(ens.violin, info.divisi);
    let ns = src.strings && src.strings.length ? lineFrom(src.strings, 0, info.range) : [];
    if (!ns.length) {
      const cm = mainK === 'chorus' ? guide([67, 84], H1).filter(x => kindAt(x.s) === 'verse') : [];
      ns = mono([...leadIn(info.range), ...cm, ...octFit(melIn(mainK).map(m => ({ ...m, p: m.p + 12 })), [67, 88])]);
    }
    add('vn', info, withThird(lastLong(info.range, ns), info.range, n), { players: ens.violin, role: 'lead' });
  }
  // 첼로: 근음을 길게(벌스) · 근음과 5음(주 구간) — 베이스 기타와 겹쳐도 활로 길게
  if (ens.cello > 0) {
    const info = ENS.cello, ns = [];
    chords.forEach(c => {
      const r = fit(bassOf(c, tonic), 36, 47), k = c.s === lastS ? 'end' : kindAt(c.s);
      const pat = k === 'end' || k === 'intro' || k === 'verse' ? [[0, c.d, r]] : H2(c).map(([u, d], i) => [u, d, i % 2 ? up5(c, r) : r]);
      pat.forEach(([u, d, p]) => ns.push({ p: fit(p, ...info.range), s: c.s + u, d }));
    });
    add('vc', info, approachBass(mono(ns), info.range), { players: ens.cello, tech: [{ s: start, text: 'arco' }] });
  }
  // 기타: 1 = 리듬(전주 길게 울림 · 벌스 팜 뮤트 8분 · 후렴 스트로크), 2 = 리드(전주 훅 · 아르페지오)
  if (ens.guitar > 0) {
    const info = ENS.guitar, nm = (electric ? '일렉기타' : '어쿠스틱 기타');
    const two = ens.guitar >= 2;
    const g1 = [];
    const strum = STRUM || { pop: [0, 4, 6, 10, 12], rock: [0, 4, 6, 10, 12], acoustic: [0, 4, 6, 10, 12], ballad: [0, 8], dance: [2, 6, 10, 14], hiphop: [0, 10] }[genre] || [0, 4, 8, 12];
    const strumX = { ballad: 'groups', hiphop: 'groups', dance: 'off' }[genre] || 'strum';
    chords.forEach(c => {
      const k = c.s === lastS ? 'end' : kindAt(c.s);
      let pat, power = false;
      const lv = lvAt(c.s);
      if (k === 'end' || k === 'intro') pat = [[0, c.d]];
      else if (E8 && plain && lv <= 2) pat = soft ? [[0, c.d]] : H2(c); // 8판: 1절은 길게 울려 노래를 비워 둔다
      else if (E8 && plain && lv >= 5 && is44() && !soft) { const st = [0, 4, 6, 10, 12, 14].filter(u => u < c.d); pat = st.map((u, i) => [u, (st[i + 1] ?? c.d) - u]); } // 마지막 후렴: 더 촘촘한 스트로크
      else if (k === 'verse' && rockish && !soft) { power = true; pat = []; for (let u = 0; u < c.d; u += 2) pat.push([u, 2]); }
      else if (k === 'verse' && soft) pat = H2(c);
      else if (!is44()) pat = posIn(c, barPos(strumX));
      else { const st = strum.filter(u => u < c.d); pat = st.map((u, i) => [u, (st[i + 1] ?? c.d) - u]); }
      const v = guitarShape(c, tonic, power);
      pat.forEach(([u, d]) => g1.push({ p: v[0], s: c.s + u, d, chord: v }));
    });
    const tech1 = sections.map(x => { const k = kindOf(x.name); return { s: x.s, text: k === 'intro' ? (electric ? 'Dist. (let ring)' : 'Strum (길게 울림)') : k === 'chorus' ? (electric ? 'Dist. (스트로크)' : 'Strum (스트로크)') : rockish && !soft ? 'P.M. (팜 뮤트)' : 'Clean (길게 울림)' }; });
    add('gtr1', info, g1, { name: two ? nm + ' 1' : nm, sub: two ? 'Gtr. 1' : 'Gtr.', disp: 12, tech: tech1, role: 'rhythm' });
    if (two) {
      const g2 = leadIn([55, 76]);
      chords.forEach(c => {
        const k = kindAt(c.s); if (k === 'intro' && lead.length) return;
        if (E8 && plain && c.s !== lastS && lvAt(c.s) <= 2) return; // 8판: 1절은 기타 1만 — 2절부터 아르페지오가 더해진다
        const r = fit(pc(tonic + c.r), 48, 59), t = chordTones(c, tonic), third = fit(t[1], r + 12, r + 23);
        const seq = c.s === lastS ? [r] : [r, r + 7, r + 12, third, r + 12, r + 7, r + 12, third];
        const step = c.s === lastS ? c.d : k === 'chorus' ? 4 : 2;
        for (let u = 0, i = 0; u < c.d; u += step, i++) g2.push({ p: Math.min(76, seq[i % seq.length]), s: c.s + u, d: step });
      });
      const tech2 = sections.map(x => { const k = kindOf(x.name); return { s: x.s, text: k === 'intro' ? 'Lead · Clean' : k === 'chorus' ? 'Clean · 아르페지오' : 'Clean · let ring' }; });
      add('gtr2', info, mono(g2), { name: nm + ' 2', sub: 'Gtr. 2', disp: 12, tech: tech2, role: 'lead' });
    }
  }
  // 우쿨렐레(반 전체도): 리듬 빗금 + 코드 기호 — 스트로크 무늬는 장르에 따라
  if (ens.uke > 0) {
    const info = ENS.uke, ns = []; let prev = null;
    const strum = STRUM || { pop: [0, 4, 6, 10, 12], acoustic: [0, 4, 6, 10, 12], ballad: [0, 8], rock: [0, 2, 4, 6, 8, 10, 12, 14], dance: [2, 6, 10, 14], hiphop: [0, 6, 10] }[genre] || [0, 4, 8, 12];
    chords.forEach(c => {
      const v = closeVoicing(chordTones(c, tonic), prev, 60, 76, 3, vctx(c)); prev = v;
      const k = c.s === lastS ? 'end' : kindAt(c.s);
      if (!is44()) { const pk = k === 'end' || k === 'intro' ? null : k === 'verse' && mainK === 'chorus' && !soft ? 'beats' : ({ ballad: 'groups', hiphop: 'groups', dance: 'off', rock: 'eighths' }[genre] || 'strum'); (pk ? posIn(c, barPos(pk)) : [[0, c.d]]).forEach(([u, d]) => ns.push({ p: v[0], s: c.s + u, d, chord: v })); return; }
      const st = k === 'end' || k === 'intro' ? [0] : k === 'verse' && mainK === 'chorus' && !soft ? [0, 4, 8, 12] : strum;
      const us = st.filter(u => u < c.d);
      us.forEach((u, i) => ns.push({ p: v[0], s: c.s + u, d: (us[i + 1] ?? c.d) - u, chord: v }));
    });
    const tech = sections.map(x => ({ s: x.s, text: { intro: '길게 울림', verse: mainK === 'chorus' ? '↓ 4분 스트로크' : '↓ ↓↑ ↑↓↑', chorus: '↓ ↓↑ ↑↓↑' }[kindOf(x.name)] }));
    add('uke', info, ns, { players: ens.uke, slash: true, tech });
  }
  // 키보드: 큰보표(오른손 밀집 화음 · 왼손 근음)
  if (ens.keys > 0) {
    const info = ENS.keys;
    let R = [], L = [];
    if (src.keys && src.keys.length) {
      onsets(src.keys).forEach(g => {
        const low = g.ps[g.ps.length - 1];
        if (low < 57 || g.ps.length > 3) L.push({ p: fit(low, 36, 55), s: g.s, d: g.d });
        const up = g.ps.filter(p => p >= 55); if (!up.length) return;
        const hand = [...new Set(up.filter(p => p >= up[0] - 12).map(p => fit(p, 55, 84)))].sort((a, b) => a - b).slice(-3);
        R.push({ p: hand[0], s: g.s, d: g.d, chord: hand.length > 1 ? hand : undefined });
      });
      R = mono(R); L = mono(L);
    } else {
      let prev = null, prevRoot = null;
      const rootNear = c => { const b = bassOf(c, tonic); if (!E6) return fit(b, 40, 52); const cs = tonesIn([b], 38, 53); const r = prevRoot == null ? fit(b, 40, 52) : cs.reduce((x, p) => (x == null || Math.abs(p - prevRoot) + Math.abs(p - 46) * .35 < Math.abs(x - prevRoot) + Math.abs(x - 46) * .35 ? p : x), null); prevRoot = r; return r; }; // 6판: 왼손 근음은 앞 근음과 가까운 옥타브(예전: E2~E3 칸에 고정이라 D3→E2처럼 뛰었다)
      const rhPat = RH || { pop: [[0, 8], [8, 8]], rock: [[0, 4], [4, 4], [8, 4], [12, 4]], acoustic: [[0, 8], [8, 8]], ballad: 'broken', dance: [[2, 2], [6, 2], [10, 2], [14, 2]], hiphop: [[0, 16]] }[genre] || [[0, 8], [8, 8]];
      chords.forEach(c => {
        const mTop = melAt(c.s), mLo = (o.eng || 1) >= 4 ? melLow(c.s, c.s + c.d) : null;
        const hiR = mTop != null ? (mLo != null ? Math.max(64, Math.min(79, Math.min(mTop, mLo + 2) - 1)) : Math.max(67, Math.min(79, mTop - 1))) : 79; // 오른손 화음은 노래 아래로(4판: 그 화음 동안 노래의 가장 낮은 음까지 보고)
        const t = chordTones(c, tonic), v = closeVoicing(t, prev, 55, hiR, 3, vctx(c)); prev = v;
        const root = rootNear(c), last = c.s === lastS, intro = kindAt(c.s) === 'intro';
        if (is44() && !last && !intro && !RH && ['pop', 'acoustic', 'ballad', 'orch'].includes(genre)) { // 피아노다운 짜임(v21) — 저마다 반주 리듬이 있는 장르(v51)는 그 리듬으로
          const k = kindAt(c.s), lv = lvAt(c.s), main = E8 ? lv >= 4 : k === mainK, slow = genre === 'ballad' || genre === 'orch' || soft;
          const cut = pat => pat.filter(([u]) => u < c.d).map(([u, d]) => [u, Math.min(d, c.d - u)]);
          if (E8 && lv <= 2 && !slow) { // 8판 1절: 오른손 2분음표 화음 · 왼손 온음표 — 노래를 비워 둔다
            cut([[0, 8], [8, 8]]).forEach(([u, d]) => R.push({ p: v[0], s: c.s + u, d, chord: v }));
            L.push({ p: root, s: c.s, d: c.d }); return;
          }
          if (E8 && lv === 3 && oddBar(c.s) && c.d >= 8) { // 8판 2절: 2마디 무늬 B — 오른손 펼침화음(8분), 왼손 뿌리·5음
            const seq = slow ? [v[0], v[1], v[2], v[1]] : [v[0], v[2], v[1], v[2]];
            for (let u = 0, i = 0; u < c.d; u += 2, i++) R.push({ p: seq[i % 4], s: c.s + u, d: 2 });
            cut([[0, 8], [8, 8]]).forEach(([u, d], i) => L.push({ p: i ? up5(c, root) : root, s: c.s + u, d })); return;
          }
          const rhP = slow ? (main ? [[0, 4], [4, 4], [8, 4], [12, 4]] : [[0, 8], [8, 8]]) : (main ? [[0, 4], [4, 2], [6, 2], [8, 4], [12, 2], [14, 2]] : [[0, 6], [6, 2], [8, 8]]);
          const v5 = E8 && lv >= 5 && v[v.length - 1] - v[0] < 12 && v[0] + 12 <= 84 ? [...v, v[0] + 12] : v; // 8판 마지막 후렴: 오른손 맨 위에 8도를 더해 힘있게(한 손 한 옥타브 안)
          cut(rhP).forEach(([u, d]) => R.push({ p: v5[0], s: c.s + u, d, chord: v5 }));
          if (slow) { // 왼손 펼침화음(8분): 뿌리 · 5음 · 8도 · 10도
            const th = t.length ? fit(t[1], root + 12, root + 23) : root + 16, seq = [root, up5(c, root), root + 12, th, root + 12, up5(c, root)];
            for (let u = 0, i = 0; u < c.d; u += 2, i++) L.push({ p: seq[i % seq.length], s: c.s + u, d: 2 });
          } else cut(main ? [[0, 6], [6, 2], [8, 6], [14, 2]] : [[0, 8], [8, 8]]).forEach(([u, d], i) => L.push({ p: main && i % 2 ? (i === 1 ? root + 12 : up5(c, root)) : root, s: c.s + u, d }));
          return;
        }
        let rh = last || intro ? [[0, c.d]] : rhPat;
        if (!is44() && rh !== 'broken' && !(last || intro)) rh = genre === 'rock' ? posIn(c, barPos('beats')) : genre === 'dance' ? posIn(c, barPos('off')).filter(([u]) => u > 0).map(([u]) => [u, 2]) : genre === 'hiphop' ? [[0, c.d]] : H2(c);
        if (rh === 'broken' && !is44()) posIn(c, barPos('beats')).forEach(([u, d], k) => R.push({ p: [v[0], v[1], v[2], v[1]][k % 4], s: c.s + u, d }));
        else if (rh === 'broken') [v[0], v[1], v[2], v[1]].forEach((p, k) => { if (k * 4 < c.d) R.push({ p, s: c.s + k * 4, d: 4 }); });
        else rh.forEach(([u, d]) => { if (u < c.d) R.push({ p: v[0], s: c.s + u, d: Math.min(d, c.d - u), chord: v }); });
        const lh = last || soft ? [[0, c.d]] : is44() ? [[0, 8], [8, 8]] : H2(c);
        lh.forEach(([u, d]) => { if (u < c.d) L.push({ p: root, s: c.s + u, d: Math.min(d, c.d - u) }); });
      });
    }
    add('kbdR', info, R, { clef: 'treble', group: 'kbd' });
    add('kbdL', info, L, { clef: 'bass', group: 'kbd', name: '', sub: '' });
  }
  // 스트링(현악 합주): 인원만큼 나눠 길게 — 1명 1음, 2명 2음, 3명 이상 3음
  if (ens.strings > 0) {
    const info = ENS.strings, n = Math.min(ens.strings, info.divisi), ns = [];
    if (src.strings && src.strings.length) {
      const ls = [0, 1, 2].slice(0, n).map(k => lineFrom(src.strings, k, info.range));
      ls[0].forEach(x => { const ps = [x.p, ...ls.slice(1).map(l => (l.find(z => z.s === x.s) || {}).p).filter(p => p != null && p < x.p)]; ns.push({ ...x, chord: ps.length > 1 ? ps.sort((a, b) => a - b) : undefined }); });
    } else {
      let prev = null;
      chords.forEach(c => {
        const v = closeVoicing(chordTones(c, tonic), prev, 62, 81, n, vctx(c)); prev = n >= 3 ? v : prev;
        const lv = lvAt(c.s);
        if (E8 && c.s !== lastS && lv <= 2 && kindAt(c.s) !== 'intro' && (ens.keys > 0 || ens.guitar > 0 || ens.uke > 0)) return; // 8판: 1절은 쉬었다가 2절에 들어와 소리를 쌓는다
        const pat = c.s === lastS || kindAt(c.s) === 'intro' || soft || (E8 && lv === 3) ? [[0, c.d]] : H2(c);
        const vv = E8 && lv >= 5 && n >= 2 && v[v.length - 1] + 12 <= info.range[1] ? v.map((p, i) => (i === v.length - 1 ? p + 12 : p)).sort((a, b) => a - b) : v; // 마지막 후렴: 맨 윗성부를 8도 위로
        pat.forEach(([u, d]) => ns.push({ p: vv[0], s: c.s + u, d, chord: vv.length > 1 ? vv : undefined }));
      });
    }
    add('str', info, ns, { players: ens.strings });
  }
  // 베이스기타: 한 줄(악보는 한 옥타브 위로) — 전주는 2분음표 근음
  if (ens.bass > 0) {
    const info = ENS.bass;
    let ns;
    if (src.bass && src.bass.length) ns = lineFrom(src.bass.map(n => ({ ...n, p: Math.min(...(n.chord || [n.p])) })), 0, info.range);
    else {
      ns = (old.bass || []).filter(n => n.s >= 0).map(n => ({ ...n, p: fit(n.p, ...info.range) }));
      chords.filter(c => c.s < 0 || !old.bass).forEach(c => { const r = fit(bassOf(c, tonic), 28, 43); H2(c).forEach(([u, d]) => ns.push({ p: r, s: c.s + u, d })); });
      if (E8 && plain && is44()) { // 8판: 1절 2분음표 → 2절 그대로(경과음) → 후렴 8분 몰아가기(록) · 뿌리-8도 무늬(팝) → 마지막 후렴 더 촘촘히
        const drive = c => { const r = fit(bassOf(c, tonic), 28, 43), o8 = r + 12 <= info.range[1] ? r + 12 : r, f5 = fit(up5(c, r), 28, 47), lv = lvAt(c.s);
          if (c.s === lastS) return [[0, c.d, r]];
          if (lv <= 2) return H2(c).map(([u, d]) => [u, d, r]);
          if (lv < 4) return null; // 2절: 예전 무늬(경과음·접근음)
          if (rockish && !soft) { const o = []; for (let u = 0; u < c.d; u += 2) o.push([u, 2, lv >= 5 && u % 8 === 6 ? o8 : r]); return o; }
          if (soft) return [[0, Math.min(8, c.d), r], ...(c.d > 8 ? [[8, c.d - 8, f5]] : [])];
          return [[0, 4, r], [6, 2, r], [8, 4, f5], [12, 2, r], [14, 2, lv >= 5 ? o8 : r]].filter(([u]) => u < c.d).map(([u, d, p]) => [u, Math.min(d, c.d - u), p]);
        };
        const keep = ns.filter(n => { const c = chords.find(x => x.s <= n.s && x.s + x.d > n.s); return !c || drive(c) == null; });
        const add8 = []; chords.forEach(c => { const pt = drive(c); if (pt) pt.forEach(([u, d, p]) => add8.push({ p, s: c.s + u, d })); });
        ns = mono([...keep, ...add8]);
      }
      ns = approachBass(mono(ns), info.range);
    }
    add('bass', info, ns, { disp: 12 });
  }
  // 실로폰: 전주 훅 · 주 구간은 화음음 8분음표 아르페지오(반짝이는 종소리)
  if (ens.mallet > 0) {
    const info = ENS.mallet, ns = [...leadIn([72, 91])]; let prevR = null;
    chords.forEach(c => {
      const k = c.s === lastS ? 'end' : kindAt(c.s); if (k === 'intro' && lead.length) return;
      const t = chordTones(c, tonic);
      let r = fit(t[0], 72, 83);
      if (E6) { r = prevR == null ? r : nearest(tonesIn([t[0]], 67, c.d <= 8 ? 86 : 81), prevR); } // 반 마디(맨 위가 5음)면 조금 더 높이까지 // 6판: 펼침화음 자리를 앞 화음 끝음과 가깝게(예전: 화음마다 뿌리를 72~83 칸에 고정해 화음이 바뀔 때마다 뛰었다)
      const seq = [r, fit(t[1], r, r + 11), fit(t[2], r, r + 11), r + 12];
      if (k === 'end') { ns.push({ p: E6 ? seq[0] : r + 12, s: c.s, d: c.d }); return; }
      if (k !== mainK) { if (E6) prevR = seq[1]; return; }
      const order = E6 && c.d <= 8 ? [0, 1, 2, 1] : E6 && r + 12 > info.range[1] ? [0, 1, 2, 1, 0, 1, 2, 1] : [0, 1, 2, 3, 2, 1, 0, 1]; // 6판: 반 마디 화음은 올라갔다 내려와(맨 위 8도에서 끝나 다음 뿌리로 뛰지 않게)
      if (E6) prevR = seq[order[(Math.ceil(c.d / 2) - 1) % order.length]];
      for (let u = 0, i = 0; u < c.d; u += 2, i++) ns.push({ p: Math.min(info.range[1], seq[order[i % 8]]), s: c.s + u, d: 2 });
    });
    add('xyl', info, mono(ns), { players: ens.mallet, tech: [{ s: start, text: '단단한 채' }] });
  }
  // 드럼: 드러머 한 사람 — 전주는 첫 마디 무늬를 이어 쓰고 처음에 크래시
  if (ens.drums > 0) {
    const info = ENS.drums;
    let hits = (src.drums && src.drums.length ? src.drums : old.drums || []).map(n => ({ s: n.s, kit: n.kit || [kitOf(n.p)] }));
    if (o.intro > 0 && start < 0 && !(src.drums && src.drums.length)) { // 전주(온마디)만 — 못갖춘마디는 반주가 쉰다
      const bar0 = hits.filter(h => h.s >= 0 && h.s < BAR).map(h => (h.kit.includes('crash') ? { ...h, kit: [...h.kit.filter(k => k !== 'crash'), 'hat'] } : h));
      for (let b = start; b < 0; b += BAR) bar0.forEach(h => hits.push({ s: b + h.s, kit: h.kit }));
      hits.push({ s: start, kit: ['crash', 'kick'] });
    }
    if (E8 && !(src.drums && src.drums.length) && is44()) { // 8판(v56): 곡 흐름대로 — 가벼운 곳 4분 하이햇 · 4마디 끝 필인 · 커지는 자리 빌드업 · 새 구간 크래시 · 마지막 후렴 라이드와 2마디 크래시
      const put = (b, list) => list.forEach(([u, kit]) => { const at = barStart(b) + u; if (at >= start && at < end) hits.push({ s: at, kit }); });
      const SN = (u, k = false) => [u, k ? ['snare', 'kick'] : ['snare']];
      for (let b = barOf(start); barStart(b) < end; b++) {
        const s0 = barStart(b); if (s0 >= lastS) break;
        const lv = lvBar(b), nl = lvBar(b + 1), bound = barStart(b + 1) < end && (secEndBar(b) || nl !== lv);
        if (plain) hits = hits.map(h => {
          if (h.s < s0 || h.s >= s0 + BAR || !h.kit.includes('hat')) return h;
          if (lv <= 2 && (h.s - s0) % 4) { const k = h.kit.filter(x => x !== 'hat'); return k.length ? { ...h, kit: k } : null; } // 가벼운 곳: 하이햇은 4분음표만
          if (lv >= 5 && !soft) return { ...h, kit: h.kit.map(x => (x === 'hat' ? 'ride' : x)) }; // 마지막 후렴: 라이드로 크게
          return h;
        }).filter(Boolean);
        if (plain && rockish && !soft && lv >= 4 && oddBar(s0) && !bound && !phraseEnd(b)) put(b, [[10, ['kick']]]); // 후렴 2마디 무늬 B: 큰북 하나 더
        if (lv >= 5 && !oddBar(s0) && !bound && s0 >= 0) put(b, [[0, ['crash', 'kick']]]); // 마지막 후렴: 2마디마다 크래시
        const jump = bound ? nl - lv : 0;
        let fill = null;
        if (bound) fill = jump >= 2 && !soft ? [SN(0, 1), SN(2), SN(4, 1), SN(6), SN(8, 1), SN(9), SN(10), SN(11), SN(12, 1), SN(13), [14, ['tom']], [15, ['tom']]] // 한 마디 빌드업(8분 → 16분)
          : jump >= 1 || lv >= 4 ? (soft ? [SN(8, 1), SN(12), [14, ['tom']]] : [SN(8, 1), SN(10), SN(12), SN(13), [14, ['tom']], [15, ['tom']]]) // 2박 필인
          : (soft ? [SN(12, 1), [14, ['tom']]] : [SN(12, 1), SN(13), [14, ['tom']], [15, ['tom']]]); // 1박 필인
        else if (phraseEnd(b)) fill = lv <= 2 ? [SN(14)] : lv === 3 ? (soft ? [SN(12), SN(14)] : [SN(12, 1), SN(13), [14, ['tom']], [15, ['tom']]]) : [SN(8, 1), SN(10), SN(12), SN(13), [14, ['tom']], [15, ['tom']]];
        if (fill) { const a0 = s0 + fill[0][0]; hits = hits.filter(h => h.s < a0 || h.s >= s0 + BAR); put(b, fill); }
        if (bound) { const n0 = barStart(b + 1); if (n0 <= lastS) { hits = hits.filter(h => h.s !== n0); hits.push({ s: n0, kit: ['crash', 'kick'] }); } }
      }
      if (lastS > start) { hits = hits.filter(h => h.s !== lastS); hits.push({ s: lastS, kit: ['crash', 'kick'] }); }
    } else if (!(src.drums && src.drums.length) && is44()) { // 필인(v21): 구간이 바뀌기 앞 한 박은 작은북·탐으로 채우고, 새 구간 첫 박은 심벌
      sections.forEach((x, i) => {
        if (!i || x.s <= start || x.s > end) return;
        const a = x.s - 4; hits = hits.filter(h => h.s < a || h.s >= x.s);
        (soft ? [[0, ['snare']], [2, ['tom']]] : [[0, ['snare']], [1, ['snare']], [2, ['tom']], [3, ['tom']]]).forEach(([u, kit]) => hits.push({ s: a + u, kit: [...kit, ...(u === 0 ? ['kick'] : [])] }));
        hits = hits.filter(h => h.s !== x.s); hits.push({ s: x.s, kit: ['crash', 'kick'] });
      });
      if (lastS > start) { hits = hits.filter(h => h.s !== lastS); hits.push({ s: lastS, kit: ['crash', 'kick'] }); }
    }
    add('drums', info, drumPart(hits, start, end), { drum: true });
  }
  // 카혼: 가운데(저음 = 큰북 자리)와 모서리(고음 = 작은북 자리) — 드럼 무늬가 있으면 그 큰북·작은북만
  if (ens.cajon > 0) {
    const info = ENS.cajon;
    const base = (src.drums && src.drums.length ? src.drums : old.drums || []).map(n => ({ s: n.s, kit: (n.kit || [kitOf(n.p)]).map(k => (k === 'kick' || k === 'tom' ? 'kick' : k === 'snare' || k === 'crash' ? 'snare' : null)).filter(Boolean) })).filter(h => h.kit.length);
    const hits = base.length ? base : patHits((k, last) => !is44() ? percX(k, last, k === 'chorus' || mainK === 'verse') : last ? [[0, ['kick']]] : k === 'intro' ? [[0, ['kick']], [8, ['snare']]] : k === 'chorus' || mainK === 'verse' ? [[0, ['kick']], [4, ['snare']], [6, ['kick']], [8, ['kick']], [12, ['snare']], [14, ['snare']]] : [[0, ['kick']], [4, ['snare']], [10, ['kick']], [12, ['snare']]]);
    add('caj', info, percNotes(hits), { drum: true, players: ens.cajon, tech: [{ s: start, text: '아래 = 가운데(저음) · 위 = 모서리(고음)' }] });
  }
  // 탬버린: 주 구간의 2·4박(뒷박) — 끝에서 한 번
  if (ens.tamb > 0) {
    const info = ENS.tamb;
    const hits = patHits((k, last) => last ? [[0, ['tamb']]] : k === mainK ? (is44() ? [[4, ['tamb']], [12, ['tamb']]] : barPos('back').map(b => [b, ['tamb']])) : []);
    add('tamb', info, percNotes(hits), { drum: true, players: ens.tamb });
  }
  // ── 관현악 악기 ──
  const pads = (range, n, when) => { // 화음을 길게(사람 수만큼 성부) — when(k): 그 구간에서 울릴지
    const ns = []; let prev = null;
    chords.forEach(c => {
      const k = c.s === lastS ? 'end' : kindAt(c.s); if (!when(k)) return;
      const v = closeVoicing(chordTones(c, tonic), prev, range[0], range[1], Math.max(1, n), vctx(c)); prev = v.length >= 3 ? v : prev;
      ns.push({ p: v[v.length - 1], s: c.s, d: c.d, chord: v.length > 1 ? v : undefined });
    });
    return ns;
  };
  // 오보에: 벌스는 길잡이음 대선율, 주 구간은 노래를 같은 높이로(플루트가 있으면 대선율만)
  if (ens.oboe > 0) {
    const info = ENS.oboe, n = Math.min(ens.oboe, info.divisi);
    const cm = guide(info.range, c => H2(c), n).filter(x => kindAt(x.s) === 'verse' || (ens.flute > 0 && kindAt(x.s) === mainK));
    const mel = ens.flute > 0 ? [] : octFit(melIn(mainK), info.range);
    add('ob', info, easy(mono([...cm, ...mel])), { players: ens.oboe, tech: [{ s: start, text: 'dolce' }] });
  }
  // 바순: 근음을 길게(벌스) · 주 구간은 근음과 5음으로 걸어 다님
  if (ens.bassoon > 0) {
    const info = ENS.bassoon, ns = [];
    chords.forEach(c => {
      const r = fit(bassOf(c, tonic), 41, 52), k = c.s === lastS ? 'end' : kindAt(c.s);
      const pat = k === mainK && c.d >= (is44() ? 16 : BAR) ? H2(c).map(([u, d], i) => [u, d, i % 2 ? up5(c, r) : r]) : [[0, c.d, r]];
      if (k === 'intro' && ens.cello > 0) return;
      pat.forEach(([u, d, q]) => ns.push({ p: fit(q, ...info.range), s: c.s + u, d }));
    });
    add('bsn', info, mono(ns), { players: ens.bassoon });
  }
  // 호른: 화음을 길게 — 전주·주 구간·끝(벌스는 쉬어 소리를 쌓아 간다)
  if (ens.horn > 0) {
    const info = ENS.horn, n = Math.min(ens.horn, info.divisi);
    add('hn', info, pads([53, 70], n, k => k !== 'verse'), { players: ens.horn, tech: [{ s: start, text: 'cantabile' }] });
  }
  // 바이올린 2: 벌스는 피치카토 4분음표 화음음, 주 구간은 활로 길게 안쪽 화음
  if (ens.violin2 > 0) {
    const info = ENS.violin2, n = Math.min(ens.violin2, info.divisi), ns = []; let prev = null;
    chords.forEach(c => {
      const k = c.s === lastS ? 'end' : kindAt(c.s), v = closeVoicing(chordTones(c, tonic), prev, 60, 76, 3, vctx(c)); prev = v;
      if (k === 'verse') { if (!is44()) posIn(c, barPos('beats')).forEach(([u, d], i) => ns.push({ p: v[[0, 1, 2, 1][i % 4]], s: c.s + u, d: Math.min(d, 4) })); else for (let u = 0, i = 0; u < c.d; u += 4, i++) ns.push({ p: v[[0, 1, 2, 1][i % 4]], s: c.s + u, d: 4 }); }
      else { const top = n > 1 ? [v[1], v[2]] : [v[1]]; ns.push({ p: top[top.length - 1], s: c.s, d: c.d, chord: top.length > 1 ? top : undefined }); }
    });
    const tech = sections.map(x => ({ s: x.s, text: kindOf(x.name) === 'verse' ? 'pizz.' : 'arco' }));
    add('vn2', info, mono(ns).map(x => { const o = ns.find(z => z.s === x.s && z.p === x.p); return o && o.chord ? { ...x, chord: o.chord } : x; }), { players: ens.violin2, tech });
  }
  // 비올라: 안쪽 성부 — 화음의 5음·3음을 길게 잇는다
  if (ens.viola > 0) {
    const info = ENS.viola, ns = []; let prev = 62;
    chords.forEach(c => {
      const t = chordTones(c, tonic), g = nearest(tonesIn([t[2], t[1]], 55, 69), prev) ?? nearest(tonesIn(t, 55, 69), prev); if (g == null) return; prev = g;
      const k = c.s === lastS ? 'end' : kindAt(c.s);
      (k === mainK ? H2(c) : [[0, c.d]]).forEach(([u, d]) => ns.push({ p: g, s: c.s + u, d }));
    });
    add('va', info, mono(ns), { players: ens.viola });
  }
  // 콘트라베이스: 근음(악보는 한 옥타브 위로) — 벌스 피치카토 2분음표, 주 구간·끝은 활로 길게
  if (ens.contrabass > 0) {
    const info = ENS.contrabass, ns = [];
    chords.forEach(c => {
      const r = fit(bassOf(c, tonic), 28, 40), k = c.s === lastS ? 'end' : kindAt(c.s);
      (k === 'verse' ? H2(c) : [[0, c.d]]).forEach(([u, d]) => ns.push({ p: r, s: c.s + u, d }));
    });
    const tech = sections.map(x => ({ s: x.s, text: kindOf(x.name) === 'verse' ? 'pizz.' : 'arco' }));
    add('cb', info, mono(ns), { players: ens.contrabass, disp: 12, tech });
  }
  // 하프: 큰보표 — 오른손 화음 펼침(8분음표 오르내림), 왼손 근음·5음
  if (ens.harp > 0) {
    const info = ENS.harp, R = [], L = [];
    chords.forEach(c => {
      const t = chordTones(c, tonic), r = fit(t[0], 60, 71), seq = [r, fit(t[1], r, r + 11), fit(t[2], r, r + 11), r + 12];
      const k = c.s === lastS ? 'end' : kindAt(c.s), root = fit(bassOf(c, tonic), 36, 47);
      L.push({ p: root, s: c.s, d: c.d, chord: c.d >= 8 ? [root, up5(c, root)] : undefined });
      if (k === 'end') { R.push({ p: seq[3], s: c.s, d: c.d, chord: seq.slice(0, 4) }); return; }
      if (k === mainK) { (is44() ? [[0, 8], [8, 8]] : H2(c)).forEach(([u, d]) => { if (u < c.d) R.push({ p: seq[3], s: c.s + u, d: Math.min(d, c.d - u), chord: seq.slice(0, 4) }); }); return; }
      const ord = [0, 1, 2, 3, 2, 1, 2, 3];
      for (let u = 0, i = 0; u < c.d; u += 2, i++) R.push({ p: seq[ord[i % 8]], s: c.s + u, d: 2 });
    });
    add('hpR', info, R, { clef: 'treble', group: 'harp', tech: [{ s: start, text: 'arpeggio' }] });
    add('hpL', info, L, { clef: 'bass', group: 'harp', name: '', sub: '' });
  }
  // 팀파니: 으뜸음·딸림음 두 북 — 구간 첫 박에 치고, 전주 끝과 곡 끝은 굴림(roll)
  if (ens.timpani > 0) {
    const info = ENS.timpani, I = fit(tonic, 43, 54), V = fit(tonic + 7, 41, 55), ns = [], tech = [];
    const firstOf = new Set(sections.map(x => x.s));
    chords.forEach(c => {
      const isV = c.r === 7 || c.r === 11, p = isV ? V : I, k = c.s === lastS ? 'end' : kindAt(c.s);
      if (k === 'end') { ns.push({ p: I, s: c.s, d: c.d }); tech.push({ s: c.s, text: 'roll' }); return; }
      if (firstOf.has(c.s) || (k === mainK && (((c.s % LINE) + LINE) % LINE) === 0)) ns.push({ p, s: c.s, d: Math.min(4, c.d) });
    });
    const introEnd = sections.find(x => kindOf(x.name) !== 'intro');
    if (introEnd && introEnd.s > start) { ns.push({ p: V, s: introEnd.s - 4, d: 4 }); tech.push({ s: introEnd.s - 4, text: 'roll' }); }
    add('timp', info, mono(ns), { tech: [{ s: start, text: `${['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][pc(I)]}·${['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][pc(V)]}` }, ...tech] });
  }
  if (E8) parts.forEach(p => { // 8판: 셈여림을 음표(dy)에도 적어 재생 세기가 곡 흐름을 따른다
    const ns = [...p.notes].sort((x, y) => x.s - y.s);
    (p.dyn || []).forEach(d => { const n = ns.find(x => x.s >= d.s && x.p != null); if (n && !n.dy) n.dy = d.m; });
  });
  const ORD = Object.fromEntries((genre === 'orch' ? ORCH_ORDER : ENS_ORDER).map((k, i) => [k, i]));
  const keyOf = id => ({ rec: 'recorder', cl: 'clarinet', sax: 'sax', tpt: 'trumpet', tbn: 'trombone', vn: 'violin', str: 'strings', vc: 'cello', gtr1: 'guitar', gtr2: 'guitar', uke: 'uke', kbdR: 'keys', kbdL: 'keys', bass: 'bass', xyl: 'mallet', drums: 'drums', caj: 'cajon', tamb: 'tamb', flute: 'flute', ob: 'oboe', bsn: 'bassoon', hn: 'horn', vn2: 'violin2', va: 'viola', cb: 'contrabass', hpR: 'harp', hpL: 'harp', timp: 'timpani' }[id]);
  return parts.map((p, i) => ({ p, i })).sort((a, b) => (ORD[keyOf(a.p.id)] ?? 99) - (ORD[keyOf(b.p.id)] ?? 99) || a.i - b.i).map(x => x.p);
}
