// LIVE SCORE · 음악 엔진 — 음 이름, 박 맞춤, 마디 나누기, 가사 흐름, 화성, 자동 편곡, 비교
export const SOL = ['도', '도♯', '레', '레♯', '미', '파', '파♯', '솔', '솔♯', '라', '라♯', '시'];
export const SOL_FLAT = ['도', '레♭', '레', '미♭', '미', '파', '솔♭', '솔', '라♭', '라', '시♭', '시'];
export const LETTER = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export const KEYS = {
  C: { name: '다장조', tonic: 0, fifths: 0, flat: false },
  G: { name: '사장조', tonic: 7, fifths: 1, flat: false },
  D: { name: '라장조', tonic: 2, fifths: 2, flat: false },
  A: { name: '가장조', tonic: 9, fifths: 3, flat: false },
  E: { name: '마장조', tonic: 4, fifths: 4, flat: false },
  B: { name: '나장조', tonic: 11, fifths: 5, flat: false },
  'F#': { name: '올림바장조', tonic: 6, fifths: 6, flat: false, fix: { 5: ['E', 1] } }, // 이끎음은 미♯
  F: { name: '바장조', tonic: 5, fifths: -1, flat: true },
  Bb: { name: '내림나장조', tonic: 10, fifths: -2, flat: true },
  Eb: { name: '내림마장조', tonic: 3, fifths: -3, flat: true },
  Ab: { name: '내림가장조', tonic: 8, fifths: -4, flat: true },
  Db: { name: '내림라장조', tonic: 1, fifths: -5, flat: true },
  Gb: { name: '내림사장조', tonic: 6, fifths: -6, flat: true, fix: { 11: ['C', -1] } }, // 버금딸림음은 도♭
};
// 나란한 단조(같은 조표, 으뜸음은 장조의 6음) — 이름 · abc 조 이름
export const MINOR = { C: ['가단조', 'Am'], G: ['마단조', 'Em'], D: ['나단조', 'Bm'], A: ['올림바단조', 'F#m'], E: ['올림다단조', 'C#m'], B: ['올림사단조', 'G#m'], 'F#': ['올림라단조', 'D#m'], Gb: ['내림마단조', 'Ebm'], Db: ['내림나단조', 'Bbm'], Ab: ['바단조', 'Fm'], Eb: ['다단조', 'Cm'], Bb: ['사단조', 'Gm'], F: ['라단조', 'Dm'] };
export const keyName = (k, minor = false) => (minor ? (MINOR[k] || MINOR.C)[0] : (KEYS[k] || KEYS.C).name);
export const keyAbc = (k, minor = false) => (minor ? (MINOR[k] || MINOR.C)[1] : k);
export const keyTonic = (k, minor = false) => pc((KEYS[k] || KEYS.C).tonic + (minor ? 9 : 0));
// 5도권 순서(올림표 → 내림표) — 12개 장조 모두
export const KEY_ORDER = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
const KEY_OF_PC = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
// 으뜸음 피치클래스 → 조(조표가 적은 쪽, 올림바·내림사는 앞 조의 쪽을 따른다)
export function keyByPc(t, flatPref = false) { const x = ((t % 12) + 12) % 12; return x === 6 ? (flatPref ? 'Gb' : 'F#') : KEY_OF_PC[x]; }
// 조를 반음 sh개만큼 옮긴 조
export function shiftKey(key, sh) { const k = KEYS[key] || KEYS.C; return keyByPc(k.tonic + sh, sh < 0 ? true : k.flat); }
export const MAJOR = [0, 2, 4, 5, 7, 9, 11];

export const pc = p => ((p % 12) + 12) % 12;
export function solName(p, key = 'C') {
  const k = KEYS[key] || KEYS.C;
  return (k.flat ? SOL_FLAT : SOL)[pc(p)];
}
export function sciName(p, key = 'C') {
  const k = KEYS[key] || KEYS.C;
  const flatL = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  return (k.flat ? flatL : LETTER)[pc(p)] + (Math.floor(p / 12) - 1);
}

// ── 박자 ── 모든 길이는 16분음표 칸. beats: 센 박(메트로놈·박 세기) 길이 · groups: 빔·강세 묶음 길이 · line: 가사 한 줄 마디 수
// 홑박자(2/4 3/4 4/4) · 겹박자(6/8 9/8 12/8: 박 = 점4분) · 혼합박자(5/4 5/8 7/8: 2와 3이 섞인 묶음)
export const METERS = {
  '2/4': { n: 2, d: 4, beats: [4, 4], groups: [8], kind: 'simple', line: 4 },
  '3/4': { n: 3, d: 4, beats: [4, 4, 4], groups: [12], kind: 'simple', line: 4 },
  '4/4': { n: 4, d: 4, beats: [4, 4, 4, 4], groups: [8, 8], kind: 'simple', line: 2 },
  '6/8': { n: 6, d: 8, beats: [6, 6], groups: [6, 6], kind: 'compound', line: 2 },
  '9/8': { n: 9, d: 8, beats: [6, 6, 6], groups: [6, 6, 6], kind: 'compound', line: 2 },
  '12/8': { n: 12, d: 8, beats: [6, 6, 6, 6], groups: [12, 12], kind: 'compound', line: 2 },
  '5/4': { n: 5, d: 4, beats: [4, 4, 4, 4, 4], groups: [12, 8], kind: 'mixed', line: 2, label: '5/4 (3+2)' },
  '5/4b': { n: 5, d: 4, beats: [4, 4, 4, 4, 4], groups: [8, 12], kind: 'mixed', line: 2, label: '5/4 (2+3)' },
  '5/8': { n: 5, d: 8, beats: [6, 4], groups: [6, 4], kind: 'mixed', line: 4, label: '5/8 (3+2)' },
  '5/8b': { n: 5, d: 8, beats: [4, 6], groups: [4, 6], kind: 'mixed', line: 4, label: '5/8 (2+3)' },
  '7/8': { n: 7, d: 8, beats: [4, 4, 6], groups: [4, 4, 6], kind: 'mixed', line: 2, label: '7/8 (2+2+3)' },
  '7/8b': { n: 7, d: 8, beats: [6, 4, 4], groups: [6, 4, 4], kind: 'mixed', line: 2, label: '7/8 (3+2+2)' },
  '7/8c': { n: 7, d: 8, beats: [4, 6, 4], groups: [4, 6, 4], kind: 'mixed', line: 2, label: '7/8 (2+3+2)' },
};
export const METER_KINDS = { simple: '홑박자', compound: '겹박자', mixed: '혼합박자' };
export const meterLabel = k => (METERS[k] && METERS[k].label) || k;
// 박자표(분자 글 · 분모) → 박자 이름: '3' 4 → '3/4' · '2+2+3' 8 → '7/8' · 없는 박자는 null
export function meterKeyOf(num, den) {
  const d = +den, parts = String(num).split('+').map(Number).filter(x => x > 0);
  if (!parts.length || ![4, 8].includes(d)) return null;
  const n = parts.reduce((a, v) => a + v, 0), u = 16 / d;
  if (parts.length > 1) { const g = parts.map(x => x * u).join(','); const k = Object.keys(METERS).find(m => METERS[m].d === d && METERS[m].n === n && METERS[m].groups.join(',') === g); if (k) return k; }
  const k = `${n}/${d}`; return METERS[k] ? k : null;
}
// 못갖춘마디(여린내기): 첫 음이 1마디 첫 박보다 pickup(16분음표 칸)만큼 앞에서 시작.
// 음표 위치는 1마디 첫 박 = 0 그대로(못갖춘마디 음은 음수), 가사 한 줄은 pickup만큼 앞당겨 시작하고, 마지막 마디는 pickup만큼 짧다.
export const METER = { pickup: 0, key: '4/4', n: 4, d: 4, beats: [4, 4, 4, 4], groups: [8, 8], kind: 'simple', lineBars: 2 };
export let BAR = 16; // 한 마디 칸 수(박자에 따라) — 다른 모듈은 이 값을 그대로 따라간다(ES 모듈 살아 있는 묶음)
export let LINE = 32; // 가사 한 줄 칸 수 = lineBars 마디
export const PICKUPS = { 0: '갖춘마디', 1: '16분 하나(♬)', 2: '반 박(♪)', 3: '점8분(♪.)', 4: '1박(♩)', 6: '1박 반', 8: '2박', 10: '2박 반', 12: '3박', 14: '3박 반' };
export const is44 = () => METER.key === '4/4';
// 박자표 글: 혼합박자는 묶음을 보이게(3+2/4 · 2+2+3/8)
export function meterSig() { const u = 16 / METER.d; return { num: METER.kind === 'mixed' ? METER.groups.map(g => g / u).join('+') : String(METER.n), den: METER.d }; }
// 빠르기 표시 음표: 홑박자 ♩ · 겹박자 ♩. · 8분 혼합박자 ♪ (안에서 쓰는 빠르기는 늘 4분음표 기준)
export function tempoMark(tempo, key) { const t = Math.round(tempo), M = key && METERS[key] ? METERS[key] : METER; return M.kind === 'compound' ? { unit: '♩.', bpm: Math.round(tempo / 1.5), abc: `3/8=${Math.round(tempo / 1.5)}`, xml: ['quarter', true, Math.round(tempo / 1.5)] } : M.d === 8 ? { unit: '♪', bpm: t * 2, abc: `1/8=${t * 2}`, xml: ['eighth', false, t * 2] } : { unit: '♩', bpm: t, abc: `1/4=${t}`, xml: ['quarter', false, t] }; }
export const tempoText = (tempo, key) => { const m = tempoMark(tempo, key); return `${m.unit}=${m.bpm}`; };
// 박자 바꾸기 — 곡을 열거나 박자를 고를 때 부른다
export function setMeter(key = '4/4', lineBars) {
  const m = METERS[key] || METERS['4/4'], k = METERS[key] ? key : '4/4';
  Object.assign(METER, { key: k, n: m.n, d: m.d, beats: m.beats.slice(), groups: m.groups.slice(), kind: m.kind, lineBars: lineBars || m.line });
  BAR = m.beats.reduce((a, v) => a + v, 0); LINE = BAR * METER.lineBars;
  if (!TEMP) { BARMAP.base = k; BARMAP.starts = [0]; } // 변박자 바탕 박자
  // 못갖춘마디 고르기: 마디보다 짧은 8분음표 칸 묶음
  Object.keys(PICKUPS).forEach(x => delete PICKUPS[x]);
  pickupUnits(BAR).forEach(u => { PICKUPS[u] = pickupName(u); });
  return METER;
}
// ── 변박자(v22): 마디마다 박자 — [{ bar, meter, one? }] 그 마디부터 그 박자(one이면 그 마디만, 다음 마디는 앞 박자로) ──
// 마디 자리는 barStart(b) · barOf(s) · barLen(b)로 센다(바뀜이 없으면 예전처럼 b × BAR)
let TEMP = 0;
export const BARMAP = { list: [], base: '4/4', starts: [0] };
const mlen = k => (METERS[k] || METERS['4/4']).beats.reduce((a, v) => a + v, 0);
export function setBarMap(list) {
  BARMAP.list = (list || []).filter(x => x && METERS[x.meter] && x.bar >= 0).map(x => ({ bar: Math.round(x.bar), meter: x.meter, ...(x.one ? { one: 1 } : {}) })).sort((a, b) => a.bar - b.bar).filter((x, i, a) => !i || a[i - 1].bar !== x.bar);
  BARMAP.starts = [0]; return BARMAP.list;
}
export const hasBarMap = () => BARMAP.list.length > 0;
export function meterAtBar(b) {
  if (!BARMAP.list.length || b < 0) return BARMAP.base;
  let k = BARMAP.base;
  for (const x of BARMAP.list) { if (x.bar > b) break; if (x.one) { if (x.bar === b) k = x.meter; } else k = x.meter; }
  return k;
}
export const barLen = b => (BARMAP.list.length ? mlen(meterAtBar(b)) : BAR);
export function barStart(b) {
  if (!BARMAP.list.length) return b * BAR;
  if (b <= 0) return b * mlen(BARMAP.base);
  const st = BARMAP.starts; while (st.length <= b) st.push(st[st.length - 1] + mlen(meterAtBar(st.length - 1)));
  return st[b];
}
export function barOf(s) {
  if (!BARMAP.list.length) return Math.floor(s / BAR);
  if (s < 0) return Math.floor(s / mlen(BARMAP.base));
  const st = BARMAP.starts; while (st[st.length - 1] <= s) barStart(st.length);
  let lo = 0, hi = st.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (st[mid] <= s) lo = mid; else hi = mid - 1; }
  return lo;
}
// 잠깐 다른 박자로 셈(그 마디의 박·묶음 자리 계산) — 끝나면 원래대로
export function useMeter(k, fn) {
  if (!k || k === METER.key) return fn();
  const m = METERS[k]; if (!m) return fn();
  const keep = { key: METER.key, n: METER.n, d: METER.d, beats: METER.beats, groups: METER.groups, kind: METER.kind }, kb = BAR;
  TEMP++; Object.assign(METER, { key: k, n: m.n, d: m.d, beats: m.beats, groups: m.groups, kind: m.kind }); BAR = mlen(k);
  try { return fn(); } finally { Object.assign(METER, keep); BAR = kb; TEMP--; }
}
// 박자표 글(그 박자) · 박자가 바뀌는 마디인지
export function meterSigOf(k) { const m = METERS[k] || METERS['4/4'], u = 16 / m.d; return { num: m.kind === 'mixed' ? m.groups.map(g => g / u).join('+') : String(m.n), den: m.d }; }
export const meterChg = b => b > 0 && BARMAP.list.length > 0 && meterAtBar(b) !== meterAtBar(b - 1);
// 못갖춘마디 이름: 홑박자는 박(♩), 8분 박자는 ♪ 개수
// 못갖춘마디(여린내기) 고르기(v31): 8분 칸은 모두, 16분 칸은 한 박 안(16분 하나·점8분) — 마디가 짧으면(12칸 이하) 16분 칸 모두
export function pickupUnits(bar = BAR) { const o = [0]; for (let u = 1; u < bar; u++) if (u % 2 === 0 || u < 4 || bar <= 12) o.push(u); return o; }
export function pickupName(u) {
  if (!u) return '갖춘마디';
  if (METER.d === 8) return u % 2 ? (u === 1 ? '16분 하나' : `♪ ${(u - 1) / 2}개 + 16분`) : `♪ ${u / 2}개`;
  const b = Math.floor(u / 4), r = u % 4, R = { 1: '16분', 2: '반', 3: '점8분' };
  if (!b) return { 1: '16분 하나(♬)', 2: '반 박(♪)', 3: '점8분(♪.)' }[r];
  return r ? `${b}박 ${R[r]}` : b === 1 ? '1박(♩)' : `${b}박`;
}
// 그 못갖춘마디면 노래가 마디 몇째 박(8분)에서 시작하는지 — '4째 박에서' · '3째 박 뒷박에서'
export function pickupWhere(u, bar = BAR, d = METER.d) {
  if (!u) return '1박부터';
  const p = bar - u;
  if (d === 8) return p % 2 ? `${Math.floor(p / 2) + 1}째 8분 16분 뒤에서` : `${p / 2 + 1}째 8분에서`;
  const bt = Math.floor(p / 4) + 1, r = p % 4;
  return r === 0 ? `${bt}째 박에서` : r === 2 ? `${bt}째 박 뒷박에서` : r === 1 ? `${bt}째 박 둘째 16분에서` : `${bt}째 박 넷째 16분에서`;
}
// 마디 안 박 시작 칸 · 묶음 시작 칸
export const beatStarts = () => { const o = []; let a = 0; METER.beats.forEach(b => { o.push(a); a += b; }); return o; };
export const groupStarts = () => { const o = []; let a = 0; METER.groups.forEach(g => { o.push(a); a += g; }); return o; };
// 마디 안 자리 u의 세기: 마디 첫 박 1 · 묶음 첫 박 .8 · 박 .55 · 8분 .3 · 16분 .12
export function metWeight(u) {
  if (BARMAP.list.length && u >= 0) { const b = barOf(u), a = barStart(b); return useMeter(meterAtBar(b), () => metWeight0(u - a)); }
  return metWeight0(u);
}
function metWeight0(u) {
  const m = ((u % BAR) + BAR) % BAR;
  if (m === 0) return 1;
  if (groupStarts().includes(m)) return .8;
  if (beatStarts().includes(m)) return .55;
  return m % 2 === 0 ? .3 : .12;
}
// 길이 len(칸)인 구간을 묶음마다 나눈 [[시작, 길이]…] — 4/4의 '반 마디씩'을 박자에 맞게
export function groupSplit(len) {
  if (len < BAR) return [[0, len]];
  const out = []; let a = 0;
  for (let b = 0; a < len; b++) { for (const g of METER.groups) { if (a >= len) break; out.push([a, Math.min(g, len - a)]); a += g; } }
  return out;
}
// 길이 len 구간의 박마다 [[시작, 박 길이]…]
export function beatSplit(len) { const out = []; let a = 0; while (a < len) { for (const b of METER.beats) { if (a >= len) break; out.push([a, Math.min(b, len - a)]); a += b; } } return out; }
export const uid = () => Math.random().toString(36).slice(2, 9);

// ── 가사: 글자 = 음절 ──
// ── 한글 다듬기(v46) ──
//  자모가 갈라진 글자를 한 음절로: 맥에서 복사한 가사(NFD, 'ᄒ+ᅡ+ᆫ')와 입력이 끊겨 들어간 낱자('ㅎㅏㄴ')를 '한'으로
//  초성+중성(+종성) 차례가 맞을 때만 합친다 — 'ㅋㅋ'·'ㅠㅠ'처럼 일부러 쓴 낱자와 '하ㄴ'처럼 완성 글자 뒤의 낱자는 그대로
const H_CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', H_JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', H_JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const H_VV = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
const H_CC = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
export function fixHangul(text) {
  const t = String(text ?? '').normalize('NFC');
  if (!/[\u3131-\u3163]/.test(t)) return t;
  const a = [...t], out = [], isV = ch => !!ch && H_JUNG.includes(ch);
  for (let i = 0; i < a.length;) {
    const ci = H_CHO.indexOf(a[i]);
    if (ci < 0 || !isV(a[i + 1])) { out.push(a[i]); i++; continue; }
    let v = a[i + 1], j = i + 2, f = '';
    if (H_VV[v + a[j]]) { v = H_VV[v + a[j]]; j++; }
    if (a[j] && H_JONG.indexOf(a[j]) > 0 && !isV(a[j + 1])) { // 다음 글자가 모음이면 그 자음은 다음 음절의 초성
      f = a[j]; j++;
      if (a[j] && H_CC[f + a[j]] && !isV(a[j + 1])) { f = H_CC[f + a[j]]; j++; }
    }
    out.push(String.fromCharCode(0xAC00 + (ci * 21 + H_JUNG.indexOf(v)) * 28 + (f ? H_JONG.indexOf(f) : 0)));
    i = j;
  }
  return out.join('');
}
export function syllables(text) {
  return [...fixHangul(text || '')].filter(ch => /[\p{L}\p{N}]/u.test(ch));
}

// ── 박 맞춤 ──
// events: [{p, v, t, d}] (초, 1마디 첫 박 기준)  grid: 16분음표 단위(4,2,1)
export function quantize(events, tempo, grid, totalUnits) {
  const beat = 60 / tempo;
  const toU = sec => (sec / beat) * 4;
  // 늘 조금 이르게·늦게 치는 버릇(소리가 늦게 나는 노트북 스피커 포함)은 박 자리를 고르기 전에 한꺼번에 덜어 낸다(v42)
  //  격자 위 자리를 원(0~2π)으로 보고 평균 — 음이 6개 넘고 버릇이 뚜렷할 때(모임 정도 .55 넘게)만
  let cx = 0, cy = 0;
  events.forEach(e => { const a = (toU(e.t) / grid) * 2 * Math.PI; cx += Math.cos(a); cy += Math.sin(a); });
  const R = events.length ? Math.hypot(cx, cy) / events.length : 0;
  const sh = events.length >= 6 && R > .55 ? Math.max(-.45 * grid, Math.min(.45 * grid, (Math.atan2(cy, cx) / (2 * Math.PI)) * grid)) : 0;
  const notes = events.map(e => ({ p: e.p, v: e.v, s: Math.round((toU(e.t) - sh) / grid) * grid, rd: toU(e.d), raw: e }))
    .filter(n => n.s >= -METER.pickup && n.s < totalUnits);
  // 같은 자리에 겹친 음은 가장 길게·세게 누른 음 하나만
  notes.sort((a, b) => a.s - b.s || b.rd - a.rd || b.v - a.v);
  const out = [];
  for (const n of notes) {
    if (out.length && out[out.length - 1].s === n.s) continue;
    out.push(n);
  }
  // 이 연주의 버릇(v42): 누른 길이 ÷ 다음 음까지 — 늘 일찍 떼는 사람(70%)도, 끊어 치는 사람도 그 버릇만큼 되돌려 제 길이로 적는다.
  //  이어지는 음(2박 안)들의 비율 가운데 60% 자리 값 · 재기 어려우면(이어진 음 3개 미만) 85%로 본다
  const rs = [];
  for (let i = 0; i + 1 < out.length; i++) {
    const Q = out[i + 1].s - out[i].s;
    if (Q >= grid && Q <= 8) { const r = out[i].rd / Q; if (r > .25 && r <= 1.25) rs.push(r); }
  }
  rs.sort((a, b) => a - b);
  const art = rs.length >= 3 ? Math.max(.4, Math.min(1, rs[Math.floor(rs.length * .6)])) : .85;
  for (let i = 0; i < out.length; i++) {
    const n = out[i], nx = out[i + 1];
    let d = Math.max(grid, Math.round(n.rd / art / grid) * grid);
    if (nx) {
      // 다음 음을 넘으면 다음 음까지 · 떼고 바로(¾격자 안) 다음 음을 쳤으면 이어 적는다(레가토) · 버릇보다 짧게 끊은 음과 쉰 자리는 그대로
      const Q = nx.s - n.s, gap = toU(nx.raw.t) - toU(n.raw.t + n.raw.d);
      if (d >= Q || gap < .75 * grid) d = Q;
    }
    if (n.s + d > totalUnits) d = totalUnits - n.s;
    n.d = d;
  }
  const res = out.filter(n => n.d > 0).map(n => ({ id: uid(), p: n.p, s: n.s, d: n.d, lx: 'n' }));
  res.habit = { ms: Math.round(sh / 4 * beat * 1000), art: rs.length >= 3 ? Math.round(art * 100) : null }; // 덜어 낸 버릇(4단계 안내용)
  return res;
}

// 박에 맞추며 각 음이 얼마나 옮겨졌는지(시각화용)
export function quantizeShift(events, tempo, grid) {
  const beat = 60 / tempo;
  return events.map(e => {
    const u = (e.t / beat) * 4;
    return { p: e.p, from: u, to: Math.round(u / grid) * grid, len: (e.d / beat) * 4 };
  });
}

// ── 마디·붙임줄 나누기 (4/4 기보 규칙) ──
// · 마디 가운데(3박 앞)를 가리지 않는다 — 마디 처음에서 시작하는 음, 2박의 2분음표(당김) 말고는 3박에서 끊어 붙임줄
// · 4분음표보다 짧은 음은 박을 넘지 않는다 · 반 마디 안의 ♪♩♪ 당김은 그대로 쓴다
// · 쉼표는 박을 보여 준다(점쉼표·당김 쉼표 없음)
const MID = BAR / 2;
function fits(p, v, rest) {
  if (p + v > BAR) return false;
  const crossMid = p < MID && p + v > MID;
  if (rest) {
    if (v === 16) return p === 0;
    if (v === 8) return p % 8 === 0;
    if (v === 4) return p % 4 === 0;
    if (v === 2) return p % 2 === 0;
    return v === 1;
  }
  if (crossMid && p !== 0 && !(p === 4 && v === 8)) return false;
  switch (v) {
    case 16: return p === 0;
    case 12: return p === 0;
    case 8: return p === 0 || p === 8 || p === 4;
    case 6: return p % 4 === 0;
    case 4: return p % 4 === 0 || p % 4 === 2;
    case 3: return p % 4 <= 1;
    case 2: return p % 4 <= 2;
    default: return true;
  }
}
// 다른 박자: 박을 가리지 않게 — 박보다 짧은 음은 한 박 안에서(4분 박의 ♪♩♪ 당김은 묶음 안에서 허용),
// 여러 박에 걸친 음은 박 처음에서 박 끝까지 · 묶음 경계는 마디 첫 음만 넘는다 · 점음표는 박 처음에서
const VALSX = [24, 16, 12, 8, 6, 4, 3, 2, 1];
function fitsX(p, v, rest) {
  if (p + v > BAR) return false;
  if (!VALSX.includes(v)) return false;
  const bs = beatStarts(), gs = groupStarts();
  const bi = bs.filter(x => x <= p).length - 1, b0 = bs[bi], bl = METER.beats[bi], off = p - b0;
  const gEnd = x => { const i = gs.filter(y => y <= x).length - 1; return gs[i] + METER.groups[i]; };
  const crossG = gs.some(g => g > p && g < p + v);
  if (rest) {
    if (p === 0 && v === BAR) return true;
    if (p + v <= b0 + bl) return off % v === 0 || (bl === 6 && v === 2 && off % 2 === 0); // 한 박 안
    return off === 0 && bs.includes((p + v) % BAR === 0 ? 0 : p + v) && !crossG && (p + v === BAR || bs.includes(p + v)); // 박 처음부터 박 끝까지
  }
  if (crossG && p !== 0) return false;
  if (p + v <= b0 + bl) { // 한 박 안
    if (v === 3) return off <= 1 || (bl === 6 && off === 3);
    if (v === 4 && bl === 6) return off === 0 || off === 2;
    if (v === 6) return off === 0;
    return true;
  }
  // 박을 넘는 음
  if (bl === 4 && v === 4 && off === 2 && p + v <= gEnd(p)) return true; // ♪♩♪ 당김
  if (bl === 4 && v === 6 && off === 0 && p + v <= gEnd(p)) return true; // ♩.♪
  if (off !== 0) return false;
  const e = p + v; return e === BAR || bs.includes(e) || (bl === 4 && v === 6);
}
const VALS = [16, 12, 8, 6, 4, 3, 2, 1];
export function splitDur(pos, dur, rest = false) {
  const out = [];
  let p = pos, left = dur;
  if (BARMAP.list.length) { // 변박자: 마디마다 그 박자로 나눈다
    while (left > 0) {
      const b = barOf(p), inBar = p - barStart(b), room = Math.min(left, barLen(b) - inBar);
      const v = useMeter(meterAtBar(b), () => (is44() ? VALS.find(x => x <= room && fits(inBar, x, rest)) : VALSX.find(x => x <= room && fitsX(inBar, x, rest))) || 1);
      out.push({ s: p, d: v }); p += v; left -= v;
    }
    return out;
  }
  const four = is44();
  while (left > 0) {
    const inBar = ((p % BAR) + BAR) % BAR;
    const room = Math.min(left, BAR - inBar);
    let v = four ? VALS.find(x => x <= room && fits(inBar, x, rest)) || 1 : VALSX.find(x => x <= room && fitsX(inBar, x, rest)) || 1;
    out.push({ s: p, d: v });
    p += v; left -= v;
  }
  return out;
}

// 하나의 성부(단선율)를 마디별 조각 배열로: [{s,d,p|null,tieNext,tiePrev,ref}]
export function toPieces(notes, totalUnits, start = 0) {
  const seq = [...notes].filter(n => n.s + n.d > start).sort((a, b) => a.s - b.s);
  const pieces = [];
  let t = start;
  const pushRest = (from, to) => {
    // 쉼표는 마디마다 따로 나눈다
    let a = from;
    while (a < to) { const e = Math.min(to, barStart(barOf(a) + 1)); for (const r of splitDur(a, e - a, true)) pieces.push({ s: r.s, d: r.d, p: null }); a = e; }
  };
  for (const n of seq) {
    if (n.s >= totalUnits) break;
    if (n.s > t) pushRest(t, n.s);
    const s = Math.max(n.s, t);
    const end = Math.min(n.s + n.d, totalUnits);
    if (end <= s) continue;
    const parts = splitDur(s, end - s);
    parts.forEach((q, i) => pieces.push({ s: q.s, d: q.d, p: n.p, chord: n.chord, tiePrev: i > 0, tieNext: i < parts.length - 1, ref: n }));
    t = end;
  }
  if (t < totalUnits) pushRest(t, totalUnits);
  return pieces;
}

// 코드가 바뀌는 자리에서 음표·쉼표를 나눈다(음표는 붙임줄) — 온쉼표·점2분음표 가운데서 바뀌는 코드 기호도 그 박에 적으려고
export function cutPieces(pieces, cuts) {
  const cs = [...new Set(cuts)].sort((a, b) => a - b);
  if (!cs.length) return pieces;
  const out = [];
  for (const q of pieces) {
    const inside = cs.filter(c => c > q.s && c < q.s + q.d);
    if (!inside.length) { out.push(q); continue; }
    const pts = [q.s, ...inside, q.s + q.d], subs = [];
    for (let i = 0; i < pts.length - 1; i++) splitDur(pts[i], pts[i + 1] - pts[i], q.p == null).forEach(r => subs.push(r));
    subs.forEach((r, i) => out.push(q.p == null ? { ...q, s: r.s, d: r.d } : { ...q, s: r.s, d: r.d, tiePrev: i === 0 ? q.tiePrev : true, tieNext: i === subs.length - 1 ? q.tieNext : true }));
  }
  return out;
}

// ── 가사 흐름(줄 = lineBars마디 — 4/4는 2마디) ──
// 반환: Map(note.id → {text, kind:'syl'|'ext'|'none'}), 줄별 점검
export function lineStart(li, lb = METER.lineBars) { return (BARMAP.list.length ? barStart(li * lb) : li * BAR * lb) - METER.pickup; }
export function lineOf(s, lb = METER.lineBars) { return BARMAP.list.length ? Math.floor(barOf(s + METER.pickup) / lb) : Math.floor((s + METER.pickup) / (BAR * lb)); }
// ── 줄 경계(v55): 줄마다 여린내기가 다를 수 있다 ──
//  · 못갖춘마디(METER.pickup)는 곡의 첫 마디(0마디)뿐 — 1줄은 거기서 시작하고, 곡 끝은 그만큼 짧다.
//  · 2줄부터는 줄마다 따로: 첫 박(센박)에서 시작하거나, 앞 마디 안 어디서든 여린내기로 시작한다(곡마다·줄마다 다름).
//  · 선율이 있으면 줄 i의 시작(경계)을 '앞 마디 안의 음표 자리 + 첫 박' 후보 중에서 고른다 —
//    줄마다 '글자 수 = 음표 자리 수'가 가장 잘 맞는 조합(동적 계획법). 노랫말이 빈 줄은 따지지 않는다.
//    점수가 같으면 학생 표시(line.up: 첫 박 앞 글자 수)에 가까운 쪽, 표시가 없으면 여린내기가 짧은 쪽.
//  · 선율이 없으면 경계는 첫 박(화면의 여린내기 표시는 학생 표시 line.up으로).
export function lineDown(li, lb = METER.lineBars) { return BARMAP.list.length ? barStart(li * lb) : li * BAR * lb; }
const LBC = { key: null, val: null };
export function lineBounds(melody, lines, lb = METER.lineBars) {
  const n = lines.length, P = METER.pickup;
  const notes = melody.filter(x => x.p != null).sort((a, b) => a.s - b.s);
  const key = [lb, P, BAR, BARMAP.list.length ? JSON.stringify(BARMAP.list) : '', lines.map(l => `${l.text}\u0001${l.up ?? ''}`).join('\u0002'), notes.map(x => `${x.s},${x.lx || ''}`).join(';')].join('|');
  if (LBC.key === key) return LBC.val;
  const B = new Array(n + 1);
  B[0] = lineDown(0, lb) - P; B[n] = lineDown(n, lb) - P;
  // 음표 자리 셈: 'x'(글자 없음) 0 · 'e'(앞 글자 늘임) 0(단, 줄의 첫 음이면 1) · 'd'(두 글자) 2 · 그 밖 1
  const W = notes.map(x => (x.lx === 'x' || x.lx === 'e' ? 0 : x.lx === 'd' ? 2 : 1));
  const pre = [0]; W.forEach((w, i) => pre.push(pre[i] + w));
  const idx = s => { let lo = 0, hi = notes.length; while (lo < hi) { const m = (lo + hi) >> 1; if (notes[m].s < s) lo = m + 1; else hi = m; } return lo; };
  const slots = (a, b) => { const i = idx(a), j = idx(b); if (j <= i) return 0; return pre[j] - pre[i] + (notes[i].lx === 'e' ? 1 : 0); };
  const need = lines.map(l => syllables(l.text).length);
  // 후보: 줄 i(≥1)의 첫 박 D와, 앞 마디(D − 그 마디 길이 ~ D) 안에서 글자를 받을 수 있는 음표의 시작
  const cands = [[B[0]]];
  for (let i = 1; i < n; i++) {
    const D = lineDown(i, lb), lo = D - barLen(i * lb - 1), c = [D];
    for (let k = idx(lo); k < notes.length && notes[k].s < D; k++) if (notes[k].lx !== 'e' && notes[k].lx !== 'x' && !c.includes(notes[k].s)) c.push(notes[k].s);
    cands.push(c);
  }
  cands.push([B[n]]);
  const prior = (i, c) => { if (i <= 0 || i >= n) return 0; const up = slots(c, lineDown(i, lb)), m = lines[i].up; return m != null && m !== '' ? .3 * Math.abs(up - +m) : .01 * up; };
  const cost = (i, a, b) => (need[i] ? Math.abs(slots(a, b) - need[i]) : 0);
  const V = [cands[0].map(() => 0)], BK = [cands[0].map(() => -1)];
  for (let i = 1; i <= n; i++) {
    const v = [], bk = [];
    cands[i].forEach(c => {
      let bv = Infinity, bi = 0;
      cands[i - 1].forEach((a, k) => { if (a > c) return; const x = V[i - 1][k] + cost(i - 1, a, c) + prior(i, c); if (x < bv - 1e-9) { bv = x; bi = k; } });
      v.push(bv); bk.push(bi);
    });
    V.push(v); BK.push(bk);
  }
  for (let i = n, k = 0; i >= 0; i--) { B[i] = cands[i][k]; k = BK[i][k]; }
  LBC.key = key; LBC.val = B;
  return B;
}
// 음 자리 s가 몇째 줄인지(줄 경계 기준) — 어느 줄에도 없으면 −1
export function lineAt(B, s) { for (let i = 0; i < B.length - 1; i++) if (s >= B[i] && s < B[i + 1]) return i; return -1; }
export function lyricFlow(melody, lines, linesBars = METER.lineBars) {
  const map = new Map();
  const report = [];
  const span = BAR * linesBars, P = METER.pickup;
  const sorted = [...melody].filter(n => n.p != null).sort((a, b) => a.s - b.s);
  const LBND = lineBounds(melody, lines, linesBars);
  lines.forEach((line, li) => {
    const syl = syllables(line.text);
    const inLine = sorted.filter(n => n.s >= LBND[li] && n.s < LBND[li + 1]);
    const down = lineDown(li, linesBars); let up = 0; // 첫 박 앞(여린내기)에서 부르는 글자 수
    { let k = 0; inLine.forEach((n, i) => { if (n.s >= down) return; if (n.lx === 'x' || (n.lx === 'e' && i > 0)) return; k += n.lx === 'd' ? 2 : 1; }); up = Math.min(k, syl.length); }
    const brk = []; { let j = -1; for (const ch of line.text || '') { if (/[\p{L}\p{N}]/u.test(ch)) { j++; brk[j] = false; } else if (j >= 0 && /\s/.test(ch)) brk[j] = true; } } // 낱말 끝(띄어쓰기 앞) 글자
    let k = 0, slots = 0;
    inLine.forEach((n, i) => {
      if (n.lx === 'e' && i > 0) { map.set(n.id, { text: '', kind: 'ext', line: li }); return; }
      if (n.lx === 'x') { map.set(n.id, { text: '', kind: 'skip', line: li }); return; } // 글자 없이 건너뛰는 음(타이프 인 스코어)
      const take = n.lx === 'd' ? 2 : 1;
      slots += take;
      const txt = syl.slice(k, k + take).join('');
      k += take;
      const i0 = k - take, i1 = Math.min(syl.length, k) - 1;
      map.set(n.id, { text: txt, kind: txt ? 'syl' : 'none', line: li, idx: i0, wStart: i0 === 0 || !!brk[i0 - 1], wEnd: i1 >= syl.length - 1 || !!brk[i1] });
    });
    // 노랫말도 음표도 없는 줄 = 반주만 나오는 마디(전주·간주·후주) → 맞은 줄로 본다
    const rest = !syl.length && !inLine.length;
    report.push({ line: li, syl: syl.length, slots, notes: inLine.length, ok: rest || (syl.length === slots && syl.length > 0), rest, extra: syl.slice(slots), start: LBND[li], down, up, upAt: inLine.length && inLine[0].s < down ? inLine[0].s : null });
  });
  return { map, report };
}

// 타이프 인 스코어: 음표 하나에 글자를 적고, 그 줄의 노랫말·글자 붙임(lx)을 다시 맞춘다
// text: 글자(한 음에 두 글자까지) · '' 지우기 · '_' 앞 글자를 늘이기 — 띄어쓰기는 원래 노랫말의 자리를 지킨다
export function setNoteLyric(melody, lines, id, text) {
  const n = melody.find(x => x.id === id); if (!n || n.p == null) return null;
  let B = lineBounds(melody, lines), li = lineAt(B, n.s);
  if (li < 0) { li = Math.max(0, lineOf(n.s)); while (lines.length <= li) lines.push({ text: '', chorus: false }); B = lineBounds(melody, lines); }
  const span = LINE, P = METER.pickup;
  const inLine = melody.filter(x => x.p != null && x.s >= B[li] && x.s < B[li + 1]).sort((a, b) => a.s - b.s);
  const { map } = lyricFlow(melody, lines);
  const src = lines[li].text || '', all = syllables(src);
  const gap = []; let k = -1; for (const ch of src) { if (/[\p{L}\p{N}]/u.test(ch)) { k++; gap[k] = ''; } else if (k >= 0) gap[k] += ch; }
  const lead = (src.match(/^[^\p{L}\p{N}]*/u) || [''])[0];
  let used = 0;
  const cells = inLine.map(x => {
    const m = map.get(x.id); if (!m || m.kind === 'skip' || m.kind === 'none') return { t: '', g: '' };
    if (m.kind === 'ext') return { t: '_', g: '' };
    const c = syllables(m.text).length; used = Math.max(used, m.idx + c);
    return { t: m.text, g: c ? gap[m.idx + c - 1] || '' : '' };
  });
  const rest = all.slice(used).map((t, j) => ({ t, g: gap[used + j] || '' })); // 음표보다 많은 글자는 줄 끝에 그대로
  const i = inLine.indexOf(n);
  let t = String(text || '').trim(), long = false;
  if (t !== '_') { const sy = syllables(t); long = sy.length > 2; t = sy.slice(0, 2).join(''); }
  cells[i] = { t: t === '_' && i === 0 ? '' : t, g: cells[i].t && t && t !== '_' ? cells[i].g : '' };
  const lastT = cells.reduce((a, c, j) => (c.t && c.t !== '_' ? j : a), -1);
  const out = [];
  cells.forEach((c, j) => {
    const x = inLine[j];
    if (c.t === '_') { x.lx = j > 0 ? 'e' : 'x'; return; }
    if (!c.t) { x.lx = j < lastT ? 'x' : 'n'; return; }
    x.lx = syllables(c.t).length > 1 ? 'd' : 'n';
    out.push(c.t + c.g);
  });
  rest.forEach(c => out.push(c.t + c.g));
  lines[li].text = (lead + out.join('')).replace(/\s+$/, '');
  return { line: li, long };
}

// 음절 j를 줄 안 음표 t에 오도록 옮기기(끌어 놓기)
export function placeSyllable(melody, lines, li, j, targetId) {
  const span = LINE, P = METER.pickup;
  for (let guard = 0; guard < 24; guard++) {
    const LB0 = lineBounds(melody, lines), notes = melody.filter(n => n.p != null && n.s >= LB0[li] && n.s < LB0[li + 1]).sort((a, b) => a.s - b.s);
    const ti = notes.findIndex(n => n.id === targetId);
    if (ti < 0) return;
    const { map } = lyricFlow(melody, lines);
    const pos = notes.findIndex(n => { const m = map.get(n.id); return m && m.kind === 'syl' && m.idx <= j && j < m.idx + (n.lx === 'd' ? 2 : 1); });
    if (pos < 0) {
      // 음절이 줄 끝에서 넘친 상태 → 앞쪽의 늘임표를 하나 풀어 당긴다
      const e = notes.findIndex((n, i) => i > 0 && n.lx === 'e');
      if (e >= 0) { notes[e].lx = 'n'; continue; }
      return;
    }
    if (pos === ti) return;
    if (pos < ti) {
      const n = notes[pos], m = map.get(n.id);
      if (n.lx === 'd') { n.lx = 'n'; continue; }
      if (pos === 0) return 'first'; // 줄의 첫 음은 늘임이 될 수 없다 — 첫 글자는 첫 음에서 시작
      n.lx = 'e'; continue;
    }
    // pos > ti : 앞으로 당긴다
    const e = notes.findIndex((n, i) => i >= ti && i < pos && n.lx === 'e');
    if (e >= 0) { notes[e].lx = 'n'; continue; }
    const prev = notes[pos - 1];
    if (prev && prev.lx !== 'd') { prev.lx = 'd'; continue; }
    return;
  }
}

// ── 조 지도(v20): 곡 중간 전조·변조 — [{ bar, key }] bar(0부터)부터 그 조 ──
export const KEYMAP = { list: [], minor: false }; // minor: 곡 처음 조가 단조(나란한 단조)인지
export function setKeyMap(list, minor = KEYMAP.minor) { KEYMAP.minor = !!minor; KEYMAP.list = (list || []).filter(x => x && KEYS[x.key] && x.bar > 0).map(x => ({ bar: Math.round(x.bar), key: x.key, ...(x.minor ? { minor: true } : {}) })).sort((a, b) => a.bar - b.bar).filter((x, i, a) => !i || a[i - 1].bar !== x.bar); return KEYMAP.list; }
export function minorAtBar(b, baseMinor = KEYMAP.minor, list = KEYMAP.list) { let m = !!baseMinor; for (const x of list) if (x.bar <= b) m = !!x.minor; return m; }
export function keyAtBar(b, base, list = KEYMAP.list) { let k = base; for (const x of list) if (x.bar <= b) k = x.key; return k; }
export const keyAtS = (s, base, list = KEYMAP.list) => keyAtBar(barOf(s), base, list);
// 같은 조를 이어 붙이고(앞과 같으면 지움) 정리한 조 지도
export function cleanKeyMap(list, base, baseMinor = false) { const out = []; let cur = base + (baseMinor ? 'm' : ''); (list || []).slice().sort((a, b) => a.bar - b.bar).forEach(x => { const id = x.key + (x.minor ? 'm' : ''); if (x.bar > 0 && KEYS[x.key] && id !== cur) { out.push({ bar: x.bar, key: x.key, ...(x.minor ? { minor: true } : {}) }); cur = id; } }); return out; }
// 전조 찾기: 가사 한 줄(또는 두 마디)마다 음 높이 분포를 장조·나란한 단조 틀(크럼한슬)에 견주고,
// 비터비로 '오래 머무는 조'만 고른다(가까운 조로 옮길수록 쉽게, 바뀐 뒤 한 줄 넘게 머물러야)
const KK_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], KK_MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const corr = (h, prof, rot) => { const n = 12, mh = h.reduce((a, v) => a + v, 0) / n, mp = prof.reduce((a, v) => a + v, 0) / n; let num = 0, dh = 0, dp = 0; for (let i = 0; i < n; i++) { const a = h[(i + rot) % 12] - mh, b = prof[i] - mp; num += a * b; dh += a * a; dp += b * b; } return dh && dp ? num / Math.sqrt(dh * dp) : 0; };
export function detectModulations(melody, bars, key, { win = 0, chords = null, minor = KEYMAP.minor } = {}) {
  const W = win || Math.max(BAR * 2, LINE), nW = Math.ceil(bars * BAR / W);
  if (nW < 3) return [];
  const ids = KEY_ORDER.filter(k => KEYS[k]);
  const H = Array.from({ length: nW }, () => new Array(12).fill(0)), mass = new Array(nW).fill(0);
  melody.forEach(n => { if (n.p == null || n.s < 0) return; const w = Math.floor(n.s / W); if (w >= nW) return; const wt = Math.min(n.d, 8) * (n.s % BAR === 0 ? 1.5 : 1); H[w][pc(n.p)] += wt; mass[w] += wt; });
  (chords || []).forEach(c => { if (c.s < 0) return; const w = Math.floor(c.s / W); if (w >= nW) return; chordTones(c, (KEYS[key] || KEYS.C).tonic).forEach(x => { H[w][x] += c.d * .3; }); mass[w] += c.d * .3; });
  const fifths = k => KEYS[k].fifths, dist = (a, b) => { let d = Math.abs(fifths(a) - fifths(b)); return Math.min(d, 12 - d); };
  const emit = (w, k) => { if (mass[w] < 4) return 0; const t = KEYS[k].tonic, cm = corr(H[w], KK_MAJ, t), cn = corr(H[w], KK_MIN, pc(t + 9)); return Math.max(cm, cn * .92) * Math.min(1.5, mass[w] / 16) * 2.2; };
  let best = ids.map(k => ({ s: emit(0, k) + (k === key ? 1.2 : -.6), path: [k] }));
  for (let w = 1; w < nW; w++) {
    best = ids.map(k => {
      let top = null;
      for (const b of best) { const pk = b.path[b.path.length - 1], d = dist(pk, k); const tr = pk === k ? 0 : d === 1 ? -1.6 : d <= 3 ? -2.4 : -3.2; const s = b.s + tr; if (!top || s > top.s) top = { s, path: b.path }; }
      return { s: top.s + emit(w, k), path: [...top.path, k] };
    });
  }
  best.sort((a, b) => b.s - a.s);
  const path = best[0].path;
  // 한 줄만 잠깐 다른 조는 빼고(부속화음으로 충분) · 마디 자리로
  // 장조인지 나란한 단조인지: 그 구간 창들의 장·단조 틀 상관을 모아 본다
  const isMinor = (k, a, b) => { let cm = 0, cn = 0; const t = KEYS[k].tonic; for (let w = a; w < b; w++) if (mass[w] >= 4) { cm += corr(H[w], KK_MAJ, t); cn += corr(H[w], KK_MIN, pc(t + 9)); } return cn > cm + .05; };
  const out = []; let cur = key;
  for (let w = 0; w < nW; w++) {
    const k = path[w]; if (k === cur) continue;
    let len = 0; while (w + len < nW && path[w + len] === k) len++;
    if (len < 2 && w + len < nW) continue;
    out.push({ bar: barOf(w * W), key: k, ...(isMinor(k, w, w + len) ? { minor: true } : {}) }); cur = k;
  }
  return cleanKeyMap(out, key, minor);
}
// 잠깐 조바꿈(7판, v52): 곡 가운데 가사 두 줄 넘게 조 밖 음이 몰리고 가까운 조(5도권 4칸 안, 나란한 단조 포함)가 확실히 더 맞으면
//  그 마디들은 그 조로 화음을 고른다(조표·선율은 그대로 — 화성만 잠깐 그 조로 읽는다: 예) 가장조 곡의 F♮·G♮ 구간 → 다장조 IV–I–V7–I)
export function tonicizeMap(melody, bars, key, minor0 = false) {
  const W = LINE, nW = Math.ceil(bars * BAR / W), K0 = KEYS[key]; if (!K0 || nW < 4) return [];
  const sc0 = MAJOR.map(x => pc(K0.tonic + x)), lt0 = minor0 ? pc(K0.tonic + 9 - 1) : -1; // 단조면 이끎음(솔♯)은 조 안으로
  const H = Array.from({ length: nW }, () => new Array(12).fill(0)), mass = new Array(nW).fill(0);
  melody.forEach(n => { if (n.p == null || n.s < 0) return; const w = Math.floor(n.s / W); if (w >= nW) return; const wt = Math.min(n.d, 8) * (n.s % BAR === 0 ? 1.5 : 1); H[w][pc(n.p)] += wt; mass[w] += wt; });
  const homeC = w => Math.max(corr(H[w], KK_MAJ, K0.tonic), corr(H[w], KK_MIN, pc(K0.tonic + 9)));
  const fifths = k => KEYS[k].fifths, dist = (a, b) => { let d = Math.abs(fifths(a) - fifths(b)); return Math.min(d, 12 - d); };
  const pick = w => {
    if (mass[w] < 6) return null;
    const outW = H[w].reduce((a, v, x) => a + (sc0.includes(x) || x === lt0 ? 0 : v), 0); if (outW / mass[w] < .18) return null;
    let best = null; const hc = homeC(w);
    KEY_ORDER.filter(k => KEYS[k] && k !== key && dist(k, key) <= 4).forEach(k => {
      const t = KEYS[k].tonic, sc = MAJOR.map(x => pc(t + x)), inK = H[w].reduce((a, v, x) => a + (sc0.includes(x) || x === lt0 ? 0 : sc.includes(x) || x === pc(t + 8) ? v : 0), 0);
      if (inK < outW * .8) return; // 조 밖 음을 그 조가 거의 다 품어야
      const cM = corr(H[w], KK_MAJ, t), cm = corr(H[w], KK_MIN, pc(t + 9)) * .95, c = Math.max(cM, cm);
      if (c >= hc + .15 && (!best || c > best.c)) best = { k, c, cM, cm };
    });
    return best;
  };
  const P = Array.from({ length: nW }, (_, w) => (w === 0 || w === nW - 1 ? null : pick(w)));
  const out = [];
  for (let w = 1; w < nW - 1; w++) {
    const p = P[w]; if (!p) continue;
    let len = 1, sM = p.cM, sm = p.cm; while (P[w + len] && P[w + len].k === p.k) { sM += P[w + len].cM; sm += P[w + len].cm; len++; } // 같은 조표(장조·나란한 단조)면 한 구간 — 장·단은 구간 전체로
    if (len >= 2 || METER.lineBars >= 4) { out.push({ bar: barOf(w * W), key: p.k, ...(sm > sM ? { minor: true } : {}), auto: 1 }, { bar: barOf((w + len) * W), key, ...(minor0 ? { minor: true } : {}), auto: 1 }); }
    w += len - 1;
  }
  return out;
}
// 곡이 장조인지 나란한 단조인지: 음 분포(크럼한슬 장·단조 틀) + 끝음·첫 센박 음이 어느 으뜸음인지
export function detectMinor(melody, key) {
  const ns = melody.filter(n => n.p != null).sort((a, b) => a.s - b.s); if (ns.length < 6) return false;
  const h = new Array(12).fill(0); ns.forEach(n => { h[pc(n.p)] += Math.min(n.d, 8) * (n.s % BAR === 0 ? 1.4 : 1); });
  const t = (KEYS[key] || KEYS.C).tonic, cm = corr(h, KK_MAJ, t), cn = corr(h, KK_MIN, pc(t + 9));
  const last = pc(ns[ns.length - 1].p), lastLong = ns.slice(-3).reduce((a, n) => (n.d > a.d ? n : a), ns[ns.length - 1]);
  let v = cn - cm;
  if (last === pc(t + 9) || pc(lastLong.p) === pc(t + 9)) v += .12; else if (last === t || pc(lastLong.p) === t) v -= .12;
  if (h[pc(t + 8)] > 0) v += .05; // 화성단음계 이끎음(가단조의 솔♯)
  return v > .06;
}

// ── 화성(v19) · 응용화성학 ──
// 화음 = { r: 으뜸음에서 뿌리까지 반음, q: 성질, b?: 베이스(자리바꿈 · 으뜸음에서 반음), k?: 그 자리의 조(전조) }
// 성질: 3화음(장·단·감·증) · 7화음(딸림7·장7·단7·반감7·감7) · 증6(이탈리아·프랑스·독일)
export const QUAL = {
  '': { iv: [0, 4, 7], ls: [0, 2, 4], sym: '', xml: 'major' },
  m: { iv: [0, 3, 7], ls: [0, 2, 4], sym: 'm', xml: 'minor' },
  dim: { iv: [0, 3, 6], ls: [0, 2, 4], sym: 'dim', xml: 'diminished' },
  aug: { iv: [0, 4, 8], ls: [0, 2, 4], sym: 'aug', xml: 'augmented' },
  7: { iv: [0, 4, 7, 10], ls: [0, 2, 4, 6], sym: '7', xml: 'dominant' },
  maj7: { iv: [0, 4, 7, 11], ls: [0, 2, 4, 6], sym: 'maj7', xml: 'major-seventh' },
  m7: { iv: [0, 3, 7, 10], ls: [0, 2, 4, 6], sym: 'm7', xml: 'minor-seventh' },
  m7b5: { iv: [0, 3, 6, 10], ls: [0, 2, 4, 6], sym: 'm7♭5', xml: 'half-diminished' },
  dim7: { iv: [0, 3, 6, 9], ls: [0, 2, 4, 6], sym: 'dim7', xml: 'diminished-seventh' },
  it6: { iv: [0, 4, 10], ls: [0, 2, 5], sym: '7(omit5)', xml: 'italian' },
  fr6: { iv: [0, 4, 6, 10], ls: [0, 2, 3, 5], sym: '7♭5', xml: 'french' },
  ger6: { iv: [0, 4, 7, 10], ls: [0, 2, 4, 5], sym: '7', xml: 'german' },
  // 실용음악 코드(v59): sus · 6 · add9 · 9 · 13 · ♭9 · m(maj7) — 텐션은 뿌리·3·5·7음 뒤에(t[0]~t[3] 자리는 그대로)
  sus4: { iv: [0, 5, 7], ls: [0, 3, 4], sym: 'sus4', xml: 'suspended-fourth' },
  sus2: { iv: [0, 2, 7], ls: [0, 1, 4], sym: 'sus2', xml: 'suspended-second' },
  '7sus4': { iv: [0, 5, 7, 10], ls: [0, 3, 4, 6], sym: '7sus4', xml: 'suspended-fourth' },
  6: { iv: [0, 4, 7, 9], ls: [0, 2, 4, 5], sym: '6', xml: 'major-sixth' },
  m6: { iv: [0, 3, 7, 9], ls: [0, 2, 4, 5], sym: 'm6', xml: 'minor-sixth' },
  69: { iv: [0, 4, 7, 9, 14], ls: [0, 2, 4, 5, 1], sym: '6/9', xml: 'major-sixth' },
  add9: { iv: [0, 4, 7, 14], ls: [0, 2, 4, 1], sym: 'add9', xml: 'major' },
  9: { iv: [0, 4, 7, 10, 14], ls: [0, 2, 4, 6, 1], sym: '9', xml: 'dominant-ninth' },
  maj9: { iv: [0, 4, 7, 11, 14], ls: [0, 2, 4, 6, 1], sym: 'maj9', xml: 'major-ninth' },
  m9: { iv: [0, 3, 7, 10, 14], ls: [0, 2, 4, 6, 1], sym: 'm9', xml: 'minor-ninth' },
  13: { iv: [0, 4, 7, 10, 14, 21], ls: [0, 2, 4, 6, 1, 5], sym: '13', xml: 'dominant-13th' },
  '7b9': { iv: [0, 4, 7, 10, 13], ls: [0, 2, 4, 6, 1], sym: '7(♭9)', xml: 'dominant' },
  mMaj7: { iv: [0, 3, 7, 11], ls: [0, 2, 4, 6], sym: 'm(maj7)', xml: 'major-minor' },
};
// g 0 = 이 조의 기본 화음(3·7화음) · 1 = 1차 관계조·부속화음(부속 딸림·부속 이끎) · 2 = 2차 관계조·같은으뜸음조에서 빌려온 화음 · 3 = 변성화음
// fn: T(으뜸) · S(버금딸림) · D(딸림) · A(부속 — to: 해결할 뿌리) · st: 음 이름 자리(으뜸음 글자에서) · b: 기본 자리바꿈(베이스)
const P = (name, r, q, st, g, fn, x = {}) => ({ name, r, q, st, g, fn, ...x });
const DEG = [
  P('I', 0, '', 0, 0, 'T'), P('ii', 2, 'm', 1, 0, 'S'), P('iii', 4, 'm', 2, 0, 'T'), P('IV', 5, '', 3, 0, 'S'), P('V', 7, '', 4, 0, 'D'), P('vi', 9, 'm', 5, 0, 'T'),
  P('vii°', 11, 'dim', 6, 0, 'D', { b: 2, label: '이끎화음 · 첫자리바꿈' }),
  P('Imaj7', 0, 'maj7', 0, 0, 'T', { c7: 1 }), P('ii7', 2, 'm7', 1, 0, 'S', { c7: 1 }), P('iii7', 4, 'm7', 2, 0, 'T', { c7: 1 }), P('IVmaj7', 5, 'maj7', 3, 0, 'S', { c7: 1 }),
  P('V7', 7, '7', 4, 0, 'D', { c7: 1 }), P('vi7', 9, 'm7', 5, 0, 'T', { c7: 1 }), P('viiø7', 11, 'm7b5', 6, 0, 'D', { c7: 1, label: '반감7화음' }),
  // 1차 관계조 · 부속화음
  P('V/V', 2, '', 1, 1, 'A', { to: 7, label: '부속 딸림 · 딸림조' }), P('V7/V', 2, '7', 1, 1, 'A', { to: 7, c7: 1, label: '부속 딸림7 · 딸림조' }), P('vii°7/V', 6, 'dim7', 3, 1, 'A', { to: 7, c7: 1, lt: 1, label: '부속 이끎7 · 딸림조' }),
  P('V/vi', 4, '', 2, 1, 'A', { to: 9, label: '부속 딸림 · 나란한조' }), P('V7/vi', 4, '7', 2, 1, 'A', { to: 9, c7: 1, label: '부속 딸림7 · 나란한조' }), P('vii°7/vi', 8, 'dim7', 4, 1, 'A', { to: 9, c7: 1, lt: 1, label: '부속 이끎7 · 나란한조' }),
  P('V/ii', 9, '', 5, 1, 'A', { to: 2, label: '부속 딸림 · 버금딸림조의 나란한조' }), P('V7/ii', 9, '7', 5, 1, 'A', { to: 2, c7: 1, label: '부속 딸림7' }), P('vii°7/ii', 1, 'dim7', 0, 1, 'A', { to: 2, c7: 1, lt: 1, label: '부속 이끎7' }),
  P('V7/IV', 0, '7', 0, 1, 'A', { to: 5, c7: 1, label: '부속 딸림7 · 버금딸림조' }),
  P('V/iii', 11, '', 6, 1, 'A', { to: 4, label: '부속 딸림 · 딸림조의 나란한조' }), P('V7/iii', 11, '7', 6, 1, 'A', { to: 4, c7: 1, label: '부속 딸림7' }),
  P('v', 7, 'm', 4, 1, 'S', { label: '버금딸림조 ii(믹솔리디아)' }), P('♭VII', 10, '', 6, 1, 'S', { label: '버금딸림조 IV' }),
  // 2차 관계조 · 같은으뜸음조(빌려온 화음)
  P('iv', 5, 'm', 3, 2, 'S', { label: '같은으뜸음조 iv' }), P('iv7', 5, 'm7', 3, 2, 'S', { c7: 1, label: '같은으뜸음조 iv7' }), P('♭VI', 8, '', 5, 2, 'S', { label: '같은으뜸음조 VI' }), P('♭VImaj7', 8, 'maj7', 5, 2, 'S', { c7: 1, label: '같은으뜸음조 VI' }),
  P('♭III', 3, '', 2, 2, 'T', { label: '같은으뜸음조 III' }), P('ii°', 2, 'dim', 1, 2, 'S', { b: 5, label: '같은으뜸음조 ii° · 첫자리바꿈' }), P('iiø7', 2, 'm7b5', 1, 2, 'S', { c7: 1, label: '같은으뜸음조 반감7' }),
  P('vii°7', 11, 'dim7', 6, 2, 'D', { c7: 1, label: '같은으뜸음조 이끎7(감7)' }), P('♭VII7', 10, '7', 6, 2, 'D', { c7: 1, label: '뒷문 딸림7(같은으뜸음조)' }), P('i', 0, 'm', 0, 2, 'T', { label: '같은으뜸음조 으뜸화음' }),
  // 변성화음
  P('N6', 1, '', 1, 3, 'S', { b: 5, n6: 1, label: '나폴리 6화음' }), P('It+6', 8, 'it6', 5, 3, 'S', { a6: 1, label: '이탈리아 증6' }), P('Fr+6', 8, 'fr6', 5, 3, 'S', { a6: 1, label: '프랑스 증6' }), P('Ger+6', 8, 'ger6', 5, 3, 'S', { a6: 1, label: '독일 증6' }),
  P('V+', 7, 'aug', 4, 3, 'D', { label: '증3화음(딸림)' }), P('I+', 0, 'aug', 0, 3, 'A', { to: 5, label: '증3화음(으뜸 → IV)' }),
  // 실용음악 화음(v59) — px: 이 화음을 쓰는 실용음악 코드 범위 · ton: 으뜸 자리(곡 끝·종지에 써도 된다)
  P('Iadd9', 0, 'add9', 0, 0, 'T', { c7: 1, ton: 1, px: ['pop', 'royal', 'ballad', 'modal', 'neo', 'kpop'], label: '애드 나인스' }),
  P('Isus2', 0, 'sus2', 0, 0, 'T', { ton: 1, px: ['modal', 'pop', 'ballad'], label: '서스 투' }),
  P('Iadd6', 0, '6', 0, 0, 'T', { c7: 1, ton: 1, px: ['jazz', 'bossa', 'cliche', 'city', 'gospel'], label: '식스' }),
  P('I69', 0, '69', 0, 0, 'T', { c7: 1, ton: 1, px: ['bossa', 'jazz', 'neo'], label: '식스 나인' }),
  P('Imaj9', 0, 'maj9', 0, 0, 'T', { c7: 1, ton: 1, px: ['neo', 'city', 'jazz', 'bossa'], label: '메이저 나인' }),
  P('I7', 0, '7', 0, 0, 'T', { c7: 1, ton: 1, px: ['blues', 'gospel', 'cliche'], label: '블루스 으뜸7' }),
  P('Iaug', 0, 'aug', 0, 0, 'T', { px: ['cliche', 'gospel'], label: '라인 클리셰(증5)' }),
  P('I/3', 0, '', 0, 0, 'T', { b: 4, px: ['canon', 'ballad', 'gospel', 'pop', 'kpop'], label: '분수코드 · 3음 베이스' }),
  P('I/5', 0, '', 0, 0, 'T', { b: 7, px: ['canon', 'ballad', 'gospel'], label: '분수코드 · 5음 베이스' }),
  P('ii9', 2, 'm9', 1, 0, 'S', { c7: 1, px: ['neo', 'jazz', 'city', 'bossa', 'gospel'], label: '마이너 나인' }),
  P('iii/5', 4, 'm', 2, 0, 'T', { b: 11, px: ['canon', 'ballad'], label: '분수코드(캐논)' }),
  P('IVadd9', 5, 'add9', 3, 0, 'S', { c7: 1, px: ['pop', 'royal', 'ballad', 'modal', 'kpop'], label: '애드 나인스' }),
  P('IVmaj9', 5, 'maj9', 3, 0, 'S', { c7: 1, px: ['neo', 'city', 'jazz', 'kpop'], label: '메이저 나인' }),
  P('IVadd6', 5, '6', 3, 0, 'S', { c7: 1, px: ['gospel', 'bossa', 'jazz'], label: '식스' }),
  P('IV7', 5, '7', 3, 0, 'S', { c7: 1, px: ['blues', 'gospel', 'modal'], label: '블루스 버금딸림7' }),
  P('ivm6', 5, 'm6', 3, 1, 'S', { c7: 1, px: ['gospel', 'ballad', 'cliche', 'city', 'jazz'], label: '마이너 식스(빌려온 iv)' }),
  P('V/7', 7, '', 4, 0, 'D', { b: 11, px: ['canon', 'ballad', 'pop', 'kpop'], label: '분수코드 · 내려가는 베이스' }),
  P('Vsus4', 7, 'sus4', 4, 0, 'D', { px: ['pop', 'ballad', 'royal', 'modal', 'kpop'], label: '서스 포' }),
  P('V7sus4', 7, '7sus4', 4, 0, 'D', { c7: 1, px: ['pop', 'ballad', 'gospel', 'royal', 'neo', 'city', 'kpop'], label: '세븐 서스 포' }),
  P('V9', 7, '9', 4, 0, 'D', { c7: 1, px: ['neo', 'jazz', 'gospel', 'bossa'], label: '도미넌트 나인' }),
  P('V13', 7, '13', 4, 0, 'D', { c7: 1, px: ['jazz', 'neo', 'gospel', 'bossa'], label: '도미넌트 서틴' }),
  P('V7♭9', 7, '7b9', 4, 1, 'D', { c7: 1, px: ['jazz', 'bossa'], label: '얼터드(♭9)' }),
  P('IV/V', 5, '', 3, 0, 'D', { b: 7, px: ['gospel', 'pop', 'ballad', 'neo', 'city', 'kpop'], label: '분수코드 IV/V(딸림 11)' }),
  P('vi/5', 9, 'm', 5, 0, 'T', { b: 4, px: ['canon', 'ballad'], label: '분수코드 · 내려가는 베이스' }),
  P('vi9', 9, 'm9', 5, 0, 'T', { c7: 1, px: ['neo', 'city'], label: '마이너 나인' }),
  P('v7', 7, 'm7', 4, 1, 'A', { to: 0, c7: 1, px: ['city', 'jazz', 'neo', 'modal'], label: 'IV의 ii7(→ I7)' }),
  P('II', 2, '', 1, 1, 'S', { px: ['modal'], label: '리디안 II' }),
  P('♭II7', 1, '7', 1, 1, 'A', { to: 0, c7: 1, px: ['jazz', 'bossa', 'neo'], label: '트라이톤 대리(SubV7 → I)' }),
  P('♭VI7', 8, '7', 5, 1, 'A', { to: 7, c7: 1, px: ['jazz', 'bossa', 'gospel'], label: '트라이톤 대리(SubV7/V)' }),
  P('♭III7', 3, '7', 2, 1, 'A', { to: 2, c7: 1, px: ['jazz', 'bossa'], label: '트라이톤 대리(SubV7/ii)' }),
  P('♯II°7', 3, 'dim7', 1, 1, 'A', { to: 4, c7: 1, px: ['gospel', 'jazz', 'ballad'], label: '패싱 디미니시(→ iii)' }),
  P('V7♭9/ii', 9, '7b9', 5, 1, 'A', { to: 2, c7: 1, px: ['jazz', 'bossa', 'city'], label: '부속 딸림 ♭9(→ ii)' }),
  P('V7♭9/vi', 4, '7b9', 2, 1, 'A', { to: 9, c7: 1, px: ['jazz', 'bossa', 'city', 'neo'], label: '부속 딸림 ♭9(→ vi)' }),
];
// 단조(v23): 뿌리 r은 단조 으뜸음에서 · 자연단음계 + 화성단음계(V·vii°7) — 가단조: i Am · ii° B° · III C · iv Dm · V E · VI F · VII G · vii°7 G♯°7
const M = (name, r, q, st, g, fn, x = {}) => ({ name, r, q, st, g, fn, mi: 1, ...x });
const DEG_MIN = [
  M('i', 0, 'm', 0, 0, 'T'), M('ii°', 2, 'dim', 1, 0, 'S', { b: 5, label: '첫자리바꿈' }), M('III', 3, '', 2, 0, 'T'), M('iv', 5, 'm', 3, 0, 'S'), M('v', 7, 'm', 4, 0, 'S', { label: '자연단음계' }),
  M('V', 7, '', 4, 0, 'D', { label: '화성단음계' }), M('VI', 8, '', 5, 0, 'S'), M('VII', 10, '', 6, 0, 'A', { to: 3, label: '자연단음계 · III의 딸림' }), M('vii°', 11, 'dim', 6, 0, 'D', { b: 2, label: '화성단음계 이끎화음' }),
  M('i7', 0, 'm7', 0, 0, 'T', { c7: 1 }), M('iiø7', 2, 'm7b5', 1, 0, 'S', { c7: 1, label: '반감7화음' }), M('IIImaj7', 3, 'maj7', 2, 0, 'T', { c7: 1 }), M('iv7', 5, 'm7', 3, 0, 'S', { c7: 1 }),
  M('V7', 7, '7', 4, 0, 'D', { c7: 1, label: '화성단음계' }), M('VImaj7', 8, 'maj7', 5, 0, 'S', { c7: 1 }), M('VII7', 10, '7', 6, 0, 'A', { to: 3, c7: 1, label: 'III의 딸림7' }), M('vii°7', 11, 'dim7', 6, 0, 'D', { c7: 1, label: '감7화음(화성단음계)' }),
  // 1차 관계조 · 부속화음
  M('V/iv', 0, '', 0, 1, 'A', { to: 5, label: '부속 딸림 · 버금딸림조' }), M('V7/iv', 0, '7', 0, 1, 'A', { to: 5, c7: 1, label: '부속 딸림7' }), M('vii°7/iv', 4, 'dim7', 2, 1, 'A', { to: 5, c7: 1, label: '부속 이끎7' }),
  M('V/V', 2, '', 1, 1, 'A', { to: 7, label: '부속 딸림 · 딸림조' }), M('V7/V', 2, '7', 1, 1, 'A', { to: 7, c7: 1, label: '부속 딸림7' }), M('vii°7/V', 6, 'dim7', 3, 1, 'A', { to: 7, c7: 1, label: '부속 이끎7' }),
  M('V7/VI', 3, '7', 2, 1, 'A', { to: 8, c7: 1, label: '부속 딸림7 · VI조' }),
  // 같은으뜸음조(장조)에서 빌려온 화음 · 2차 관계조
  M('I', 0, '', 0, 2, 'T', { label: '피카르디 3도(같은으뜸음 장조)' }), M('IV', 5, '', 3, 2, 'S', { label: '도리아 IV(같은으뜸음조)' }), M('ii', 2, 'm', 1, 2, 'S', { label: '같은으뜸음 장조 ii' }),
  // 변성화음
  M('N6', 1, '', 1, 3, 'S', { b: 5, n6: 1, label: '나폴리 6화음' }), M('It+6', 8, 'it6', 5, 3, 'S', { a6: 1, label: '이탈리아 증6' }), M('Fr+6', 8, 'fr6', 5, 3, 'S', { a6: 1, label: '프랑스 증6' }), M('Ger+6', 8, 'ger6', 5, 3, 'S', { a6: 1, label: '독일 증6' }),
  M('III+', 3, 'aug', 2, 3, 'D', { label: '증3화음(화성단음계)' }),
  // 실용음악 화음(v59)
  M('im9', 0, 'm9', 0, 0, 'T', { c7: 1, ton: 1, px: ['neo', 'city', 'jazz', 'bossa'], label: '마이너 나인' }),
  M('im6', 0, 'm6', 0, 0, 'T', { c7: 1, ton: 1, px: ['bossa', 'cliche', 'jazz', 'gospel'], label: '마이너 식스' }),
  M('imMaj7', 0, 'mMaj7', 0, 0, 'T', { c7: 1, px: ['cliche', 'jazz'], label: '라인 클리셰' }),
  M('iv9', 5, 'm9', 3, 0, 'S', { c7: 1, px: ['neo', 'city', 'jazz'], label: '마이너 나인' }),
  M('V7sus4', 7, '7sus4', 4, 0, 'D', { c7: 1, px: ['pop', 'ballad', 'royal', 'kpop', 'gospel'], label: '세븐 서스 포' }),
  M('V7♭9', 7, '7b9', 4, 0, 'D', { c7: 1, px: ['jazz', 'bossa', 'city', 'neo'], label: '얼터드(♭9)' }),
  M('♭II7', 1, '7', 1, 1, 'A', { to: 0, c7: 1, px: ['jazz', 'bossa'], label: '트라이톤 대리(SubV7 → i)' }),
  M('VIIadd9', 10, 'add9', 6, 0, 'A', { to: 3, c7: 1, px: ['modal', 'pop', 'kpop', 'ballad'], label: '애드 나인스' }),
  M('VImaj9', 8, 'maj9', 5, 0, 'S', { c7: 1, px: ['neo', 'city', 'kpop'], label: '메이저 나인' }),
];
export const CHORD_POOL_MIN = DEG_MIN;
export const CHORD_GROUPS = ['기본 화음(3·7화음)', '1차 관계조 · 부속화음', '2차 관계조 · 빌려온 화음', '변성화음(나폴리·증6·증3)', '실용음악 코드(텐션·sus·분수코드·대리코드)'];
export const groupOf = d => (d.px ? 4 : d.g); // 코드 고르기 목록의 무리
export const CHORD_RANGE_CLASSIC = { basic: '기본 화음', near: '1차 관계조·부속화음까지', far: '2차 관계조·빌려온 화음까지', all: '변성화음까지(반음계 화성 모두)' };
// 실용음악 화성 진행(v59): g = 함께 쓰는 고전 화성 범위(0 기본 · 1 부속 · 2 빌려온) · sev 7화음을 기본으로 · prog 진행 덤(이름 또는 도수 무리 'A>B') · bias 즐겨 쓰는 화음 · tpl 마디 틀(되풀이) · not 빼는 화음
//  진행 덤은 노래 음이 허락할 때만 기울어진다(비터비) — 선율에 안 맞는 진행을 억지로 씌우지 않는다
export const PRAC_RANGE = {
  pop: { name: '팝 4코드', desc: 'I–V–vi–IV · vi–IV–I–V · I–vi–IV–V(50년대) — add9·sus4로 색칠', g: 1,
    prog: { 'i>VI': 1, 'VI>III': 1, 'III>VII': 1, 'VII>i': .9, 'VI>VII': 1.2, 'i>VII': .7, 'VII>VI': .8, 'VI>V': .8, 'iv>V': .6, 'I>V': .9, 'V>vi': 1.1, 'vi>IV': 1.2, 'IV>I': .7, 'IV>V': .6, 'I>vi': .8, 'vi>V': .4, 'I>IV': .5, 'ii>V': .4, 'V>I': .3, 'Vsus4>V': 1, 'V7sus4>V7': 1 }, bias: { Iadd9: .15, IVadd9: .2, Vsus4: .15, vi: .2, VI: .2, VII: .2, VIIadd9: .1 } },
  kpop: { name: 'K-팝', desc: 'vi–IV–I–V · IV–V–iii–vi · 메이저7·add9·IV/V 분수코드', g: 1, sev: 1,
    prog: { 'i>VI': 1, 'VI>VII': 1.3, 'VII>i': 1, 'VI>III': .9, 'III>VII': .9, 'iv>V': .7, 'i>iv': .6, 'VII>III': .8, 'vi>IV': 1.2, 'IV>I': .7, 'I>V': .8, 'V>vi': .9, 'IV>V': 1.1, 'V>iii': .9, 'iii>vi': 1.1, 'IV/V>I': 1.1, 'IV/V>vi': .7, 'ii>V': .6, 'V7sus4>V7': .9 }, bias: { IVmaj7: .3, vi7: .3, 'IV/V': .25, IVmaj9: .2, VImaj7: .3, VII: .2, i7: .2 } },
  royal: { name: '왕도 진행(J-팝)', desc: 'IVmaj7–V7–iii7–vi · IV–V–III7–vi · 4536', g: 1, sev: 1,
    prog: { 'VI>VII': 1.4, 'VII>v': .9, 'VII>i': 1.1, 'v>i': .8, 'iv>V': .9, 'VI>V': .8, 'IV>V': 1.4, 'V>iii': 1.3, 'iii>vi': 1.4, 'V>V/vi': 1, 'V/vi>vi': 1.2, 'vi>IV': .6, 'IV>iii': .8, 'vi>ii': .5, 'ii>V': .6, 'V>vi': .5, 'I>IV': .4 }, bias: { IVmaj7: .35, iii7: .3, vi7: .2 } },
  canon: { name: '캐논 진행', desc: 'I–V–vi–iii–IV–I–IV–V · 내려가는 베이스(I–V/7–vi–iii/5)', g: 0,
    prog: { 'i>v': 1.1, 'v>VI': 1.1, 'VI>III': 1.2, 'III>iv': 1.2, 'iv>i': .9, 'iv>V': .9, 'I>V': 1.1, 'V>vi': 1.1, 'vi>iii': 1.3, 'iii>IV': 1.3, 'IV>I': 1, 'I>IV': .7, 'IV>V': .9, 'V>I': .5, 'V/7>vi': .6, 'iii/5>IV': .6 }, bias: { 'V/7': .3, 'iii/5': .2, 'I/3': .15 } },
  ballad: { name: '발라드', desc: '분수코드 내려가는 베이스 · sus4 해결 · IV–iii–vi–ii–V', g: 1, sev: 1,
    prog: { 'i>v': .8, 'v>VI': .9, 'VI>III': .9, 'III>iv': .8, 'iv>V': 1, 'VI>VII': 1, 'VII>i': .9, 'iiø>V': .8, 'I>V': .8, 'V>vi': .9, 'vi>I': .5, 'I>IV': .6, 'IV>iii': .9, 'iii>vi': .8, 'vi>ii': .8, 'ii>V': 1, 'IV>V': .7, 'V>I': .6, 'V7sus4>V7': 1.1, 'Vsus4>V': 1, 'IV/V>I': .8 }, bias: { 'V/7': .3, 'I/3': .2, 'vi/5': .15, V7sus4: .3, Iadd9: .2, IVadd9: .2, 'IV/V': .2 } },
  city: { name: '시티팝', desc: 'IVmaj7–III7–vi7–v7–I7 (Just the Two of Us) · IVmaj7–V7–iii7–vi7', g: 1, sev: 1,
    prog: { 'i>iv': .9, 'iv>VII': 1.1, 'VII>III': 1.1, 'III>VI': 1, 'VI>iiø': .8, 'iiø>V': 1.1, 'V>i': 1, 'IV>V/vi': 1.5, 'V/vi>vi': 1.4, 'vi>v': 1.3, 'v>V/IV': 1.1, 'v>I': 1, 'V/IV>IV': 1.2, 'I>IV': .6, 'IV>V': .9, 'V>iii': .9, 'iii>vi': 1, 'vi>ii': .6, 'ii>V': .8 }, bias: { IVmaj7: .45, IVmaj9: .3, vi7: .3, v7: .3, 'V7/vi': .3, iii7: .2 } },
  jazz: { name: '재즈 ii–V–I', desc: 'ii7–V7–Imaj7 · 부속 딸림 · 트라이톤 대리(♭II7) · 텐션(9·13·♭9)', g: 1, sev: 1,
    prog: { 'iiø>V': 1.7, 'V>i': 1.4, 'VI>iiø': .8, 'iv>VII': .9, 'VII>III': 1.1, 'III>VI': .9, 'i>iv': .6, '♭II>i': 1.2, 'ii>V': 1.7, 'V>I': 1.4, 'vi>ii': 1, 'iii>vi': .9, 'I>vi': .7, 'iii>V/ii': .6, 'viiø>V/vi': 1.2, 'iv>♭VII': .7, '♭II>I': 1.2, 'ii>♭II': 1.2, 'I>V/ii': .6, 'IV>iv': .6 }, bias: { ii7: .5, V7: .3, V13: .3, Imaj7: .4, vi7: .3, ii9: .2, 'Iadd6': .1, iiø7: .5, 'V7♭9': .3, i7: .2, iv7: .2 }, not: ['Iadd9', 'IVadd9', 'Vsus4', 'Isus2'] },
  neo: { name: '네오소울·R&B', desc: 'IVmaj9–iii7–vi9 · ii9–V13 · 메이저9·마이너9 텐션', g: 1, sev: 1,
    prog: { 'i>iv': .9, 'iv>VII': 1, 'VII>III': 1, 'III>VI': 1, 'VI>iiø': .7, 'iiø>V': 1, 'iv>v': .6, 'IV>iii': 1.2, 'iii>vi': 1.1, 'vi>ii': 1, 'ii>V': 1.1, 'V>I': .6, 'I>IV': .7, 'IV>iv': .7, 'IV>V/vi': .8, 'V/vi>vi': .9, '♭II>I': .6, 'ii>♭II': .6, 'v>V/IV': .6 }, bias: { IVmaj9: .4, ii9: .35, vi9: .3, Imaj9: .3, V13: .2, V9: .2, im9: .35, iv9: .3, VImaj9: .2 } },
  blues: { name: '블루스', desc: '12마디 블루스 I7–IV7–I7–V7–IV7–I7 · 모든 화음을 딸림7로', g: 1, sev: 1,
    prog: { 'i>iv': 1.1, 'iv>i': 1.2, 'VI>V': 1, 'V>i': 1, 'I>IV': 1.1, 'IV>I': 1.2, 'I>V': .5, 'V>IV': 1.1, 'IV>V': .4, 'V>I': 1, 'I>V/V': .4, 'V/V>V': .6 }, bias: { I7: .7, IV7: .7, V7: .5 },
    tpl: ['I', 'IV', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'V'], tplMin: ['i', 'iv', 'i', 'i', 'iv', 'iv', 'i', 'i', 'VI', 'V', 'i', 'V'], tplw: .9, not: ['Imaj7', 'IVmaj7', 'Iadd9', 'IVadd9', 'Imaj9', 'IVmaj9', 'iii', 'iii7', 'vii°', 'viiø7'] },
  modal: { name: '모달·록', desc: 'I–♭VII–IV · ♭VI–♭VII–I · iv–I · 리디안 II · sus2', g: 2,
    prog: { 'i>VII': 1.2, 'VII>VI': 1, 'VI>VII': 1.3, 'VII>i': 1.2, 'i>IV': 1, 'IV>i': .8, 'i>v': .8, 'v>VI': .7, 'iv>VII': .8, 'V>i': -.2, 'I>♭VII': 1.2, '♭VII>IV': 1.1, '♭VII>I': 1.3, '♭VI>♭VII': 1.4, 'I>♭VI': .7, 'iv>I': 1.1, 'IV>iv': .8, 'I>II': .9, 'II>I': .6, 'II>IV': .5, 'I>v': .6, 'v>IV': .9, '♭III>♭VII': .8, 'IV>I': .7, 'V>I': -.3 }, bias: { '♭VII': .5, '♭VI': .3, iv: .3, Isus2: .2, Vsus4: .15, v: .2, II: .1 } },
  gospel: { name: '가스펠', desc: 'IV–♯iv°7–I/5 · IV–iv–I · IV/V–I · iii7–VI7–ii7–V7', g: 1, sev: 1,
    prog: { 'iv>i': 1.1, 'VI>V': .9, 'iiø>V': 1.1, 'V>i': 1, 'i>iv': .8, 'IV>vii°/V': 1.4, 'vii°/V>I': 1.3, 'I>IV': .8, 'IV>iv': 1.3, 'iv>I': 1.3, 'IV/V>I': 1.5, 'iii>V/ii': 1, 'V/ii>ii': 1.1, 'ii>V': 1, 'I>V/IV': .8, 'V/IV>IV': 1.1, '♯II°>iii': 1.2, 'ii>♯II°': .8, 'I>vii°/ii': .7, 'vii°/ii>ii': 1.2 }, bias: { 'IV/V': .4, 'I/5': .2, 'vii°7/V': .3, ivm6: .25, V7sus4: .2, I7: .15 } },
  bossa: { name: '보사노바', desc: 'Imaj7–II7–ii7–V7 · 6/9 · 마이너 ii–V(m7♭5–7♭9)', g: 1, sev: 1,
    prog: { 'iiø>V': 1.6, 'V>i': 1.4, 'i>iv': .8, 'iv>VII': .9, 'VII>III': 1, '♭II>i': 1.1, 'I>V/V': 1.2, 'V/V>ii': 1.1, 'ii>V': 1.5, 'V>I': 1.3, '♭II>I': 1.1, 'viiø>V/vi': 1.2, 'V/vi>vi': 1.2, 'vi>ii': .8, 'iv>♭VII': .6 }, bias: { I69: .35, Imaj7: .3, 'V7/V': .35, ii7: .4, ii9: .2, V13: .2, im6: .3, iiø7: .4, 'V7♭9': .3 }, not: ['Iadd9', 'IVadd9', 'Vsus4', 'Isus2'] },
  cliche: { name: '라인 클리셰', desc: 'I–I+–I6–I7 · i–i(maj7)–i7–i6 — 한 음씩 반음 움직이는 안 성부(마디마다 코드 2개로)', g: 1, minPer: 2,
    prog: { 'I>Iaug': 1.4, 'Iaug>Iadd6': 1.4, 'Iadd6>I7': 1.4, 'I7>IV': 1.2, 'Iaug>IV': .8, 'i>imMaj7': 1.4, 'imMaj7>i7': 1.4, 'i7>im6': 1.4, 'im6>iv': .8, 'IV>ivm6': .8, 'ivm6>I': 1 }, bias: { Iaug: .2, Iadd6: .2, imMaj7: .2 } },
};
for (const [k, v] of Object.entries(PRAC_RANGE)) v.key = k;
export const CHORD_RANGE = { ...CHORD_RANGE_CLASSIC, ...Object.fromEntries(Object.entries(PRAC_RANGE).map(([k, v]) => [k, '실용음악 · ' + v.name])) };
// 화음 이름 → 도수 무리(진행 덤을 7화음·텐션과 상관없이 맞추려고): Imaj7·Iadd9 → I · V7/vi·V7♭9/vi → V/vi · V/7(분수코드) → V · IV/V는 그대로
export function famOf(n) {
  if (!n) return '';
  if (n === 'IV/V') return n;
  const head = x => { const m = String(x).match(/^([♭♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(°|ø)?/); return m ? m[1] + m[2] + (m[3] || '') : x; };
  const [a, b] = n.split('/');
  return b && !/^\d/.test(b) ? head(a) + '/' + b : head(a);
}
export const CHORD_PER = { 1: '마디마다 1개', 2: '마디마다 2개', 4: '박마다(최대 4개)' };
const GPEN = [0, .75, 1.15, 1.9]; // 넓은 범위의 화음은 노래 음이 분명히 바랄 때만
export function chordTones(ch, tonic) { // 피치클래스: 뿌리 · 3음 · 5음 (· 7음) — 증6은 뿌리(♭6) · 3음 · (5·증4) · 증6
  const root = pc(tonic + ch.r), Q = QUAL[ch.q] || QUAL[''];
  return Q.iv.map(i => pc(root + i));
}
export const bassOf = (ch, tonic) => pc(tonic + (ch.b != null ? ch.b : ch.r));
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], NAT = [0, 2, 4, 5, 7, 9, 11];
export const chordDeg = ch => { const P = ch.mi ? DEG_MIN : DEG; return (ch.deg && P.find(x => x.name === ch.deg)) || P.find(x => x.r === ch.r && x.q === ch.q) || null; };
const spellPc = (p, li) => { const alt = ((p - NAT[li]) % 12 + 18) % 12 - 6; return Math.abs(alt) <= 2 ? LETTERS[li] + (alt > 0 ? '♯'.repeat(alt) : '♭'.repeat(-alt)) : null; };
// 코드 이름(철자는 음 이름 자리대로 — 다장조 ♭VII = B♭, 나폴리 = D♭/F, 독일 증6 = A♭7)
export function chordName(ch, key) {
  const kid = KEYS[key] ? key : 'C', k = KEYS[kid], local = ch.k && KEYS[ch.k] ? ch.k : kid, lk = KEYS[local];
  const mi = !!ch.mi, P0 = mi ? DEG_MIN : DEG, rr = pc(k.tonic + ch.r - lk.tonic - (mi ? 9 : 0)); // 그 자리 조(단조면 그 으뜸음)에서의 뿌리
  const Q = QUAL[ch.q] || QUAL[''], root = pc(k.tonic + ch.r);
  const dg = P0.find(x => x.r === rr && x.q === ch.q && (!ch.deg || x.name === ch.deg)) || P0.find(x => x.r === rr && x.q === ch.q);
  let li = null, nm = null;
  if (dg) { li = (LETTERS.indexOf(local[0]) + (mi ? 5 : 0) + dg.st) % 7; nm = spellPc(root, li); }
  if (!nm) { const L = lk.flat ? ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'] : ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']; nm = L[root]; li = LETTERS.indexOf(nm[0]); }
  let out = nm + Q.sym;
  if (ch.b != null && pc(ch.b) !== pc(ch.r)) { // 자리바꿈: 베이스 음 이름은 화음 구성음 글자 자리로
    const bp = pc(k.tonic + ch.b), mi = Q.iv.findIndex(i => pc(root + i) === bp);
    const bn = (mi >= 0 ? spellPc(bp, (li + Q.ls[mi]) % 7) : null) || ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][bp];
    out += '/' + bn;
  }
  return out;
}
// 화성 분석(로마 숫자): 도수 + 자리바꿈 숫자(6 · 6/4 · 6/5 · 4/3 · 4/2) — 부속화음은 V6/5/V처럼
export function romanOf(c) {
  const d = c.deg || (chordDeg(c) || {}).name || '';
  if (!d || /^(N6|It\+6|Fr\+6|Ger\+6|IV\/V)$/.test(d) || /\/\d$/.test(d) || c.b == null || pc(c.b) === pc(c.r)) return d;
  const Q = QUAL[c.q] || QUAL[''], at = Q.iv.findIndex(i => pc(c.r + i) === pc(c.b)), sev = Q.iv.length > 3;
  const fig = at === 1 ? (sev ? '6/5' : '6') : at === 2 ? (sev ? '4/3' : '6/4') : at === 3 ? '4/2' : '';
  if (!fig) return d;
  const [head, ...to] = d.split('/');
  return (sev ? head.replace(/maj7$/, 'M').replace(/7$/, '') : head) + fig + (to.length ? '/' + to.join('/') : '');
}
// 화성 분석 줄: [{s, t}] — 곡 처음과 조가 바뀌는 자리에는 조 이름(C: · a: · G:)을 앞에 붙인다
export function analysisOf(chords, key, minor = false) {
  const lab = (k, mi) => { const id = KEYS[k] ? k : 'C', t = mi ? (MINOR[id] || MINOR.C)[1].replace(/m$/, '') : id; const L = t.replace(/#/g, '♯').replace(/^(.)b/, '$1♭'); return mi ? L[0].toLowerCase() + L.slice(1) : L; };
  let last = null;
  return (chords || []).filter(Boolean).slice().sort((a, b) => a.s - b.s).map(c => {
    const k = c.k || key, mi = c.mi ? true : c.k ? false : !!minor, id = k + (mi ? 'm' : '');
    const t = romanOf(c), pre = id !== last ? lab(k, mi) + ': ' : '';
    last = id; return { s: c.s, t: pre + t };
  }).filter(x => x.t.trim());
}
// 응용화성 진행 점수(앞 화음 a → 다음 화음 b, 같은 조 안에서)
const FN = { T: { T: .45, S: 1, D: .8 }, S: { T: .7, S: .4, D: 1.6 }, D: { T: 2, S: -.7, D: .3 } };
// 화성 엔진 판(eng): 1 = 처음 판(이미 만든 편곡은 그대로 다시 나오게) · 2 = 2026-11-29 판
//  wk 둘째·넷째 박 세기(낮을수록 여린 박) · rub 화음음 반음 위에서 오래 울리는 음 벌점 · acc 센박에 오래 머무는 비화성음 벌점
//  fit 선율 맞춤 비중 · flex 반 마디에서 화음을 그대로 두는 덤 · xr 반음계 음과 화음음의 거짓 관계 벌점 · thru 셋째 박 강세 경과음 봐주기
const ENG = { 1: { wk: 1.15, rub: 0, acc: 0, fit: 1.15, flex: 0, xr: 0, thru: 0 }, 2: { wk: .95, rub: .45, acc: .3, fit: 1.5, flex: 2.5, xr: .6, thru: 1 },
  // 6판(v51): 엉성한 선율도 매끄럽게 — 짧은 음·외딴 반음계 음(틀린 음)은 화음을 덜 끌고, 반음계 화음은 노래가 분명히 바랄 때만, 거짓 관계(F♯ 다음 F) 벌점, 마디 안 화음 바꿈은 더 아껴서
  6: { wk: .95, rub: .45, acc: .3, fit: 1.5, flex: 3.2, xr: .6, thru: 1, short: .6, gpen: [0, 1, 1.5, 2.3], xrel: .9 },
  // 7판(v52): 바깥 성부(노래-베이스) 병행 5·8도 벌점 · 곡 끝 으뜸화음은 딸림에서(정격 종지)
  7: { wk: .95, rub: .45, acc: .3, fit: 1.5, flex: 3.2, xr: .6, thru: 1, short: .6, gpen: [0, 1, 1.5, 2.3], xrel: .9, par: .8, fin: 2 } };
export const ENGINE = 8; // 8판(v56): 곡 흐름(1절 가볍게 → 2절 → 후렴 → 마지막 후렴 가장 크게) · 4마디 끝 필인 · 빌드업 · 2마디 A/B 무늬 · 셈여림대로 재생 // 3판(v43): 화음은 2판 그대로 · 편곡 성부 진행 다듬기(병행 8도·5도 줄이기) · 4판(v44): 7음·이끎음 해결, 오른손은 노래 아래로 · 5판(v45): 종지 6/4
// 단조 진행(자연·화성단음계): VI–iv–ii°–V–i, III–VI, VII(→III) …
function minorBase(a, b) {
  if (!a.mi || !b.mi || a.fn === 'A' || a.n6 || a.a6) return null;
  const n = a.name, m = b.name, isD = b.r === 7 && b.fn === 'D';
  if (n === 'VI' || n === 'VImaj7') return /^(iv|iv7|ii°|iiø7)$/.test(m) ? 1.2 : isD ? 1.6 : m === 'VII' ? .8 : m === 'III' ? .6 : b.a6 ? 1.2 : null;
  if (n === 'iv' || n === 'iv7') return isD ? 1.6 : m === 'i' ? 1.4 : m === 'VII' ? 1 : /^(ii°|iiø7)$/.test(m) ? .9 : null;
  if (n === 'ii°' || n === 'iiø7') return isD ? 2.4 : -.4;
  if (n === 'v') return m === 'VI' ? 1.2 : m === 'iv' ? .8 : m === 'i' ? .6 : null;
  if (n === 'III' || n === 'IIImaj7') return m === 'VI' ? 1.2 : m === 'iv' ? 1 : m === 'VII' ? .6 : null;
  if (a.fn === 'D' && a.r === 7 && m === 'VI') return 1.4; // 위종지 V → VI
  if (a.fn === 'D' && m === 'i') return 2.6;
  return null;
}
function progScore(a, b) {
  if (a.name === b.name) return .25;
  let s;
  const mb = minorBase(a, b);
  if (mb != null) s = mb;
  else if (a.fn === 'A') { // 부속화음은 제 목표로 해결(위종지 정도는 봐준다)
    if (b.r === a.to && b.fn !== 'A' && b.q !== 'dim7') s = 2.8;
    else if (b.fn === 'A' && b.r === pc(a.to)) s = 1.4; // 부속화음 사슬(V7/ii → V7/V …)
    else if (b.g <= 2 && b.fn !== 'A' && ((pc(b.r - a.to) === 9 && /^m/.test(b.q)) || (pc(b.r - a.to) === 8 && (b.q === '' || b.q === 'maj7')))) s = .4; // 위종지(목표의 vi · ♭VI)
    else s = -1.6;
  } else if (a.n6) s = (b.r === 7 && (b.fn === 'D')) || (b.name === 'vii°7') ? 2.2 : b.name === 'V/V' || b.name === 'vii°7/V' ? 1 : -1.3;
  else if (a.a6) s = b.r === 7 && b.fn === 'D' ? 2.4 : b.name === 'I' ? .6 : -1.9; // 증6 → V (또는 I6/4)
  else if (a.r === 7 && a.fn === 'D' && b.name === 'vi') s = 1.4; // 위종지 V → vi
  else if (a.fn === 'D' && b.r === 0 && b.fn === 'T') s = a.q === 'aug' ? 2.4 : 2.6;
  else if (a.name === 'iv' || a.name === 'iv7') s = b.r === 0 ? 2.2 : b.r === 7 ? 1.4 : b.name === '♭VII' ? .8 : -.3;
  else if (a.name === '♭VI' || a.name === '♭VImaj7') s = b.name === '♭VII' ? 2 : b.r === 7 && b.fn === 'D' ? 1.5 : b.name === 'iv' ? .8 : b.a6 ? 1 : .1;
  else if (a.name === '♭VII' || a.name === '♭VII7') s = b.r === 0 ? 2.2 : b.name === 'IV' ? 1.1 : .1;
  else if (a.name === '♭III') s = b.name === '♭VI' || b.name === 'iv' || b.name === '♭VII' ? 1.2 : b.name === 'IV' ? .8 : .1;
  else if (a.name === 'ii°' || a.name === 'iiø7') s = b.r === 7 && b.fn === 'D' ? 2.4 : -.4;
  else if (a.name === 'v') s = b.name === 'IV' || b.name === 'I' || b.name === '♭VII' ? 1.2 : .2;
  else if (b.fn === 'A') s = a.fn === 'D' && a.r === 7 && b.to === 7 ? -.8 : .55; // 부속화음은 아무 데서나 들어올 수 있다(V → V/V 같은 역행은 빼고)
  else s = (FN[a.fn] || FN.T)[b.fn === 'A' ? 'D' : b.fn] ?? .3;
  // 뿌리 움직임: 5도 아래(가장 강함) · 2도 위 · 3도 아래
  const m = pc(b.r - a.r);
  if (m === 5) s += .5; else if (m === 2) s += .15; else if (m === 9 || m === 8) s += .2;
  if (a.r === b.r && a.q !== b.q) s += a.q === '' && b.q === '7' ? .9 : .2; // V → V7 처럼 7음을 더하는 것
  return s;
}
// opts: { pool, range: basic|near|far|all, perBar: 1|2|4, seed, flow, bias, lines: 가사 줄([{text, chorus}]), keys: [{bar, key}] 조 지도, genre }
export function harmonize(melody, bars, key, opts = {}) {
  const k0 = KEYS[key] || KEYS.C;
  const range = opts.range || 'all', base = opts.pool || null, PR = PRAC_RANGE[range] || null; // PR: 실용음악 화성 진행(v59)
  const maxG = PR ? PR.g : { basic: 0, near: 1, far: 2, all: 3 }[range] ?? 3;
  const jazz = ['ballad', 'jazz'].includes(opts.genre) || !!(PR && PR.sev);
  const NOT = new Set(PR && PR.not || []), inPR = d => !d.px || (PR && d.px.includes(range));
  const pool0 = DEG.filter(d => !NOT.has(d.name) && inPR(d) && (d.px ? true : d.g <= maxG && (d.g > 0 || !base || base.includes(d.name) || d.c7 || d.name === 'vii°') && (maxG > 0 || !d.c7 || d.name === 'V7' || (PR && PR.sev))));
  const poolM = DEG_MIN.filter(d => !NOT.has(d.name) && inPR(d) && (d.px ? true : d.g <= maxG && (maxG > 0 || !d.c7 || d.name === 'V7' || (PR && PR.sev))));
  const BIAS = { ...(opts.bias || {}) }; if (PR && PR.bias) for (const [k, v] of Object.entries(PR.bias)) BIAS[k] = (BIAS[k] || 0) + v;
  const prTr = (a, b) => { if (!PR || !PR.prog || a.name === b.name) return 0; const P = PR.prog; return (P[a.name + '>' + b.name] ?? P[famOf(a.name) + '>' + famOf(b.name)] ?? 0) * (PR.w || 1.4); };
  const prTpl = (ch, i) => { if (!PR || !PR.tpl) return 0; const T = ch.mi && PR.tplMin ? PR.tplMin : PR.tpl, L = T.length, b = ((barOf(SEG[i][0]) % L) + L) % L; return T[b] === famOf(ch.name) ? PR.tplw || .6 : 0; };
  const isTon = ch => ch.name === (ch.mi ? 'i' : 'I') || !!ch.ton;
  const minor0 = opts.minor ?? KEYMAP.minor; // 곡 처음이 나란한 단조인지
  const HP = ENG[opts.eng >= 7 ? 7 : opts.eng >= 6 ? 6 : opts.eng >= 2 ? 2 : 1], E6 = opts.eng >= 6;
  if (PR && PR.minPer && !(+opts.perBar >= PR.minPer)) opts = { ...opts, perBar: PR.minPer }; // 라인 클리셰는 마디마다 2개 이상
  const flex = opts.perBar === 'flex' && HP.flex > 0; // 마디마다 1개를 바탕으로, 한 화음으로 노래 음을 다 받지 못하는 마디(특히 종지)만 반 마디씩 나눈다
  const per = flex ? 2 : [1, 2, 4].includes(+opts.perBar) ? +opts.perBar : 1;
  const cut = per === 1 ? [0] : per === 2 ? (is44() ? [0, 8] : METER.groups.length > 1 ? groupStarts() : beatStarts().filter((_, i, a) => i === 0 || i === a.length - 1)) : beatStarts();
  const SEG = [];
  if (BARMAP.list.length) for (let b = 0; b < bars; b++) useMeter(meterAtBar(b), () => { const ct = per === 1 ? [0] : per === 2 ? (is44() ? [0, 8] : METER.groups.length > 1 ? groupStarts() : beatStarts().filter((_, i, a) => i === 0 || i === a.length - 1)) : beatStarts(); const a = barStart(b), L = barLen(b); ct.forEach((c, i) => SEG.push([a + c, (ct[i + 1] ?? L) - c])); });
  else for (let b = 0; b < bars; b++) cut.forEach((c, i) => SEG.push([b * BAR + c, (cut[i + 1] ?? BAR) - c]));
  const segs = SEG.length, perN = cut.length;
  // 조 지도: 자리마다 그 조(전조·변조)
  let kmap = (opts.keys || KEYMAP.list || []).filter(x => KEYS[x.key]).sort((a, b) => a.bar - b.bar);
  if (opts.eng >= 7 && !kmap.length && opts.tonicize !== false) kmap = tonicizeMap(melody, bars, key, minor0); // 7판: 곡 중간 조바꿈을 따로 정하지 않았으면 잠깐 조바꿈을 스스로
  const keyAt = s => { let kk = key, mi = minor0; for (const x of kmap) if (barStart(x.bar) <= s) { kk = x.key; mi = !!x.minor; } return kk + (mi ? 'm' : ''); };
  const segKey = SEG.map(([s]) => keyAt(s)); // 'C' · 'Cm'(= 가단조: 다장조 조표의 나란한 단조)
  const KK = id => KEYS[id.replace(/m$/, '')] || k0, isMi = id => /m$/.test(id), tonicOf = id => pc(KK(id).tonic + (isMi(id) ? 9 : 0));
  // 선율: 앞뒤 음(비화성음이 2도로 오가는지)
  const mel = melody.filter(n => n.p != null).slice().sort((a, b) => a.s - b.s);
  const nb = mel.map((n, i) => ({ n, pv: mel[i - 1], nx: mel[i + 1] }));
  // 가사 줄 끝(종지 자리): 줄마다 LINE칸 · 빈 줄은 간주
  const lines = opts.lines || [], LN = LINE;
  const lineOfSeg = i => BARMAP.list.length ? Math.floor(barOf(SEG[i][0]) / METER.lineBars) : Math.floor(SEG[i][0] / LN);
  const lineEndSeg = new Set(), linePenSeg = new Set();
  for (let i = 0; i < segs; i++) { const l = lineOfSeg(i); if (i === segs - 1 || lineOfSeg(i + 1) !== l) { lineEndSeg.add(i); if (i > 0) linePenSeg.add(i - 1); } }
  const melIn = l => melody.some(n => n.p != null && lineOf(n.s) === l); // 6판: 가사를 아직 안 쓴 줄도 선율이 있으면 노래하는 줄(종지 자리)
  const sung = l => lines.length ? !!(lines[l] && String(lines[l].text || '').trim()) || (E6 && melIn(l)) : true;
  const stanzaEnd = l => !lines.length ? (l % 4 === 3) : (!sung(l + 1) || (lines[l + 1] && !!lines[l + 1].chorus !== !!(lines[l] && lines[l].chorus)) || l === lines.length - 1);
  const posInStanza = l => { let p = 0; for (let x = l - 1; x >= 0 && sung(x) && !stanzaEnd(x); x--) p++; return p; };
  // 선율 맞춤: 화음음 + / 비화성음은 경과·이웃(약박·2도)이면 가볍게, 센박 비화성음·반음계 음은 무겁게
  const fit = (ch, i, kk) => {
    const lk = KK(kk), tones = chordTones(ch, tonicOf(kk)), scale = MAJOR.map(x => pc(lk.tonic + x));
    if (isMi(kk)) scale.push(pc(lk.tonic + 8)); // 화성단음계 이끎음(가단조의 솔♯)도 조 안의 음
    const a = SEG[i][0], b = a + SEG[i][1];
    let sc = 0;
    for (const { n, pv, nx } of nb) {
      const ov = Math.min(b, n.s + n.d) - Math.max(a, n.s); if (ov <= 0) continue;
      const head = n.s >= a, mw = head ? metWeight(n.s) : 0, strong = head && n.s === a && (!flex || mw >= 1) ? 1.6 : mw >= .8 ? 1.15 : mw >= .55 ? HP.wk : .8; // 4/4: 셋째 박은 센박, 둘째·넷째 박은 여린 박
      const x = pc(n.p), chrom = !scale.includes(x);
      // 6판: 16분음표처럼 짧은 음은 덜, 앞뒤가 조 안의 음인 짧은 반음계 음(손이 미끄러진 음일 수 있다)은 반음계 화음을 끌지 않게
      const lone = E6 && chrom && n.d <= 3 && !(pv && !scale.includes(pc(pv.p))) && !(nx && !scale.includes(pc(nx.p)));
      const w = ov * strong * (E6 && n.d <= 2 ? HP.short : 1), structural = !E6 || n.d >= 4 || (head && n.s === a);
      const ti = tones.indexOf(x), Qi = (QUAL[ch.q] || QUAL['']).iv[ti], tens = ti > 0 && (Qi >= 12 || (Qi === 9 && ch.q !== 'dim7') || (Qi === 5 && /sus/.test(ch.q)) || (Qi === 2 && ch.q === 'sus2'));
      if (ti === 0) sc += 1.25 * w * (lone ? .5 : 1); else if (ti > 0) sc += (tens ? .6 : ti === 3 ? .85 : 1) * w * (chrom && structural && !lone ? 1.5 : lone ? .5 : 1);
      else {
        const step = q => q && Math.abs(q.p - n.p) <= 2 && Math.abs(q.p - n.p) > 0;
        const passing = step(pv) && step(nx), neigh = step(nx) || step(pv);
        const resolvesDown = nx && n.p - nx.p > 0 && n.p - nx.p <= 2 && tones.includes(pc(nx.p)); // 앞꾸밈음·걸림음
        const rub = tones.some(y => pc(x - y) === 1) && ov >= 4; // 화음음 바로 반음 위에서 1박 넘게 울리면(♭9) 부딪힌다
        const through = passing && Math.sign(n.p - pv.p) === Math.sign(nx.p - n.p); // 같은 방향으로 지나가는 경과음
        if (HP.xr && chrom && ov >= 3 && tones.some(y => Math.abs(pc(x - y + 6) - 6) === 1)) sc -= HP.xr * w; // 반음계 음이 화음음과 반음으로 맞서면(F♯ 위에 F 화음) 거짓 관계
        if (strong < 1.1 && n.d <= 4 && (passing || neigh)) sc -= (chrom ? .35 : .12) * w;
        else if (HP.thru && strong <= 1.15 && n.d <= 4 && through) sc -= (chrom ? .45 : .2) * w; // 셋째 박의 강세 경과음
        else if (strong >= 1.1 && resolvesDown && n.d <= 6) sc -= (chrom ? .55 : .3) * w + (rub && n.d > 4 ? HP.rub * w : 0);
        else sc -= (chrom && !lone ? 1.3 : .55) * w + (rub ? HP.rub * w : 0) + (strong >= 1.15 && n.d >= 4 ? HP.acc * w : 0);
      }
    }
    return sc / (BAR / 4) * HP.fit * (per === 4 ? 1.5 : 1);
  };
  const prior = ch => (ch.px ? .3 : 0) + (HP.gpen || GPEN)[ch.g] * (per === 4 ? .6 : 1) * (opts.simple ? 1.6 : 1) + (opts.simple && ch.c7 && ch.name !== 'V7' ? .3 : 0) + (ch.c7 ? (ch.name === 'V7' ? .05 : jazz ? .12 : ch.g ? .15 : .35) : 0) + (ch.q === 'aug' ? .4 : 0);
  // 가설(조마다 화음 묶음) — 뿌리는 원래 조 기준 r로 바꿔 둔다
  const cand = segKey.map(kk => { const t = tonicOf(kk); return (isMi(kk) ? poolM : pool0).map(d => ({ ...d, kk, R: pc(t + d.r - k0.tonic) })); });
  const sd = (ch, i) => opts.seed ? (((ch.r * 7 + ch.st * 3 + i * 13 + opts.seed * 5) % 9) * .04) : 0;
  const cad = (ch, i) => { // 종지 · 프레이즈 (단조는 i로 마치고, 같은으뜸음 장조 I(피카르디 3도)도 된다)
    let s = 0; const l = lineOfSeg(i), T0 = ch.mi ? 'i' : 'I';
    if (i === segs - 1) return ch.name === T0 ? 5 : ch.mi && ch.name === 'I' ? 3.6 : ch.name === 'Imaj7' || ch.ton ? (jazz || PR ? 5 : 3.8) : ch.fn === 'T' ? -1.5 : -3;
    if (i === segs - 2) s += ch.name === 'V7' ? 1.8 : ch.name === 'V' ? 1.4 : ch.fn === 'D' ? .6 : 0;
    if (i === segs - 3) s += ch.fn === 'S' ? .7 + (ch.g === 3 ? .35 : 0) : 0; // 마지막 종지 앞 버금딸림(나폴리·증6도 이 자리)
    if (lineEndSeg.has(i) && sung(l)) {
      if (stanzaEnd(l)) s += ch.name === T0 || ch.name === 'Imaj7' || ch.ton ? 2.2 : ch.fn === 'T' ? .4 : ch.fn === 'D' ? -.3 : -.8; // 정격 종지
      else if (posInStanza(l) % 2 === 0) s += ch.fn === 'D' && ch.r === 7 ? 1.3 : ch.name === T0 ? .5 : ch.fn === 'A' && ch.to === 7 ? .5 : 0; // 반종지(물음)
      else s += ch.name === T0 ? 1.3 : ch.name === (ch.mi ? 'VI' : 'vi') ? .4 : 0; // 답(정격·위종지)
    }
    if (linePenSeg.has(i) && sung(l) && stanzaEnd(l)) s += ch.fn === 'D' ? .9 : ch.fn === 'S' ? .2 : 0;
    return s;
  };
  // 거짓 관계(6판): 앞 화음과 같은 글자인데 올림·내림이 다르면(F♯ 다음 F♮) 벌점 — 화음 글자는 그 자리 조의 음 이름 자리로
  const spellOf = ch => { if (ch._sp) return ch._sp; const kid = ch.kk.replace(/m$/, ''), Q = QUAL[ch.q] || QUAL[''], li = (LETTERS.indexOf(kid[0]) + (isMi(ch.kk) ? 5 : 0) + ch.st) % 7, root = pc(tonicOf(ch.kk) + ch.r);
    return (ch._sp = Q.iv.map((iv, i) => { const L = (li + Q.ls[i]) % 7; return [L, ((pc(root + iv) - NAT[L]) % 12 + 18) % 12 - 6]; })); };
  const xrel = (a, b) => { if (!HP.xrel) return 0; const A = spellOf(a); let n = 0; spellOf(b).forEach(([L, al]) => { if (A.some(([L2, al2]) => L2 === L && al2 !== al)) n++; }); return n * HP.xrel; };
  // 바깥 성부 병행(7판): 화음이 바뀌는 자리에서 노래와 베이스(뿌리·자리바꿈 음)가 같은 쪽으로 움직여 다시 완전5도·8도가 되면 벌점
  const mAt = i => { let b = null; for (const n of melody) if (n.p != null && n.s <= SEG[i][0] && n.s + n.d > SEG[i][0]) b = n.p; return b; };
  const mTop = HP.par ? SEG.map((_, i) => mAt(i)) : [];
  const bassPc = ch => pc(tonicOf(ch.kk) + (ch.b != null ? ch.b : ch.r));
  const par = (a, b, i) => {
    if (!HP.par) return 0; const m0 = mTop[i - 1], m1 = mTop[i]; if (m0 == null || m1 == null || m0 === m1) return 0;
    const b0 = bassPc(a), b1 = bassPc(b); if (b0 === b1) return 0;
    const i0 = pc(m0 - b0), i1 = pc(m1 - b1); if (i0 !== i1 || (i0 !== 0 && i0 !== 7)) return 0;
    const bd = pc(b1 - b0) <= 6 ? 1 : -1; return Math.sign(m1 - m0) === bd ? HP.par : 0;
  };
  const lastBar0 = SEG.findIndex(([s]) => barOf(s) === barOf(SEG[segs - 1][0])); // 마지막 마디 첫 칸
  // 비터비
  let best = cand[0].map(ch => ({ s: fit(ch, 0, ch.kk) - prior(ch) + (isTon(ch) ? 3 - (ch.ton ? .3 : 0) : ch.fn === 'T' ? .3 : -1.2) + sd(ch, 0) + (PR ? (BIAS[ch.name] || 0) + prTpl(ch, 0) : 0), path: [ch] }));
  for (let i = 1; i < segs; i++) {
    best = cand[i].map(ch => {
      let top = null; const inst = (BIAS[ch.name] || 0) + sd(ch, i) - prior(ch) + prTpl(ch, i);
      for (const b of best) {
        const prev = b.path[b.path.length - 1];
        let tr;
        if (prev.kk === ch.kk) tr = progScore(prev, ch) + prTr(prev, ch);
        else { // 조가 바뀌는 자리: 앞 화음을 새 조로 읽어(피벗) 이어 본다
          const pr = pc(tonicOf(prev.kk) + prev.r - tonicOf(ch.kk)), piv = (isMi(ch.kk) ? DEG_MIN : DEG).find(d => d.r === pr && d.q === prev.q);
          tr = piv ? progScore(piv, ch) + (piv.g === 0 && prev.g === 0 ? .6 : 0) : .2;
        }
        const chg = prev.name !== ch.name || prev.kk !== ch.kk;
        let s = b.s + tr * (opts.flow || 1) / (per === 4 && i % perN ? 3 : 1) - (chg ? xrel(prev, ch) + par(prev, ch, i) : 0);
        if (HP.fin && chg && i >= lastBar0 && isTon(ch)) s += prev.fn === 'D' ? HP.fin : prev.fn === 'S' ? HP.fin * .3 : -HP.fin * .6; // 7판: 곡 끝 으뜸화음은 딸림에서
        const stay = prev.name === ch.name && prev.kk === ch.kk && per > 1 && i % perN;
        if (stay) s += flex ? HP.flex : per === 4 ? 1.1 : .8; // 마디 안에서 바꿈은 아껴서
        if (flex && !stay) s += i % perN ? Math.min(0, inst) : inst; // 나눠 쓰는 마디: 화음마다 붙는 덤·벌점은 새 화음이 나올 때 한 번만(마디 가운데서 바꾸는 덤은 없다)
        if (!top || s > top.s) top = { s, path: b.path };
      }
      const s = flex ? top.s + fit(ch, i, ch.kk) + cad(ch, i) : top.s + fit(ch, i, ch.kk) - prior(ch) + cad(ch, i) + (BIAS[ch.name] || 0) + sd(ch, i) + prTpl(ch, i);
      return { s, path: [...top.path, ch] };
    });
  }
  best.sort((a, b) => b.s - a.s);
  // 같은 화음이 이어지면 하나로(마디를 넘지 않게)
  const out = [];
  best[0].path.forEach((ch, i) => {
    const [s, segLen] = SEG[i], prev = out[out.length - 1];
    if (prev && prev.deg === ch.name && prev.k0 === ch.kk && barOf(prev.s) === barOf(s)) { prev.d += segLen; return; }
    const c = { s, d: segLen, r: ch.R, q: ch.q, deg: ch.name, g: ch.g, k0: ch.kk, ...(ch.mi ? { mi: 1 } : {}) };
    if (ch.b != null) c.b = pc(tonicOf(ch.kk) + ch.b - k0.tonic);
    out.push(c);
  });
  bassLine(out, melody, k0, !!HP.par, PR);
  out.forEach(c => { const kid = c.k0.replace(/m$/, ''); if (kid !== key) c.k = kid; delete c.k0; c.name = chordName(c, key); });
  return out;
}
// 베이스 진행 다듬기: 뿌리 베이스가 크게 뛰면 첫자리바꿈으로 2도 진행(I – V6 – vi …) · 끝·종지 화음은 기본 자리
// 실용음악(v59): sus·add·6·9·13 같은 색채 화음은 자리바꿈하지 않는다(Gsus4/C 같은 엉뚱한 분수코드가 되지 않게) — 재즈·보사·네오소울·시티팝·블루스·가스펠은 뿌리 베이스, 나머지 실용음악 범위는 3화음만 자리바꿈
const COLOR_Q = /sus|add|^6$|^69$|^9$|maj9|m9|13|7b9|mMaj7|m6/;
const ROOT_BASS = new Set(['jazz', 'bossa', 'neo', 'city', 'blues', 'gospel']);
function bassLine(chs, melody, k0, e7 = false, pr = null) {
  const noInv = c => COLOR_Q.test(c.q) || (pr && (ROOT_BASS.has(pr.key) || !['', 'm'].includes(c.q)));
  const bp = c => pc(k0.tonic + (c.b != null ? c.b : c.r));
  if (e7) { // 7판: 노래가 두 화음 내리 뿌리(또는 5음)를 불러 베이스와 병행 8도·5도가 되면 뒤 화음을 첫자리바꿈으로(베이스가 3도로 비켜 간다)
    const top = s => { let b = null; for (const n of melody) if (n.p != null && n.s <= s && n.s + n.d > s) b = n.p; return b; };
    for (let i = 1; i < chs.length - 1; i++) {
      const a = chs[i - 1], c = chs[i]; if (c.b != null || c.g === 3 || /dim|it6|fr6|ger6|aug|sus/.test(c.q) || noInv(c)) continue;
      const m0 = top(a.s), m1 = top(c.s); if (m0 == null || m1 == null || m0 === m1) continue;
      const b0 = bp(a), b1 = bp(c), i0 = pc(m0 - b0), i1 = pc(m1 - b1); if (b0 === b1 || i0 !== i1 || (i0 !== 0 && i0 !== 7)) continue;
      if (Math.sign(m1 - m0) !== (pc(b1 - b0) <= 6 ? 1 : -1)) continue;
      const iv = (QUAL[c.q] || QUAL['']).iv, third = pc(k0.tonic + c.r + iv[1]), d3 = Math.min(pc(third - b0), pc(b0 - third));
      if (d3 <= 4 && pc(m1) !== third) c.b = pc(c.r + iv[1]);
    }
  }
  for (let i = 1; i < chs.length - 1; i++) {
    const c = chs[i]; if (c.b != null || c.g === 3 || /dim7|it6|fr6|ger6|aug/.test(c.q) || noInv(c)) continue;
    const a = chs[i - 1], z = chs[i + 1], pa = bp(a), pz = bp(z);
    const iv = (QUAL[c.q] || QUAL['']).iv, third = pc(k0.tonic + c.r + iv[1]);
    const d = (x, y) => Math.min(pc(x - y), pc(y - x));
    const rootMove = d(pa, pc(k0.tonic + c.r)) + d(pc(k0.tonic + c.r), pz), thirdMove = d(pa, third) + d(third, pz);
    const top = melody.find(n => n.p != null && n.s <= c.s && n.s + n.d > c.s);
    if (top && pc(top.p) === third) continue; // 바깥 성부 8도 겹침은 피한다
    if (thirdMove <= 3 && rootMove >= thirdMove + 4 && c.d <= BAR) c.b = pc(c.r + iv[1]);
  }
}
// 화음 → 실제 음(성부)
function near(pcx, around) { return around - 6 + pc(pcx - (around - 6)); }
export function voicing(ch, tonic, center = 64, size = 3) {
  const t = chordTones(ch, tonic), root = near(t[0], center - 4);
  const v = [root, ...t.slice(1).map(x => root + pc(x - t[0]))];
  if (size === 4 && v.length < 4) v.push(root + 12);
  return v;
}

// ── 자동 편곡 ──
export const GENRES = { pop: '밴드 팝', ballad: '발라드', rock: '록', acoustic: '어쿠스틱', dance: '댄스', hiphop: '힙합', orch: '오케스트라',
  // v51: 장르 12가지 더 — 저마다 가까운 바탕 장르(GENRE_BASE)의 짜임을 쓰고, 드럼 그루브·베이스·반주 리듬·화음 색은 따로
  kids: '동요', march: '행진곡', trot: '트로트', citypop: '시티팝', funk: '펑크', jazz: '재즈 스윙', bossa: '보사노바', reggae: '레게', country: '컨트리', lofi: '로파이', rnb: '알앤비(R&B)', cinema: '영화음악' };
export const GENRE_BASE = { kids: 'acoustic', march: 'orch', trot: 'pop', citypop: 'pop', funk: 'dance', jazz: 'ballad', bossa: 'acoustic', reggae: 'pop', country: 'acoustic', lofi: 'hiphop', rnb: 'hiphop', cinema: 'orch' };
export const baseGenre = g => GENRE_BASE[g] || (GENRES[g] ? g : 'pop');
export const MOODS = { bright: '밝게', calm: '잔잔하게', power: '힘차게', excited: '신나게', cute: '귀엽게', warm: '따뜻하게', sad: '슬프게', dreamy: '몽환적으로', grand: '웅장하게' };
export const MOOD_BASE = { excited: 'power', cute: 'bright', warm: 'calm', sad: 'calm', dreamy: 'calm', grand: 'power' };
export const baseMood = m => MOOD_BASE[m] || (MOODS[m] ? m : 'bright');
// 화음 색(v51): 장르·분위기마다 즐겨 쓰는 화음 — 노래 음이 허락할 때만 기울어진다(비터비의 덤)
const JAZZY = new Set(['jazz', 'citypop', 'rnb', 'lofi', 'bossa']); // 7화음을 기본으로
const SIMPLE = new Set(['kids', 'march', 'country', 'trot']); // 으뜸·버금딸림·딸림 중심 — 반음계 화음은 아껴서
const STYLE_BIAS = {
  jazz: { ii7: .7, V7: .5, Imaj7: .5, vi7: .3, 'V7/V': .3, 'V7/ii': .3 }, citypop: { IVmaj7: .7, iii7: .5, vi7: .4, ii7: .4, Imaj7: .4 }, rnb: { ii7: .5, IVmaj7: .5, vi7: .5, iii7: .3 },
  lofi: { ii7: .5, Imaj7: .5, IVmaj7: .5, vi7: .4 }, bossa: { ii7: .6, Imaj7: .5, V7: .3, 'V7/ii': .3 }, kids: { I: .4, IV: .4, V: .5, V7: .3 }, march: { I: .4, IV: .3, V: .5, V7: .4, 'V/V': .2 },
  country: { I: .4, IV: .5, V: .4 }, trot: { vi: .5, ii: .3, V7: .5, iv: .3, 'V7/vi': .3 }, funk: { V7: .3, ii7: .3, 'V7/IV': .3 }, reggae: { I: .3, IV: .4, V: .2, vi: .2 }, cinema: { '♭VI': .4, '♭VII': .4, iv: .3, vi: .3 },
};
const MOOD_BIAS = { sad: { vi: 1.2, ii: .6, iii: .6, iv: .9, vi7: .5, I: -.5 }, warm: { Imaj7: 1.1, IVmaj7: 1.1, vi7: .6, ii7: .4 }, dreamy: { IVmaj7: 1.3, Imaj7: 1.1, iii7: .7, '♭VII': .6, vi7: .5 },
  grand: { '♭VI': 1.1, '♭VII': 1.1, iv: .5, IV: .4, V: .4 }, cute: { I: .5, IV: .5, V: .5, 'V/V': .4 }, excited: { IV: .5, V: .5, 'V/V': .5, 'V7/vi': .3 } };
export const INSTS = {
  drums: { name: '드럼', clef: 'perc', gm: 0, drum: true },
  guitar: { name: '기타', clef: 'treble', gm: 29 },
  bass: { name: '베이스기타', clef: 'bass', gm: 33 },
  keys: { name: '키보드', clef: 'treble', gm: 4 },
  strings: { name: '스트링', clef: 'treble', gm: 48 },
  flute: { name: '플루트', clef: 'treble', gm: 73 },
  brass: { name: '관악기', clef: 'treble', gm: 61 },
};
export const INST_ORDER = ['flute', 'brass', 'guitar', 'keys', 'strings', 'bass', 'drums'];

const DRUM = { kick: 36, snare: 38, hat: 42, crash: 49, ride: 51, tom: 45 }; // v51: 재즈 라이드
export { DRUM };

// 4/4가 아닌 박자의 드럼: 묶음 첫 박 큰북(번갈아 작은북) · 홑박자 묶음 안 나머지 박은 작은북(왈츠 '쿵짝짝') · 하이햇 8분/박
function drumBarX(genre, mood, bar, last, chorus, first) {
  const o = bar * BAR, hits = [], add = (k, u) => hits.push({ k, s: o + u, d: 2 });
  if (last) { add('crash', 0); add('kick', 0); return hits; }
  const soft = mood === 'calm' || genre === 'ballad' || genre === 'acoustic' || genre === 'orch', busy = mood === 'power' || genre === 'rock';
  if (first || (chorus && bar % 2 === 0 && !soft)) add('crash', 0);
  const gs = groupStarts(), bs = beatStarts();
  gs.forEach((g, i) => {
    const multi = METER.groups[i] > METER.beats[0] && METER.kind !== 'compound' || (METER.kind === 'compound' && METER.groups[i] > 6);
    add(i % 2 && !multi ? 'snare' : 'kick', g);
    if (multi) bs.filter(b => b > g && b < g + METER.groups[i]).forEach(b => { if (!soft || METER.key === '3/4') add('snare', b); });
  });
  if (!gs.slice(1).length && METER.kind === 'compound') add('snare', 6);
  for (let u = 0; u < BAR; u += soft ? (METER.d === 8 ? 2 : 4) : 2) if (!(u === 0 && hits.some(h => h.k === 'crash'))) add('hat', u);
  if (busy && chorus) add('snare', BAR - 2);
  return hits;
}
function drumBar(genre, mood, bar, last, chorus, first, style = genre, n = 0) {
  if (!is44()) return drumBarX(genre, mood, bar, last, chorus, first);
  const o = bar * BAR, hits = [];
  const add = (k, u) => hits.push({ k, s: o + u, d: 2 });
  if (last) { add('crash', 0); add('kick', 0); return hits; }
  const busy = mood === 'power' || genre === 'rock';
  const soft = mood === 'calm' || genre === 'ballad' || genre === 'acoustic' || genre === 'orch';
  if (first || (chorus && bar % 2 === 0 && !soft)) add('crash', 0);
  // v51: 장르마다 그루브(n: 곡 안에서 몇째 마디 — 2마디 무늬용)
  const crash0 = () => hits.some(h => h.k === 'crash'), hat = (us, k = 'hat') => us.forEach(u => { if (!(u === 0 && crash0())) add(k, u); });
  const G = {
    funk: () => { hat([...Array(16).keys()]); [0, 3, 6, 10].forEach(u => add('kick', u)); add('snare', 4); add('snare', 12); if (chorus) add('snare', 15); }, // 16분 하이햇 · 엇갈린 큰북
    jazz: () => { hat([0, 4, 6, 8, 12, 14], 'ride'); add('hat', 4); add('hat', 12); add('kick', 0); if (chorus) add('snare', 14); }, // 스윙 라이드(딩 딩-가 딩) · 2·4박 하이햇 페달
    bossa: () => { hat([0, 2, 4, 6, 8, 10, 12, 14]); [0, 6, 8, 14].forEach(u => add('kick', u)); (n % 2 ? [4, 8] : [0, 6, 12]).forEach(u => add('snare', u)); }, // 보사노바 큰북 · 림 클라베(2마디 무늬)
    reggae: () => { hat([0, 2, 4, 6, 8, 10, 12, 14]); add('kick', 8); add('snare', 8); }, // 원 드롭: 셋째 박에 큰북·작은북 함께
    country: () => { hat([0, 2, 4, 6, 8, 10, 12, 14]); add('kick', 0); add('kick', 8); add('snare', 4); add('snare', 12); }, // 투 비트
    trot: () => { hat([0, 2, 4, 6, 8, 10, 12, 14]); add('kick', 0); add('kick', 8); add('snare', 4); add('snare', 12); if (chorus) add('snare', 14); }, // 쿵짝 쿵짝
    march: () => { add('kick', 0); add('kick', 8); [4, 6, 12, 14].forEach(u => add('snare', u)); if (chorus && n % 2 === 0 && !crash0()) add('crash', 0); }, // 행진: 큰북 1·3박, 작은북 따다닥
    kids: () => { hat([0, 4, 8, 12]); add('kick', 0); add('kick', 8); add('snare', 4); add('snare', 12); }, // 가볍게 4분음표
    lofi: () => { hat([0, 2, 4, 6, 8, 10, 12]); add('kick', 0); add('kick', 10); add('snare', 4); add('snare', 12); }, // 느긋한 붐뱁
    rnb: () => { hat(chorus ? [...Array(16).keys()] : [0, 2, 4, 6, 8, 10, 12, 14]); [0, 3, 10].forEach(u => add('kick', u)); add('snare', 4); add('snare', 12); },
    citypop: () => { hat(chorus ? [...Array(16).keys()] : [0, 2, 4, 6, 8, 10, 12, 14]); [0, 6, 8].forEach(u => add('kick', u)); add('snare', 4); add('snare', 12); },
  };
  if (G[style]) { G[style](); return hits; }
  if (genre === 'dance') { // 네 박 모두 큰북(포 온 더 플로어), 엇박 하이햇
    [0, 4, 8, 12].forEach(u => add('kick', u)); add('snare', 4); add('snare', 12);
    [2, 6, 10, 14].forEach(u => add('hat', u));
    if (chorus || mood === 'power') [0, 4, 8, 12].forEach(u => { if (!(u === 0 && hits.some(h => h.k === 'crash'))) add('hat', u); });
    return hits;
  }
  if (genre === 'hiphop') { // 붐뱁: 큰북 엇갈림, 작은북 2·4박, 8분 하이햇
    for (let u = 0; u < 16; u += 2) if (!(u === 0 && hits.some(h => h.k === 'crash'))) add('hat', u);
    [0, 7, 10].forEach(u => add('kick', u)); add('snare', 4); add('snare', 12);
    if (mood === 'power') add('kick', 14);
    return hits;
  }
  if (soft) {
    for (let u = 0; u < 16; u += 4) if (!(first && u === 0)) add('hat', u);
    add('kick', 0); add('kick', 10); add('snare', 12);
    if (genre !== 'acoustic') add('snare', 4);
  } else if (busy) {
    for (let u = 0; u < 16; u += 2) if (!(u === 0 && hits.some(h => h.k === 'crash'))) add('hat', u);
    [0, 6, 8, 10].forEach(u => add('kick', u)); add('snare', 4); add('snare', 12);
    if (chorus) add('snare', 14);
  } else {
    for (let u = 0; u < 16; u += 2) if (!(u === 0 && hits.some(h => h.k === 'crash'))) add('hat', u);
    add('kick', 0); add('kick', 6); add('kick', 8); add('snare', 4); add('snare', 12);
  }
  return hits;
}

export function arrange(melody, lines, key, settings0, variant = 0, fixed = null) {
  const settings = { ...settings0, style: settings0.style || settings0.genre || 'pop', moodX: settings0.moodX || settings0.mood || 'bright' };
  settings.genre = baseGenre(settings.style); settings.mood = baseMood(settings.moodX); // v51: 새 장르·분위기는 바탕 장르·분위기의 짜임 + 저마다의 그루브·화음 색
  const bars = Math.max(lines.length * METER.lineBars, barOf(Math.max(0, ...melody.map(n => n.s + n.d)) - 1) + 1, 2);
  if (!ORCH) return arrangeOld(melody, lines, key, settings, variant, fixed, bars);
  const r = arrangeOld(melody, lines, key, { ...settings, inst: ['drums', 'bass'] }, variant, fixed, bars); // 화음 진행과 드럼·베이스 리듬 틀
  const ly = layoutOf(melody, lines, r.chords, settings.intro ?? 2, bars);
  const chorusBar = b => !!(lines[Math.floor(b / METER.lineBars)] && lines[Math.floor(b / METER.lineBars)].chorus);
  const ens = settings.ens || ensFromInst(settings.inst);
  const pick = id => (r.parts.find(p => p.inst === id) || {}).notes;
  const parts = ORCH.orchestrate({ melody, chords: ly.chords, key, bars, start: ly.start, end: ly.end, intro: ly.intro, sections: ly.sections, lead: ly.lead, genre: settings.genre || 'pop', mood: settings.mood || 'bright', ens, chorusBar, old: { drums: pick('drums'), bass: pick('bass') }, vl: (settings.eng || 1) >= 3, eng: settings.eng || 1, style: settings.style, moodX: settings.moodX });
  return { chords: ly.chords, parts, bars, intro: ly.intro, sections: ly.sections };
}
// 곡의 틀: 전주(후렴 첫 두 마디를 악기로) · 마디 구간(Intro/Verse/Chorus) · 악보 처음과 끝
export function layoutOf(melody, lines, chords, intro, bars) {
  const P = METER.pickup;
  intro = Math.max(0, Math.min(4, intro | 0));
  const melEnd = Math.max(0, ...melody.map(n => n.s + n.d));
  const E0 = barStart(bars), out = { intro, start: intro ? -intro * BAR : -P, end: E0 - (intro || melEnd > E0 - P ? 0 : P), sections: [], lead: [], chords: chords.filter(c => c.s >= 0) };
  if (intro) {
    const ci = lines.findIndex(l => l.chorus), hs = barStart((ci >= 0 ? ci : 0) * METER.lineBars), len = intro * BAR, sh = -len - hs;
    const hook = chords.filter(c => c.s >= hs && c.s < hs + len);
    out.chords = [...hook.map(c => ({ ...c, s: c.s + sh, d: Math.min(c.d, hs + len - c.s) })), ...out.chords];
    if (!hook.length) for (let b = 0; b < intro; b++) out.chords.unshift({ ...(chords[0] || { r: 0, q: '', name: 'C' }), s: -len + b * BAR, d: BAR });
    out.chords.sort((a, b) => a.s - b.s);
    out.lead = melody.filter(n => n.p != null && n.s >= hs && n.s < hs + len).map(n => ({ p: n.p, s: n.s + sh, d: Math.min(n.d, hs + len - n.s) }))
      .map(n => ({ ...n, d: Math.min(n.d, -P - n.s) })).filter(n => n.d > 0); // 노래 여린내기와 겹치지 않게
    out.sections.push({ bar: -intro, s: -len, name: 'Intro' });
  }
  const seen = {};
  let prev = null;
  // 가사도 노래 음도 없는 줄 = 악기만 나오는 간주·후주
  const LBE = lineBounds(melody, lines), empty = li => !syllables(lines[li].text).length && !melody.some(n => n.p != null && n.s >= LBE[li] && n.s < LBE[li + 1]);
  lines.forEach((l, li) => {
    const nm = empty(li) && li > 0 ? (lines.slice(li).every((_, k) => empty(li + k)) ? 'Outro' : 'Interlude') : l.chorus ? 'Chorus' : 'Verse';
    if (nm === prev) return;
    prev = nm; seen[nm] = (seen[nm] || 0) + 1;
    out.sections.push({ bar: li * METER.lineBars, s: barStart(li * METER.lineBars), name: seen[nm] > 1 ? `${nm} ${seen[nm]}` : nm });
  });
  return out;
}
// 편성 엔진(orch.js)은 순환 참조를 피해 나중에 끼운다
let ORCH = null;
export function useOrchestrator(o) { ORCH = o; }
export function ensFromInst(inst = ['drums', 'bass', 'keys', 'guitar']) {
  return { vocal: 4, keys: inst.includes('keys') ? 1 : 0, guitar: inst.includes('guitar') ? 1 : 0, bass: inst.includes('bass') ? 1 : 0, drums: inst.includes('drums') ? 1 : 0, flute: inst.includes('flute') ? 1 : 0, strings: inst.includes('strings') ? 3 : 0, trombone: inst.includes('brass') ? 2 : 0 };
}
// 3판(v43): 화음이 바뀌는 자리에서 노래와 베이스(근음)가 병행 8도·5도면 그 화음을 첫 자리바꿈(3음 베이스)으로 —
//  학생이 고른 화음·이미 자리바꿈한 화음·첫·끝 화음은 그대로, 노래가 그 3음이면(3음 겹침) 바꾸지 않고, 바꾼 뒤 다음 화음과 새로 병행이 생겨도 그대로 둔다
function invertForMelody(chords, mAt, lowOf, par, key, keep) {
  const out = chords.map(c => ({ ...c })), T = (KEYS[key] || KEYS.C).tonic;
  const dia = x => MAJOR.includes(pc(x)), bad = (x, y) => { const d = pc(y - x), dd = Math.min(d, 12 - d); return dd === 6 || (dd === 3 && (!dia(x) || !dia(y))); }; // 베이스가 셋온음·증2도(조 밖의 음과 3반음)로 뛰는 것
  const can = (c, mel) => c.s > 0 && !keep.has(c.s) && c.b == null && ['', 'm', '7', 'maj7', 'm7'].includes(c.q) && !(mel && pc(mel.p - T) === pc(c.r + (QUAL[c.q] || QUAL['']).iv[1])); // 노래가 그 3음이면 3음을 겹치지 않게 그대로
  const inv1 = c => ({ ...c, b: pc(c.r + (QUAL[c.q] || QUAL['']).iv[1]) });
  const pairOk = (x, y, m0, m1) => !(m1 && m1.s === y.s && par(m0, lowOf(x), m1, lowOf(y))) && !bad(bassOf(x, T) - T, bassOf(y, T) - T); // x→y 사이 병행·나쁜 뜀이 없나
  for (let i = 1; i < out.length - 1; i++) {
    const a = out[i - 1], c = out[i], nx = out[i + 1];
    const m0 = mAt(c.s - 1), m1 = mAt(c.s);
    if (!m1 || m1.s !== c.s || !par(m0, lowOf(a), m1, lowOf(c))) continue;
    const mN = mAt(nx.s), mA0 = i >= 2 ? mAt(a.s - 1) : null, mA = mAt(a.s);
    // ① 이 화음을 첫 자리바꿈으로 ② 안 되면 앞 화음을 첫 자리바꿈으로(예: IV→V에 노래 1→2 — IV6→V)
    if (can(c, m1)) { const x = inv1(c); if (pairOk(a, x, m0, m1) && pairOk(x, nx, m1, mN)) { out[i] = makeChord(x.r, x.q, x.s, x.d, key, x); continue; } }
    if (can(a, mA) && (i < 2 || true)) { const x = inv1(a); if (pairOk(x, c, m0, m1) && (i < 2 || pairOk(out[i - 2], x, mA0, mA))) out[i - 1] = makeChord(x.r, x.q, x.s, x.d, key, x); }
  }
  return out;
}
// 5판(v45): 종지 6/4 — 4마디 프레이즈 끝(또는 곡 끝)의 정격 종지에서 으뜸화음 앞 마디를 'I6/4 → V'로(베이스는 솔 그대로, 위 성부가 6→5 · 4→3으로 내려앉는다)
//  ① 딸림이 한 마디를 다 차지하고 앞 반에 노래가 으뜸화음음(도·미로 시작)이면 앞 반을 I6/4로(예: G7 → C/G G7)
//  ② 반 마디씩 '으뜸 쪽 화음(I · Imaj7 · I6 · iii) → V'면 그 앞 화음을 I6/4로(예: Em7 G | C → C/G G | C)
//  ③ 으뜸화음이 한 마디를 다 차지하는데 뒤 반 노래가 시·레(딸림화음에만 있는 음)로 한 박 넘게 머물면 I6/4 → V(7)로 나눈다(예: Cmaj7 | C에 노래 도-시- | 도)
//  노래가 앞 반은 으뜸화음음(도·미·솔), 뒤 반은 딸림화음음(솔·시·레·파)일 때만 · 학생이 고른 화음과 4/4가 아닌 곡은 그대로
function cadential64(chords, mAt, melody, key, keep) {
  if (!is44()) return chords;
  const out = [], T = (KEYS[key] || KEYS.C).tonic, PH = Math.max(4, METER.lineBars * 2), h = BAR / 2;
  const ltOf = c => pc((KEYS[c.k || key] || KEYS.C).tonic + (c.mi ? 9 : 0)); // 그 자리 조의 으뜸음(실제 음)
  const deg = c => pc(T + c.r - ltOf(c)), tonQ = c => (c.mi ? 'm' : ''), same = (x, y) => (x.k || '') === (y.k || '') && !!x.mi === !!y.mi;
  const inSet = (a, b, set, lt) => melody.every(n => n.p == null || n.d < 2 || n.s >= b || n.s + n.d <= a || set.includes(pc(n.p - lt)));
  const has = (a, b, set, lt) => melody.some(n => n.p != null && Math.min(n.s + n.d, b) - Math.max(n.s, a) >= 4 && set.includes(pc(n.p - lt)));
  const isV = c => c && deg(c) === 7 && (c.q === '' || c.q === '7');
  const isI = c => c && c.b == null && deg(c) === 0 && c.q === tonQ(c);
  const tonLike = c => c && ((deg(c) === 0 && (c.mi ? ['m'] : ['', 'maj7']).includes(c.q)) || (!c.mi && deg(c) === 4 && ['m', 'm7'].includes(c.q) && c.b == null) || (c.mi && deg(c) === 3 && c.q === '' && c.b != null && pc(c.b - c.r) === 4)); // 단조 III6(C/E — 베이스가 이미 딸림음)
  const isVii = c => c && deg(c) === 11 && ['dim', 'm7b5', 'dim7'].includes(c.q); // vii°(딸림7의 뿌리 뺀 꼴)
  const cad = (c, nx, j) => nx && isI(nx) && same(c, nx) && nx.s === c.s + BAR && (j === chords.length - 1 || (barOf(nx.s) + 1) % PH === 0)
    && (() => { const mE = mAt(nx.s); return !mE || mE.s !== nx.s || mE.d >= 8; })(); // 프레이즈 끝: 으뜸화음에서 노래가 반 마디 넘게 머문다(또는 쉰다)
  const i64 = (I, Vr, s) => makeChord(I.r, I.q === 'maj7' ? '' : I.q, s, h, key, { b: Vr, k: I.k, mi: I.mi });
  const vOf = (V, s) => makeChord(V.r, V.q, s, h, key, { k: V.k, mi: V.mi, deg: V.deg }); // 뿌리 자리 V(베이스 솔 그대로)
  for (let i = 0; i < chords.length; i++) {
    const c = chords[i];
    if (!(c.s > 0 && c.s === barStart(barOf(c.s)) && !keep.has(c.s) && i > 0)) { out.push(c); continue; }
    const lt = ltOf(c), third = c.mi ? 3 : 4, Is = [0, third, 7], Vs = [7, 11, 2, 5];
    // ①
    const two = isV(c) && c.b == null && isV(chords[i + 1]) && same(c, chords[i + 1]) && c.d === h ? 1 : 0, c2 = chords[i + two], pv = chords[i - 1];
    if (isV(c) && c.b == null && (two ? c.d + c2.d : c.d) === BAR && cad(c, chords[i + two + 1], i + two + 1) && !(same(pv, c) && deg(pv) === 0)) {
      const m0 = mAt(c.s), I = chords[i + two + 1];
      if (m0 && m0.s === c.s && [0, third].includes(pc(m0.p - lt)) && inSet(c.s, c.s + h, Is, lt) && inSet(c.s + h, c.s + BAR, Vs, lt)) {
        out.push(i64(I, c.r, c.s)); out.push(two ? c2 : makeChord(c.r, c.q, c.s + h, h, key, c)); i += two; continue;
      }
    }
    // ②
    const V = chords[i + 1], I2 = chords[i + 2];
    if (tonLike(c) && c.d === h && (isV(V) || isVii(V)) && same(c, V) && V.d === h && cad(c, I2, i + 2) && inSet(c.s, c.s + h, Is, lt) && inSet(c.s + h, c.s + BAR, Vs, lt) && !keep.has(V.s)) {
      const Vr = pc(I2.r + 7), V2 = isVii(V) ? makeChord(Vr, '7', V.s, h, key, { k: V.k, mi: V.mi }) : V.b == null ? V : vOf(V, V.s);
      out.push(i64(I2, Vr, c.s)); out.push(V2); i += 1; continue;
    }
    // ③
    const I3 = chords[i + 1];
    if (tonLike(c) && deg(c) === 0 && c.d === BAR && cad(c, I3, i + 1) && inSet(c.s, c.s + h, Is, lt) && inSet(c.s + h, c.s + BAR, Vs, lt) && has(c.s + h, c.s + BAR, [11, 2], lt)) {
      const Vr = pc(c.r + 7), q7 = has(c.s + h, c.s + BAR, [5], lt) ? '7' : '';
      out.push(i64(I3, Vr, c.s)); out.push(makeChord(Vr, q7, c.s + h, h, key, { k: c.k, mi: c.mi })); continue;
    }
    out.push(c);
  }
  return out;
}
function arrangeOld(melody, lines, key, settings, variant, fixed, bars) {
  const k = KEYS[key] || KEYS.C;
  const { inst = ['drums', 'bass', 'keys', 'guitar'] } = settings, style = settings.style || settings.genre || 'pop', moodX = settings.moodX || settings.mood || 'bright';
  const genre = baseGenre(style), mood = baseMood(moodX);
  const pools = (settings.eng || 1) >= 6 ? [['I', 'ii', 'IV', 'V', 'vi'], ['I', 'ii', 'iii', 'IV', 'V', 'vi'], ['I', 'ii', 'IV', 'V', 'vi']] // 6판: 기본 코드에도 ii — 빠지면 ii 자리에 반음계 화음(ii°·V/ii)이 억지로 들어왔다
    : [['I', 'IV', 'V', 'vi'], ['I', 'ii', 'iii', 'IV', 'V', 'vi'], ['I', 'ii', 'IV', 'V', 'vi']];
  const biases = [{ I: .3, IV: .3, V: .3 }, { vi: 1.6, ii: 1.3, iii: 1.1, I: -.4 }, { IV: .4, vi: .5 }];
  const eng = settings.eng || 1; // 2판부터: '편곡마다 다르게'의 A·B는 마디마다 1개를 바탕으로 필요한 마디만 반씩 나눈다
  const per = settings.perBar && settings.perBar !== 'auto' ? +settings.perBar : variant === 2 ? 2 : eng >= 2 ? 'flex' : 1;
  const bias = { ...biases[variant % 3] }; [STYLE_BIAS[style], MOOD_BIAS[moodX]].forEach(b => Object.entries(b || {}).forEach(([k2, v2]) => { bias[k2] = (bias[k2] || 0) + v2; }));
  let chords = harmonize(melody, bars, key, { pool: pools[variant % 3], range: settings.range || 'all', perBar: per, seed: variant + 1, flow: variant === 1 ? .6 : 1.1, bias, lines, genre: JAZZY.has(style) ? 'jazz' : genre, simple: SIMPLE.has(style), keys: settings.keys, eng });
  if (fixed && fixed.length) { // 학생이 고른 코드로 바꾸기(나누고 합친 자리 그대로) — 고르지 않은 자리만 새로 붙인 화음으로 채운다
    const fx = fixed.filter(f => f.s >= 0 && f.s < barStart(bars)).map(f => makeChord(f.r, f.q, f.s, Math.min(f.d, barStart(bars) - f.s), key, f));
    const cover = (a, b) => fx.some(f => f.s < b && a < f.s + f.d);
    chords = [...fx, ...chords.filter(c => !cover(c.s, c.s + c.d))].sort((a, b) => a.s - b.s);
  }
  // 3판(v43): 노래와 베이스가 같은 방향으로 8도·5도를 이어 가지 않게(바깥 성부 진행)
  const mAt = s => { let r = null; for (const n of melody) if (n.p != null && n.s <= s && s < n.s + n.d) r = n; return r; };
  const lowOf = c => 28 + pc(bassOf(c, k.tonic) - 4); // 베이스기타가 치는 근음(E1~D♯2)
  const parMB = (m0, b0, m1, b1) => { if (!m0 || !m1 || m0 === m1) return false; const i0 = pc(m0.p - b0), i1 = pc(m1.p - b1), dm = m1.p - m0.p, db = b1 - b0; return i0 === i1 && (i0 === 0 || i0 === 7) && dm !== 0 && db !== 0 && Math.sign(dm) === Math.sign(db); };
  if (eng >= 3) chords = invertForMelody(chords, mAt, lowOf, parMB, key, new Set((fixed || []).map(f => f.s)));
  if (eng >= 5) chords = cadential64(chords, mAt, melody, key, new Set((fixed || []).map(f => f.s)));
  const chorusBar = b => lines[Math.floor(b / METER.lineBars)] && lines[Math.floor(b / METER.lineBars)].chorus;
  const four = is44(), GS = groupSplit, BT = beatStarts(), GT = groupStarts();
  // 화음 구간 [c.s, c.s+c.d) 안의 박 시작(마디 기준 자리) — [구간 안 자리, 박 길이, 묶음 첫 박인가]
  const beatsIn = c => { const o = []; for (let b = Math.floor(c.s / BAR) * BAR; b < c.s + c.d; b += BAR) BT.forEach((bs, i) => { const a = b + bs; if (a >= c.s && a < c.s + c.d) o.push([a - c.s, Math.min(METER.beats[i], c.s + c.d - a), GT.includes(bs)]); }); return o; };
  const chordAt = u => chords.find(c => u >= c.s && u < c.s + c.d) || chords[chords.length - 1];
  const parts = [];
  const mk = (id, notes) => parts.push({ id, name: INSTS[id].name, inst: id, clef: INSTS[id].clef, notes });

  for (const id of INST_ORDER) {
    if (!inst.includes(id)) continue;
    const notes = [];
    if (id === 'drums') {
      for (let b = 0; b < bars; b++) { const a = barStart(b), L = barLen(b); useMeter(meterAtBar(b), () => drumBar(genre, mood, 0, b === bars - 1, chorusBar(b), b === 0, style, b)).forEach(h => { if (h.s < L) notes.push({ p: DRUM[h.k], k: h.k, s: a + h.s, d: h.d }); }); }
      // 같은 자리 묶기 → 화음, 길이는 다음 타격까지
      const by = new Map();
      notes.forEach(n => { if (!by.has(n.s)) by.set(n.s, []); by.get(n.s).push(n.k); });
      const ss = [...by.keys()].sort((a, b) => a - b);
      const grouped = ss.map((s, i) => ({ s, d: Math.min((ss[i + 1] ?? barStart(bars)) - s, 4), p: DRUM[by.get(s)[0]], kit: [...new Set(by.get(s))] }));
      mk(id, grouped); continue;
    }
    let prevLow = null, prevS = null; // 6판: 베이스 근음은 앞 근음과 가까운 옥타브(예전: E1~D♯2 칸에 고정이라 D♯2→E1처럼 뛰었다)
    const melTop = s => { let b = null; for (const n of melody) if (n.p != null && n.s <= s && n.s + n.d > s) b = n.p; return b; };
    for (const c of chords) {
      const b = barOf(c.s), lastBar = b === bars - 1;
      const ch = { r: c.r, q: c.q };
      const root = bassOf(c, k.tonic);
      if (id === 'bass') {
        const R = 36 + pc(root - 0); const r = R < 40 ? R + 12 : R; let low = r - 12 >= 28 ? r - 12 : r;
        if (eng >= 6) { if (prevLow != null) { let best = null; for (let p = 28; p <= 43; p++) if (pc(p) === pc(root) && (best == null || Math.abs(p - prevLow) + Math.abs(p - 35) * .35 < Math.abs(best - prevLow) + Math.abs(best - 35) * .35)) best = p; if (best != null) low = best;
            if (eng >= 7 && prevS != null) { // 7판: 노래와 같은 쪽으로 움직여 다시 완전5도·8도가 되면 반대쪽 옥타브(반진행)
              const mA = melTop(prevS), mB = melTop(c.s);
              if (mA != null && mB != null && mA !== mB && low !== prevLow && pc(mA - prevLow) === pc(mB - low) && [0, 7].includes(pc(mB - low)) && Math.sign(mB - mA) === Math.sign(low - prevLow)) {
                const alt = low - 12 * Math.sign(low - prevLow); if (alt >= 28 && alt <= 45 && Math.abs(alt - prevLow) <= 9) low = alt;
              } } }
          prevLow = low; prevS = c.s; }
        const tt = chordTones(c, k.tonic), fpc = c.b != null && pc(c.b) !== pc(c.r) ? tt[0] : tt[2]; let fifth = low + (pc(fpc - low) || 7); // 5음(자리바꿈이면 뿌리)
        if (eng >= 3 && c.d >= 16 && four) { // 3판: 셋째 박 5음이 노래와 병행 8도·5도면 다른 화음음(3음·뿌리)으로, 그것도 걸리면 근음 그대로
          const s3 = c.s + 8, m3 = mAt(s3), m0 = mAt(c.s + 6) && mAt(c.s + 6).s === c.s + 6 ? mAt(c.s + 6) : mAt(c.s);
          if (m3 && m3.s === s3 && parMB(m0, low, m3, fifth)) fifth = [...tt.slice(0, 3).map(x => low + (pc(x - low) || 12)).filter(p => p !== fifth && p !== low + 12), low].find(p => !parMB(m0, low, m3, p)) ?? low;
        }
        if (lastBar) { notes.push({ p: low, s: c.s, d: c.d }); continue; }
        if (four) { // v51: 장르마다 베이스 무늬
          const at = arr => arr.forEach(([u, d, p]) => { if (u < c.d) notes.push({ p, s: c.s + u, d: Math.min(d, c.d - u) }); }), oct = low + 12 <= 52 ? low + 12 : low;
          if (style === 'jazz') { // 워킹 베이스: 박마다 · 마지막 박은 다음 뿌리로 반음 다가가기
            const nx = chords[chords.indexOf(c) + 1], third = low + (pc(chordTones(c, k.tonic)[1] - low) || 12);
            let nl = low; if (nx) { const nr = bassOf(nx, k.tonic); let best = null; for (let p = 28; p <= 45; p++) if (pc(p) === pc(nr) && (best == null || Math.abs(p - low) < Math.abs(best - low))) best = p; nl = best ?? low; }
            const appr = nl === low ? fifth : nl + (nl > low ? -1 : 1);
            at((c.d >= 16 ? [low, third, fifth, appr] : [low, appr]).map((p, j) => [j * 4, 4, p])); continue;
          }
          const PAT = { bossa: [[0, 6, low], [6, 2, fifth], [8, 6, fifth], [14, 2, low]], reggae: [[0, 6, low], [6, 2, oct], [10, 4, fifth]],
            country: [[0, 4, low], [8, 4, fifth]], trot: [[0, 4, low], [8, 4, fifth]], march: [[0, 4, low], [8, 4, fifth]], kids: [[0, 4, low], [8, 4, fifth]],
            funk: [[0, 2, low], [3, 1, low], [6, 2, oct], [10, 2, low], [12, 2, oct], [14, 2, fifth]], citypop: [[0, 4, low], [6, 2, oct], [8, 4, low], [14, 2, fifth]] }[style];
          if (PAT) { at(PAT); continue; }
        }
        if (genre === 'dance') { for (let u = 2; u < c.d; u += 4) notes.push({ p: u % 8 === 6 ? low + 12 : low, s: c.s + u, d: 2 }); continue; }
        if (genre === 'hiphop') { [[0, 6, low], [7, 3, low], [10, 4, fifth]].forEach(([u, d, p]) => { if (u < c.d) notes.push({ p, s: c.s + u, d: Math.min(d, c.d - u) }); }); continue; }
        if (genre === 'rock' || mood === 'power') for (let u = 0; u < c.d; u += 2) notes.push({ p: low, s: c.s + u, d: 2 });
        else if (!four) { // 묶음 첫 박마다 근음·5음(왈츠는 '쿵' 하나)
          GS(c.d).forEach(([u, d], i) => notes.push({ p: i % 2 ? fifth : low, s: c.s + u, d: genre === 'ballad' || genre === 'acoustic' || genre === 'orch' || mood === 'calm' ? d : Math.min(d, METER.beats[0]) }));
        } else if (genre === 'ballad' || genre === 'acoustic' || genre === 'orch' || mood === 'calm') {
          if (c.d >= 16) { notes.push({ p: low, s: c.s, d: 8 }); notes.push({ p: fifth, s: c.s + 8, d: 8 }); } else notes.push({ p: low, s: c.s, d: c.d });
        } else {
          const pat = c.d >= 16 ? [[0, 6, low], [6, 2, low], [8, 6, fifth], [14, 2, low]] : c.d >= 8 ? [[0, 6, low], [6, 2, low]] : [[0, c.d, low]];
          pat.forEach(([u, d, p]) => notes.push({ p, s: c.s + u, d }));
        }
      } else if (id === 'keys') {
        const v = voicing(ch, k.tonic, 62);
        if (lastBar) { notes.push({ p: v[0], s: c.s, d: c.d, chord: v }); continue; }
        if (genre === 'dance') { for (let u = 2; u < c.d; u += 4) notes.push({ p: v[0], s: c.s + u, d: 2, chord: v }); continue; }
        if (genre === 'hiphop') { notes.push({ p: v[0], s: c.s, d: Math.min(c.d, 12), chord: v }); continue; }
        if (genre === 'ballad' || genre === 'orch' || mood === 'calm') {
          const arp = [v[0] - 12, v[0], v[1], v[2], v[0] + 12, v[2], v[1], v[0]];
          for (let u = 0, i = 0; u < c.d; u += 2, i++) notes.push({ p: arp[i % arp.length], s: c.s + u, d: 2 });
        } else if (genre === 'rock') notes.push({ p: v[0], s: c.s, d: c.d, chord: v });
        else if (!four) { // '짝짝': 묶음 첫 박 말고 박마다(겹박자는 8분 둘째·셋째)
          const hits = []; beatsIn(c).forEach(([u, bl, g]) => { if (METER.beats.includes(6) && bl > 4) { [2, 4].forEach(x => { if (x < bl) hits.push([u + x, 2]); }); } else if (!g || METER.groups.length === BT.length) hits.push([u, bl]); });
          (hits.length ? hits : [[0, c.d]]).forEach(([u, d]) => notes.push({ p: v[0], s: c.s + u, d, chord: v }));
        } else {
          const pat = c.d >= 16 ? [[0, 6], [6, 2], [8, 6], [14, 2]] : [[0, 6], [6, 2]];
          pat.forEach(([u, d]) => notes.push({ p: v[0], s: c.s + u, d, chord: v }));
        }
      } else if (id === 'guitar') {
        const v = voicing(ch, k.tonic, 58);
        if (lastBar) { notes.push({ p: v[0], s: c.s, d: c.d, chord: v }); continue; }
        if (!four) { // 박마다 내려치기(겹박자 ♩♪)
          const pat = []; beatsIn(c).forEach(([u, bl]) => { if (bl > 4) { pat.push([u, 4]); pat.push([u + 4, bl - 4]); } else pat.push([u, bl]); });
          if (!pat.length) pat.push([0, c.d]);
          pat.forEach(([u, d]) => notes.push({ p: v[0], s: c.s + u, d, chord: v }));
        } else if (genre === 'hiphop' || genre === 'dance') {
          const pat = c.d >= 16 ? [[6, 2], [14, 2]] : [[6, 2]];
          pat.forEach(([u, d]) => { if (u < c.d) notes.push({ p: v[0], s: c.s + u, d, chord: v }); });
        } else if (genre === 'rock' || mood === 'power') {
          const pw = [v[0], v[0] + 7];
          for (let u = 0; u < c.d; u += 2) notes.push({ p: pw[0], s: c.s + u, d: 2, chord: pw });
        } else if (genre === 'acoustic' || genre === 'ballad' || genre === 'orch') {
          const pat = c.d >= 16 ? [[0, 4], [4, 2], [6, 4], [10, 2], [12, 4]] : [[0, 4], [4, 2], [6, 2]];
          pat.forEach(([u, d]) => notes.push({ p: v[0], s: c.s + u, d, chord: v }));
        } else {
          const pat = c.d >= 16 ? [[4, 2], [12, 2]] : [[4, 2]];
          pat.forEach(([u, d]) => notes.push({ p: v[0], s: c.s + u, d, chord: v }));
        }
      } else if (id === 'strings') {
        const v = voicing(ch, k.tonic, 67);
        notes.push({ p: v[0], s: c.s, d: c.d, chord: v });
      } else if (id === 'flute') {
        // 후렴은 노래를 한 옥타브 위로 겹치고, 나머지는 노래가 쉬거나 길게 끌 때 화음음으로 대답
        const a = c.s, e = c.s + c.d;
        if (chorusBar(b)) {
          melody.filter(n => n.p != null && n.s >= a && n.s < e).forEach(n => notes.push({ p: n.p + 12, s: n.s, d: Math.min(n.d, e - n.s) }));
        } else {
          const t = chordTones(ch, k.tonic);
          const busy = u => melody.some(n => n.p != null && n.s <= u && u < n.s + n.d && n.s > u - 4);
          (four ? [4, 12] : BT.filter(x => !GT.includes(x)).concat(GT.slice(1)).sort((x, y) => x - y).slice(0, 2)).forEach((u, i) => {
            if (u >= c.d) return;
            if (!busy(a + u)) notes.push({ p: near(t[(i + b) % 3], 79), s: a + u, d: 4 });
          });
        }
      } else if (id === 'brass') {
        if (!chorusBar(b) && !lastBar) continue;
        const v = voicing(ch, k.tonic, 60);
        if (lastBar) notes.push({ p: v[0], s: c.s, d: c.d, chord: v });
        else (four ? [[0, 2], [6, 2]] : GT.map(g => [g, 2])).forEach(([u, d]) => { if (u < c.d) notes.push({ p: v[0], s: c.s + u, d, chord: v }); });
      }
    }
    mk(id, notes.sort((a, b) => a.s - b.s));
  }
  return { chords, parts, bars };
}

// 편곡 스타일에 맞춰 노래 리듬·음이 바뀐 버전(비교 활동용) — 마디 두세 곳, 리듬/음 번갈아
export function styleVocal(melody, settings, variant, key = 'C') {
  const tonic = (KEYS[key] || KEYS.C).tonic;
  const inKey = p => MAJOR.includes(pc(p - tonic));
  const v = melody.filter(n => n.p != null).map(n => ({ ...n, id: uid(), lx: 'n' })).sort((a, b) => a.s - b.s);
  const genre = baseGenre(settings.style || settings.genre || 'pop');
  const bars = Math.ceil(Math.max(0, ...v.map(n => n.s + n.d)) / BAR);
  const style = genre === 'rock' ? 'repeat' : genre === 'ballad' || genre === 'acoustic' || genre === 'orch' ? 'stretch' : 'push';
  const targets = [];
  for (let b = 0; b < bars - 1; b++) if ((b + variant) % 3 === 1) targets.push(b);
  let out = v;
  targets.slice(0, 3).forEach((b, k) => {
    const idx = out.map((n, i) => i).filter(i => Math.floor(out[i].s / BAR) === b);
    if (!idx.length) return;
    let done = false;
    if (k % 2 === 0) { // 리듬 바꾸기
      for (const i of idx) {
        const n = out[i], pv = out[i - 1], nx = out[i + 1];
        if (style === 'push' && pv && n.s % BAR !== 0 && pv.d >= 4 && pv.s + pv.d === n.s && Math.floor(pv.s / BAR) === b) {
          pv.d -= 2; n.s -= 2; n.d += 2; done = true; break; // 당김음
        }
        if (style === 'repeat' && n.d >= 8) {
          const half = n.d / 2; n.d = half; out.splice(i + 1, 0, { ...n, id: uid(), s: n.s + half, d: half }); done = true; break; // 같은 음 되풀이
        }
        if (style === 'stretch' && n.d === 2 && nx && nx.d === 2 && nx.s === n.s + 2 && Math.floor(nx.s / BAR) === b) {
          n.d = 3; nx.s += 1; nx.d = 1; done = true; break; // 점리듬
        }
      }
      if (!done) { // 어느 장르든: 마디 안 긴 음을 둘로 나눔
        const i = idx.find(j => out[j].d >= 4);
        if (i != null) { const n = out[i], half = n.d / 2; n.d = half; out.splice(i + 1, 0, { ...n, id: uid(), s: n.s + half, d: half }); done = true; }
      }
    }
    if (!done) { // 음 하나를 이웃한 음계음으로
      const i = idx.find(j => out[j].d >= 4) ?? idx[idx.length - 1];
      const n = out[i]; n.p = inKey(n.p + 2) ? n.p + 2 : n.p + 1;
    }
  });
  return out;
}

// ── 코드 직접 고르기 ──
export const CHORD_POOL = DEG;
export function makeChord(r, q, s, d, key, x = {}) {
  const c = { s, d, r, q, ...(x.b != null ? { b: x.b } : {}), ...(x.k && x.k !== key ? { k: x.k } : {}), ...(x.mi ? { mi: 1 } : {}) };
  const local = c.k || key, rr = pc((KEYS[key] || KEYS.C).tonic + r - (KEYS[local] || KEYS.C).tonic - (x.mi ? 9 : 0)), P0 = x.mi ? DEG_MIN : DEG;
  const dg = (x.deg && P0.find(y => y.name === x.deg && y.r === rr && y.q === q)) || P0.find(y => y.r === rr && y.q === q);
  c.deg = dg ? dg.name : ''; c.g = dg ? dg.g : 0; c.name = chordName(c, key); return c;
}
// 도수 이름(V7/V · N6 …)으로 화음 만들기 — local: 그 자리의 조(전조한 곳)
export function chordFromDeg(name, s, d, key, local = null, minor = false) {
  const g = (minor ? DEG_MIN : DEG).find(x => x.name === name); if (!g) return null;
  const k0 = KEYS[key] || KEYS.C, lk = KEYS[local || key] || k0, sh = lk.tonic + (minor ? 9 : 0) - k0.tonic;
  return makeChord(pc(g.r + sh), g.q, s, d, key, { deg: g.name, mi: minor, ...(g.b != null ? { b: pc(g.b + sh) } : {}), ...(local && local !== key ? { k: local } : {}) });
}
// 코드마다 노래 음이 화음음과 얼마나 맞는지(0~1, 길이 가중)
export function chordFit(melody, chords, key) {
  const k = KEYS[key] || KEYS.C;
  return chords.map(c => {
    const t = chordTones(c, k.tonic); let all = 0, ok = 0;
    for (const n of melody) {
      if (n.p == null) continue;
      const ov = Math.min(c.s + c.d, n.s + n.d) - Math.max(c.s, n.s); if (ov <= 0) continue;
      all += ov; if (t.includes(pc(n.p))) ok += ov;
    }
    return all ? ok / all : null;
  });
}

// ── 음역·조옮김 ──
export const COMFORT = { lo: 60, hi: 74, warnLo: 57, warnHi: 77 }; // 도4~레5 편함, 라3~미5까지 주의
export function range(notes) {
  const ps = notes.filter(n => n.p != null).map(n => n.p);
  return ps.length ? { lo: Math.min(...ps), hi: Math.max(...ps) } : null;
}
export function keyShift(from, to) { // 가장 가까운 방향의 반음 수(-6~+5)
  const d = pc((KEYS[to] || KEYS.C).tonic - (KEYS[from] || KEYS.C).tonic);
  return d > 5 ? d - 12 : d;
}
// 지금 선율을 다른 조로 옮겼을 때 편한 음역에 가장 잘 들어오는 조 찾기
export function bestKey(notes, from) {
  const r = range(notes); if (!r) return null;
  let best = null;
  for (const k of KEY_ORDER) {
    for (const oct of [-12, 0, 12]) {
      const sh = keyShift(from, k) + oct, lo = r.lo + sh, hi = r.hi + sh;
      const out = Math.max(0, COMFORT.lo - lo) + Math.max(0, hi - COMFORT.hi);
      const sc = out * 10 + Math.abs(sh) * .3 + Math.abs((lo + hi) / 2 - (COMFORT.lo + COMFORT.hi) / 2) * .2;
      if (!best || sc < best.sc) best = { key: k, shift: sh, sc, lo, hi, out };
    }
  }
  return best;
}
export function shiftPitches(notes, semis) {
  return notes.map(n => (n.p == null ? n : { ...n, p: n.p + semis, chord: n.chord ? n.chord.map(x => x + semis) : n.chord }));
}

// ── 작곡 기법: 마디 반복·동형진행·역행·전위 ──
export const BAR_TOOLS = { copy: '그대로 반복', up: '2도 위로(동형진행)', down: '2도 아래로(동형진행)', retro: '거꾸로(역행)', inv: '뒤집기(전위)' };
function degOf(p, tonic) { // 음계 안 위치(옥타브×7 + 음계 순서), 음계 밖 음은 바로 아래 음계음
  let q = p, guard = 0; while (!MAJOR.includes(pc(q - tonic)) && guard++ < 2) q--;
  const oct = Math.floor((q - tonic) / 12);
  return { deg: oct * 7 + MAJOR.indexOf(pc(q - tonic)), alt: p - q };
}
function pitchOf(deg, tonic, alt = 0) {
  const oct = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7;
  return tonic + oct * 12 + MAJOR[i] + alt;
}
export function transformBar(melody, from, to, kind, key) {
  const tonic = (KEYS[key] || KEYS.C).tonic;
  const a = from * BAR, b = a + BAR, ta = to * BAR, tb = ta + BAR;
  let src = melody.filter(n => n.p != null && n.s >= a && n.s < b).map(n => ({ p: n.p, s: n.s - a, d: Math.min(n.d, b - n.s) }));
  if (!src.length) return null;
  if (kind === 'up' || kind === 'down') {
    const st = kind === 'up' ? 1 : -1;
    src = src.map(n => { const g = degOf(n.p, tonic); return { ...n, p: pitchOf(g.deg + st, tonic, g.alt) }; });
  } else if (kind === 'retro') {
    src = src.map(n => ({ ...n, s: BAR - (n.s + n.d) })).sort((x, y) => x.s - y.s);
  } else if (kind === 'inv') {
    const g0 = degOf(src[0].p, tonic).deg;
    src = src.map(n => { const g = degOf(n.p, tonic); return { ...n, p: pitchOf(2 * g0 - g.deg, tonic, 0) }; });
  }
  const kept = melody.filter(n => !(n.s >= ta && n.s < tb)).map(n => (n.s < ta && n.s + n.d > ta ? { ...n, d: ta - n.s } : n));
  const next = kept.filter(n => n.s >= tb).sort((x, y) => x.s - y.s)[0];
  const lim = next ? next.s : Infinity;
  const fresh = src.map(n => ({ id: uid(), p: Math.max(36, Math.min(96, n.p)), s: ta + n.s, d: Math.min(n.d, lim - (ta + n.s)), lx: 'n' })).filter(n => n.d > 0);
  return [...kept, ...fresh].sort((x, y) => x.s - y.s);
}

// ── 비교 ──
export function barNotes(notes, b) { return notes.filter(n => n.p != null && n.s >= b * BAR && n.s < (b + 1) * BAR).sort((x, y) => x.s - y.s); }
export function diffBars(mine, ai, bars) {
  const res = [];
  for (let b = METER.pickup ? -1 : 0; b < bars; b++) {
    const A = barNotes(mine, b), B = barNotes(ai, b);
    const sig = x => x.map(n => n.s + ':' + n.d).join(',');
    const pit = x => x.map(n => n.p).join(',');
    const rhythm = sig(A) !== sig(B);
    const uq = x => [...new Set(x.map(n => n.p))].sort().join();
    const pitch = !rhythm ? pit(A) !== pit(B) : uq(A) !== uq(B);
    if (rhythm || pitch) res.push({ bar: b, rhythm, pitch, kind: rhythm && pitch ? '리듬과 음' : rhythm ? '리듬' : '음' });
  }
  return res;
}
export function sameNote(n, list) { return list.some(m => m.s === n.s && m.d === n.d && m.p === n.p); }

// ── 예시곡(시연용) ──
export function demoSong() {
  const mel = [
    [64, 0, 4], [64, 4, 4], [67, 8, 4], [67, 12, 4], [69, 16, 4], [67, 20, 2], [64, 22, 2], [62, 24, 8],
    [60, 32, 2], [62, 34, 2], [64, 36, 4], [64, 40, 2], [62, 42, 2], [60, 44, 4], [62, 48, 2], [64, 50, 2], [67, 52, 4], [69, 56, 2], [67, 58, 6],
    [69, 64, 4], [69, 68, 2], [67, 70, 2], [69, 72, 4], [72, 76, 4], [71, 80, 2], [69, 82, 2], [67, 84, 4], [64, 88, 4], [62, 92, 4],
    [64, 96, 4], [67, 100, 4], [72, 104, 6], [71, 110, 2], [69, 112, 2], [67, 114, 2], [64, 116, 2], [62, 118, 2], [60, 120, 8],
  ].map(([p, s, d]) => ({ id: uid(), p, s, d, lx: 'n' }));
  return {
    title: '우리들의 아침', lyrics: [
      { text: '창문 열면 아침 햇살', chorus: false },
      { text: '친구 불러 함께 걷는 등굣길', chorus: false },
      { text: '오늘은 어떤 노래 부를까', chorus: false },
      { text: '우리들의 아침이 밝아', chorus: true },
    ], melody: mel,
  };
}
