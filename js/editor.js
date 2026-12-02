// LIVE SCORE · 악보 편집기 — 악보의 음표를 눌러 고르고, 높이·길이를 바로 고친다
import * as C from './core.js?v=56';
import * as SC from './score.js?v=56';
import * as SND from './sound.js?v=56';

const LENS = [[1, '16분'], [2, '8분'], [4, '4분'], [6, '점4분'], [8, '2분'], [12, '점2분'], [16, '온']];
const KEYLEN = { '3': 1, '4': 2, '5': 4, '6': 8, '7': 16 };
// 표시(v27): 아티큘레이션 · 셈여림 · 헤어핀 · 이음줄 — 음표에 n.art[] · n.dy · n.hp/n.hpE · n.slS/n.slE 로 적는다
const ARTS = [['stacc', '스타카토', '·', 'S'], ['acc', '악센트', '>', 'A'], ['ten', '테누토', '−', 'T'], ['marc', '마르카토', '^', 'M'], ['ferm', '늘임표', '𝄐', 'F']];
const DYNS = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
const ART_NAME = Object.fromEntries(ARTS.map(a => [a[0], a[1]]));
let active = null;
export const activeEditor = () => active;
// 끌어서 악보 움직이기(v31): 가로로 긴 악보(스크롤 보기)를 마우스로 누른 채 좌우로 끌면 따라 움직인다 — 터치는 브라우저가 스스로
export function dragPan(el, horiz = () => true, onDrag = null) {
  let D = null;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !horiz() || el.scrollWidth <= el.clientWidth + 4 || e.target.closest('input,textarea,select,button,.ed-lybox')) return;
    D = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, on: false };
  });
  window.addEventListener('pointermove', e => {
    if (!D) return; const dx = e.clientX - D.x;
    if (!D.on) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - D.y)) { if (Math.abs(e.clientY - D.y) > 12) D = null; return; } D.on = true; el.classList.add('pan-on'); }
    el.scrollLeft = D.sl - dx; e.preventDefault();
  });
  window.addEventListener('pointerup', () => { if (D && D.on) { el.classList.remove('pan-on'); onDrag && onDrag(); } D = null; });
  el.classList.add('pan');
}
// 마디 복사 클립보드(v26) — 편집기끼리 함께 쓴다(8단계에서 복사해 6단계에 붙이기)
let CLIP = null;

// opts: { model: () => ({tempo,key,bars,perLine,title,sub,showTitle,voices:[{id,name,clef,notes,drum,lyrics,chords,editable}]}),
//         onChange(), onPlay(fromUnit), toast(msg), staffwidth }
export function createEditor(host, opts) {
  host.classList.add('editor'); if (opts.lyricOnly) host.classList.add('ed-lyonly'); // 가사만(5단계): 음표를 누르면 바로 글자 입력(v39)
  host.innerHTML = `
    <div class="ed-bar" role="toolbar" aria-label="악보 편집 도구">
      <div class="ed-sel"><span class="ed-dot"></span><b class="ed-what">음표를 눌러 고르세요</b><button type="button" class="ed-fold" data-e="fold" aria-expanded="true" title="편집 도구 접기·펴기">도구 접기 ▴</button><small class="ed-hint">피날레 스피디처럼 — ←→ 이동 · ↑↓ 음계 · A~G 음이름 · +/− 반음 · 3~7 길이(다음으로) · . 점 · = 붙임줄 · Del 쉼표 · <button type="button" class="ed-keys" data-e="keys" title="키보드로 음표 고치기 — 단축키 전체 보기">⌨ 단축키</button></small></div>
      <div class="ed-tools">
        <div class="ed-grp" aria-label="음 높이"><button type="button" data-e="up" title="반음 위 (↑)">▲</button><button type="button" data-e="down" title="반음 아래 (↓)">▼</button><button type="button" data-e="oup" title="옥타브 위 (Shift+↑)">8va</button><button type="button" data-e="odown" title="옥타브 아래 (Shift+↓)">8vb</button></div>
        <div class="ed-grp lens" aria-label="음 길이">${LENS.map(([d, n]) => `<button type="button" data-len="${d}">${n}</button>`).join('')}</div>
        <div class="ed-grp ed-rgrp" aria-label="마디 복사"><button type="button" data-e="copy" title="고른 마디 복사 (Ctrl+C) — Shift+클릭·Shift+←→로 여러 마디">복사</button><button type="button" data-e="paste" title="고른 마디에 붙이기 (Ctrl+V)">붙이기</button></div>
        <div class="ed-grp"><button type="button" data-e="del" title="쉼표로 (Delete · Backspace · R)">지우기</button><button type="button" data-e="undo" title="되돌리기 (Ctrl+Z)">되돌리기</button><button type="button" data-e="redo" title="다시 하기 (Ctrl+Y · Ctrl+Shift+Z)">다시</button></div>
        <div class="ed-grp ed-plays"><button type="button" data-e="playall" class="pl" title="처음부터 듣기 (Space)">▶ 처음부터</button><button type="button" data-e="play" class="pl2" title="고른 마디부터 듣기">▶ 여기부터</button></div>
        <div class="ed-grp ed-speed" role="group" aria-label="재생 빠르기"><button type="button" data-sp="-1" title="느리게">−</button><b class="ed-spv" title="재생 빠르기(악보의 빠르기는 그대로)">100%</b><button type="button" data-sp="1" title="빠르게">＋</button></div>
        <div class="ed-grp ed-lygrp" hidden><button type="button" data-e="lyric" class="ed-lybtn" title="가사 입력 (L) — 음표를 누르고 글자를 친 뒤 띄어쓰기로 다음 음표">가사 입력</button></div>
        <div class="ed-grp ed-view" role="group" aria-label="악보 보기"><button type="button" data-view="page">페이지 보기</button><button type="button" data-view="scroll">스크롤 보기</button></div><label class="ed-barnav" title="악보 왼쪽 시작점(페이지 보기는 맨 위)에 보이는 마디 — 숫자를 넣고 Enter면 그 마디가 맨 왼쪽(맨 위)으로">마디 <input type="number" class="ed-barin" min="1" step="1" inputmode="numeric" aria-label="마디 번호로 가기"><small class="ed-barof"></small></label>
        <div class="ed-grp ed-kgrp"><button type="button" data-e="marks" class="ed-mkbtn" title="표시 — 아티큘레이션(스타카토·악센트·테누토·마르카토·늘임표) · 셈여림 · 크레센도·디크레센도 · 이음줄 (X)">표시</button><button type="button" data-e="quant" class="ed-qbtn" title="퀀타이즈(다시 기보) — 노래·파트의 음 자리와 길이를 박에 맞춰 정리 (Q)">퀀타이즈</button><button type="button" data-e="keysig" class="ed-ksbtn" title="조표 바꾸기 — 고른 마디부터 전조·변조 (K)">조표</button><button type="button" data-e="timesig" class="ed-tsbtn" title="박자표 바꾸기 — 고른 마디부터·그 마디만 변박자 (M)">박자표</button><button type="button" data-e="concert" class="ed-cpbtn" hidden title="이조 악기를 기보음(연주자가 읽는 음)으로 볼지, 실음으로 볼지">이조 악보</button></div>
        <div class="ed-grp ed-prgrp"><button type="button" data-e="print" class="ed-prbtn" title="총보·파트보 인쇄 (Ctrl+P)">인쇄</button></div>
      </div>
    </div>
    <div class="ed-keyhelp" hidden></div>
    <div class="score ed-score"><div class="ed-cursor" hidden></div></div>`;
  const scoreEl = host.querySelector('.ed-score');
  const E = { marks: [], tune: null, sel: null, range: null, shift: false, hist: [], fut: [], model: null, view: 'page', tl: null, follow: false, speed: 1, len: 4, concert: false };
  try { E.view = localStorage.getItem('livescore-view') || (innerWidth < 720 ? 'scroll' : 'page'); /* 휴대폰은 처음에 스크롤 보기(페이지 보기는 너무 작다) */ E.speed = +localStorage.getItem('livescore-speed') || 1; E.concert = localStorage.getItem('livescore-concert') === '1'; } catch (x) { }
  const SPEEDS = [.5, .6, .7, .75, .8, .9, 1, 1.1, 1.25, 1.5];
  function speedUI() {
    const m = E.model, b = host.querySelector('.ed-spv');
    b.textContent = `${Math.round(E.speed * 100)}%` + (m && m.tempo ? ` · ${C.tempoText(m.tempo * E.speed)}` : '');
    host.querySelector('.ed-speed').classList.toggle('on', E.speed !== 1);
  }
  function setSpeed(dir) {
    let i = SPEEDS.indexOf(E.speed); if (i < 0) i = SPEEDS.indexOf(1);
    E.speed = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, i + dir))];
    try { localStorage.setItem('livescore-speed', E.speed); } catch (x) { }
    speedUI();
    if (SND.isPlaying() && E.follow) { // 듣는 중이면 지금 자리부터 새 빠르기로 다시
      const pos = SND.position(); const btn = host.querySelector('.ed-plays .playing') || host.querySelector('[data-e=playall]');
      SND.stop(); opts.onPlay && opts.onPlay(Math.floor(pos), btn, E.speed); if (SND.isPlaying()) follow();
    }
  }
  const cursor = () => scoreEl.querySelector('.ed-cursor');

  // 페이지 보기 악보 그림(v33): 보고서·SVG 내보내기는 지금 보기가 스크롤 보기여도 줄을 나눈 페이지 악보로
  function pageSvg() {
    const m = opts.model(); if (!m || !m.voices.length) return '';
    const hasTr = m.voices.some(v => v.trans);
    const { abc } = SC.buildAbcMap({ title: m.title, sub: m.sub, tempo: m.tempo, key: m.key, bars: m.bars, perLine: m.perLine || 4, voices: m.voices, showTitle: !!m.showTitle, intro: m.intro || 0, sections: m.sections, header: m.header, ...(m.pickup != null ? { pickup: m.pickup } : {}), ...(m.keys ? { keys: m.keys } : {}), ...(m.minor != null ? { minor: !!m.minor } : {}), transposed: hasTr && !E.concert });
    const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:-12000px;top:0;width:1000px'; document.body.appendChild(d);
    try { SC.renderAbc(d, abc, { staffwidth: opts.staffwidth || 980, fixed: true }); const svg = d.querySelector('svg'); return svg ? svg.outerHTML : ''; } finally { d.remove(); }
  }
  function render() {
    E.model = opts.model();
    const m = E.model;
    if (!m || !m.voices.length) { scoreEl.innerHTML = '<p class="empty">아직 악보가 없어요.</p>'; return; }
    const scroll = E.view === 'scroll';
    const hasTr = m.voices.some(v => v.trans);
    const { abc, marks } = SC.buildAbcMap({ title: m.title, sub: m.sub, tempo: m.tempo, key: m.key, bars: m.bars, perLine: scroll ? m.bars + (m.intro || 1) : (m.perLine || 4), voices: m.voices, showTitle: !!m.showTitle && !scroll, intro: m.intro || 0, sections: m.sections, header: m.header, ...(m.pickup != null ? { pickup: m.pickup } : {}), ...(m.keys ? { keys: m.keys } : {}), ...(m.minor != null ? { minor: !!m.minor } : {}), transposed: hasTr && !E.concert });
    E.marks = marks;
    const cur = cursor(); if (cur) cur.remove();
    scoreEl.classList.toggle('scrollview', scroll);
    host.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === E.view));
    const w = scroll ? Math.max(900, m.bars * Math.min(380, Math.max(170, 40 + avgPerBar(marks, m.bars) * 20))) : (opts.staffwidth || 980);
    E.tune = SC.renderAbc(scoreEl, abc, { click: onClick, staffwidth: w, fixed: scroll });
    const c = document.createElement('div'); c.className = 'ed-cursor'; c.hidden = true; scoreEl.appendChild(c);
    E.tl = null; E.els = null; E.bp = null;
    if (scroll) stickyHead();
    requestAnimationFrame(() => { E.bp = null; barShow(); }); // 시작점 마디 번호
    host.querySelector('.ed-lygrp').hidden = !opts.lyric || lyVoice() < 0;
    host.querySelector('.ed-prgrp').hidden = false; // 인쇄는 보기와 상관없이 A4 쪽으로 다시 그린다(v33)
    const cp = host.querySelector('.ed-cpbtn'); cp.hidden = !hasTr; cp.textContent = E.concert ? '실음 악보' : '이조 악보'; cp.classList.toggle('on', !E.concert);
    host.querySelector('.ed-ksbtn').hidden = !opts.keyMap; host.querySelector('.ed-tsbtn').hidden = !opts.meterMap;
    paintSel(); speedUI();
    if (LY.on) requestAnimationFrame(lyPlace);
  }
  // ── 마디 번호로 가기(v31): 악보 시작점(스크롤 보기는 왼쪽, 페이지 보기는 맨 위)에 보이는 마디를 보여 주고, 숫자를 넣으면 그 마디로 ──
  function barPos() { // 악보에 찍힌 마디 번호(abcjs 마디 번호) → 그 마디 첫 음(쉼표) 자리
    if (E.bp) return E.bp;
    const sr = scoreEl.getBoundingClientRect(), at = new Map();
    const lineTop = new Map();
    scoreEl.querySelectorAll('.abcjs-note, .abcjs-rest').forEach(el => { if (el.closest('.ed-head')) return; let mm = null, ln = 0; for (const c of el.classList) { if (c.startsWith('abcjs-mm')) mm = +c.slice(8); else if (/^abcjs-l\d+$/.test(c)) ln = +c.slice(7); } if (mm == null) return;
      const r = el.getBoundingClientRect(); if (!r.width) return; const x = r.left - sr.left + scoreEl.scrollLeft, y = r.top + window.scrollY;
      lineTop.set(ln, Math.min(lineTop.get(ln) ?? Infinity, y));
      const o = at.get(mm); if (!o) at.set(mm, { x, ln }); else { o.x = Math.min(o.x, x); o.ln = Math.min(o.ln, ln); } });
    at.forEach(p => { p.y = lineTop.get(p.ln) ?? 0; });
    // 찍힌 번호와 abcjs 마디 차례의 차이(못갖춘마디·전주가 있으면 다를 수 있다)
    let off = 1; const bn = scoreEl.querySelector('.abcjs-bar-number');
    if (bn) { const n = parseInt(bn.textContent, 10), r = bn.getBoundingClientRect(); let best = null, bd = 1e9; at.forEach((p, mm) => { const d = Math.abs(p.y - (r.top + window.scrollY)) + Math.abs(p.x - (r.left - sr.left + scoreEl.scrollLeft)) * .2; if (d < bd) { bd = d; best = mm; } }); if (Number.isFinite(n) && best != null) off = n - best; }
    const list = [...at.entries()].sort((a, b) => a[0] - b[0]).map(([mm, p]) => ({ no: mm + off, ...p }));
    return (E.bp = { list, max: list.length ? list[list.length - 1].no : 0 });
  }
  const headW = () => { const h = scoreEl.querySelector('.ed-head'); return h ? parseFloat(h.style.width) || 0 : 0; }; // 왼쪽에 고정되는 보표 머리 너비(숨어 있어도)
  function barNow() {
    const { list } = barPos(); if (!list.length) return null;
    if (E.view === 'scroll') { const edge = scoreEl.scrollLeft + headW() + 16; let cur = list[0]; list.forEach(b => { if (b.x <= edge) cur = b; }); return cur.no; }
    const top = window.scrollY + 260; let ln = list[0].ln; list.forEach(b => { if (b.y <= top) ln = Math.max(ln, b.ln); }); return (list.find(b => b.ln === ln) || list[0]).no; // 맨 위에 보이는 줄의 첫 마디
  }
  function barShow() { const inp = host.querySelector('.ed-barin'); if (!inp || document.activeElement === inp) return; const n = barNow(); inp.value = n == null ? '' : n; inp.max = barPos().max || ''; host.querySelector('.ed-barof').textContent = barPos().max ? `/ ${barPos().max}` : ''; }
  function goBarNo(n) {
    const { list, max } = barPos(); if (!list.length) return; n = Math.max(list[0].no, Math.min(max, Math.round(n)));
    const b = list.find(x => x.no === n) || list.find(x => x.no > n) || list[list.length - 1];
    if (E.view === 'scroll') scoreEl.scrollTo({ left: Math.max(0, b.x - headW() - 10), behavior: 'smooth' });
    else window.scrollTo({ top: Math.max(0, b.y - 240), behavior: 'smooth' });
  }
  // 스크롤 보기: 피날레처럼 왼쪽에 보표 시작·음자리표·조표·악기 이름을 고정해 둔다
  function stickyHead() {
    const svg = scoreEl.querySelector('svg'); if (!svg) return;
    const sr = svg.getBoundingClientRect(); if (!sr.width) return;
    // 박자표까지 고정(박자표 오른쪽 끝 + 여백, 첫 음표는 가리지 않게)
    const ts = [...svg.querySelectorAll('.abcjs-time-signature')];
    const fn = [...svg.querySelectorAll('.abcjs-note, .abcjs-rest')].map(e => e.getBoundingClientRect().left).filter(x => x > sr.left);
    const firstNote = fn.length ? Math.min(...fn) - sr.left : Infinity;
    let edge = ts.length ? Math.max(...ts.map(e => e.getBoundingClientRect().right)) - sr.left + 7 : 0;
    if (!(edge > 12)) edge = Number.isFinite(firstNote) ? firstNote - 8 : 0;
    if (Number.isFinite(firstNote)) edge = Math.min(edge, firstNote - 3);
    if (edge < 12) return;
    const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : null;
    const k = vb ? vb.width / sr.width : 1;
    const c = svg.cloneNode(true);
    c.removeAttribute('style'); c.removeAttribute('class');
    c.setAttribute('viewBox', `${vb ? vb.x : 0} ${vb ? vb.y : 0} ${edge * k} ${vb ? vb.height : sr.height}`);
    c.setAttribute('width', edge); c.setAttribute('height', sr.height); c.setAttribute('preserveAspectRatio', 'xMinYMin slice');
    c.querySelectorAll('.ed-on,.ed-play').forEach(x => x.classList.remove('ed-on', 'ed-play'));
    const h = document.createElement('div'); h.className = 'ed-head'; h.setAttribute('aria-hidden', 'true');
    h.style.top = (sr.top - scoreEl.getBoundingClientRect().top + scoreEl.scrollTop) + 'px'; h.style.width = edge + 'px'; h.style.height = sr.height + 'px';
    h.appendChild(c); scoreEl.appendChild(h);
    const sync = () => { const x = scoreEl.scrollLeft; h.hidden = x < 2; h.style.transform = `translateX(${x}px)`; barShowSoon(); };
    scoreEl.onscroll = sync; sync();
  }
  // 음표 SVG 요소 찾기: 한 번 훑어 표를 만든다(음표마다 악보 전체를 뒤지지 않게)
  function elsMap() {
    if (E.els) return E.els;
    const map = new Map();
    scoreEl.querySelectorAll('.abcjs-note, .abcjs-rest').forEach(el => {
      let v = null, mm = null, n = null;
      for (const c of el.classList) { if (c.startsWith('abcjs-v')) v = c.slice(7); else if (c.startsWith('abcjs-mm')) mm = c.slice(8); else if (/^abcjs-n\d+$/.test(c)) n = c.slice(7); }
      if (v != null && mm != null && n != null) { const k = v + ':' + mm + ':' + n; if (!map.has(k)) map.set(k, []); map.get(k).push(el); }
    });
    return (E.els = map);
  }
  const elsOf = m => elsMap().get((m.av ?? m.vi) + ':' + (m.mm ?? m.bar) + ':' + m.k) || [];
  const voiceOf = vi => E.model.voices[vi];
  function markAt(ch) {
    let lo = 0, hi = E.marks.length - 1, best = null;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (E.marks[mid].at <= ch) { best = E.marks[mid]; lo = mid + 1; } else hi = mid - 1; }
    return best;
  }
  function selMarks() {
    const s = E.sel; if (!s) return [];
    return E.marks.filter(m => m.vi === s.vi && (s.ref ? m.q.ref === s.ref : m.q.p == null && m.q.s === s.s));
  }
  function paintSel() {
    scoreEl.querySelectorAll('.ed-on,.ed-rng').forEach(e => e.classList.remove('ed-on', 'ed-rng'));
    const ms = selMarks();
    ms.forEach(m => { elsOf(m).forEach(e => e.classList.add('ed-on')); });
    const r = E.range;
    if (r) E.marks.forEach(m => { if (m.vi >= r.v0 && m.vi <= r.v1) { const b = C.barOf(m.q.s); if (b >= r.b0 && b <= r.b1) elsOf(m).forEach(e => e.classList.add('ed-rng')); } });
    label();
  }
  function label() {
    const s = E.sel, what = host.querySelector('.ed-what');
    host.classList.toggle('has-sel', !!s || !!E.range); host.classList.toggle('has-rng', !!E.range);
    if (E.range) {
      const r = E.range, vs = E.model.voices.slice(r.v0, r.v1 + 1).map(v => v.name), n = r.b1 - r.b0 + 1;
      what.textContent = `${vs.length > 2 ? `${vs[0]} 외 ${vs.length - 1}개 보표` : vs.join('·')} · ${barName(r.b0)}${n > 1 ? `~${barName(r.b1)}` : ''} 고름(${n}마디) — Ctrl+C 복사 · Ctrl+X 잘라내기 · Ctrl+V 붙이기 · Del 비우기 · ↑↓ 음계 · Shift+↑↓ 옥타브 · Esc`;
      host.querySelectorAll('[data-len]').forEach(b => b.classList.remove('on')); return;
    }
    if (!s) { what.textContent = opts.lyricOnly ? '악보의 음표를 누르고 글자를 쳐요 — 띄어쓰기·Enter 다음 음표 · _ 앞 글자 늘이기 · Esc 끝' : '음표를 눌러 고르세요'; return; }
    const v = voiceOf(s.vi), b0 = C.barOf(s.ref ? s.ref.s : s.s) + 1, intro = E.model.intro || 0;
    const bar = b0 >= 1 ? b0 : intro ? `전주 ${b0 + intro}` : '못갖춘';
    if (!s.ref) { what.textContent = `${v.name} · ${bar}마디 · 쉼표 — A~G · ↑↓ · 건반으로 음을 넣어요`; return; }
    const n = s.ref;
    const nm = v.drum ? (n.kit || []).map(k => ({ kick: '큰북', snare: '작은북', hat: '하이햇', crash: '심벌', ride: '라이드', tom: '탐' }[k])).join('+') : (n.chord && n.chord.length > 1 ? '화음 ' : '') + (() => { const kh = C.keyAtS(Math.max(0, n.s), E.model.key, E.model.keys || C.KEYMAP.list), tr = !E.concert && v.trans ? v.trans : 0; return `${C.solName(n.p, kh)}(${C.sciName(n.p, kh)})` + (tr ? ` · 기보 ${C.sciName(n.p + tr, C.shiftKey(kh, tr))}` : ''); })();
    const mk = [...(n.art || []).map(a => ART_NAME[a]), n.dy, n.hp ? (n.hp === '<' ? '크레센도 시작' : '디크레센도 시작') : '', n.hpE ? '헤어핀 끝' : '', n.slS ? '이음줄 시작' : '', n.slE ? '이음줄 끝' : ''].filter(Boolean);
    what.textContent = `${v.name} · ${bar}마디 · ${nm} · ${(LENS.find(l => l[0] === n.d) || [0, n.d / 4 + '박'])[1]}${mk.length ? ' · ' + mk.join(' · ') : ''}`;
    host.querySelectorAll('[data-len]').forEach(b => b.classList.toggle('on', +b.dataset.len === n.d));
  }
  function onClick(el) {
    if (E.dragged && Date.now() - E.dragged < 220) return; // 끌어서 움직인 뒤 손을 뗀 것은 고르기가 아님
    active = api;
    const m = markAt(Math.max(el.startChar, (el.endChar || el.startChar + 1) - 1)); if (!m) return;
    const v = voiceOf(m.vi);
    if (E.shift && !LY.on && (E.sel || E.range)) { // Shift+클릭: 마디 범위(피날레 선택 도구처럼)
      const a = E.range ? { vi: E.range.av, b: E.range.ab } : { vi: E.sel.vi, b: C.barOf(cur0()) };
      setRange(a.vi, a.b, m.vi, C.barOf(m.q.s)); return;
    }
    E.range = null;
    if (LY.on && m.vi === lyVoice() && m.q.p != null) { lySave(); E.sel = { vi: m.vi, ref: m.q.ref }; paintSel(); lyOpen(); return; } // 가사 입력 중: 누른 음표로
    if (opts.lyricOnly) { if (m.vi === lyVoice() && m.q.p != null && m.q.ref) { E.sel = { vi: m.vi, ref: m.q.ref }; preview(); lyStart(); } return; } // 가사만: 누른 음표에서 바로 글자 입력
    if (LY.on) lyClose();
    if (!v.editable) { E.sel = null; paintSel(); opts.toast && opts.toast(v.lockMsg || '이 파트는 여기서 고칠 수 없어요'); return; }
    E.sel = m.q.p == null ? { vi: m.vi, s: m.q.s, d: m.q.d } : { vi: m.vi, ref: m.q.ref };
    paintSel(); preview();
  }
  function preview() {
    const s = E.sel; if (!s || !s.ref || voiceOf(s.vi).drum) return;
    const c = SND.audio(); (s.ref.chord || [s.ref.p]).forEach(p => SND.voice(c, SND.master, voiceOf(s.vi).inst === 'melody' ? 'voice' : 'keys', p, c.currentTime + .01, .35, .7));
  }
  const snap = () => JSON.stringify({ v: E.model.voices.map(v => v.editable ? v.notes : null), x: opts.state ? opts.state.get() : null });
  function commit(fn) {
    const before = snap(); opts.beforeCommit && opts.beforeCommit();
    if (fn() === false) return false;
    E.hist.push(before); if (E.hist.length > 80) E.hist.shift(); E.fut = [];
    opts.onChange && opts.onChange();
    render(); E.tl = null;
  }
  function sorted(v) { return [...v.notes].sort((a, b) => a.s - b.s); }
  function room(v, s, self) { const nx = sorted(v).find(n => n !== self && n.s > s); return (nx ? nx.s : E.model.end ?? C.barStart(E.model.bars)) - s; }
  function prevPitch(v, s) { const pv = sorted(v).filter(n => n.s < s).pop(); return pv ? pv.p : v.clef === 'bass' ? 43 : v.clef === 'perc' ? 38 : 67; }
  function insertAt(p) {
    const s = E.sel, v = voiceOf(s.vi);
    const n = { p, s: s.s, d: Math.max(1, Math.min(s.d, E.len || s.d, room(v, s.s))) };
    if (v.drum) { n.p = 38; n.kit = ['snare']; }
    if (v.lyricsTarget) { n.id = C.uid(); n.lx = 'n'; }
    v.notes.push(n); v.notes.sort((a, b) => a.s - b.s);
    E.sel = { vi: s.vi, ref: n };
  }
  function pitch(delta) {
    const s = E.sel; if (!s) return;
    const v = voiceOf(s.vi); if (v.drum) return opts.toast && opts.toast('드럼은 높이를 바꾸지 않아요');
    commit(() => {
      if (!s.ref) { insertAt(prevPitch(v, s.s) + (delta > 0 ? 0 : 0)); return; }
      const n = s.ref, np = Math.max(21, Math.min(108, n.p + delta));
      const dd = np - n.p; n.p = np; if (n.chord) n.chord = n.chord.map(x => x + dd);
    });
    preview();
  }
  function setLen(d, adv = false) {
    const s = E.sel; if (!s) return;
    const v = voiceOf(s.vi); E.len = d;
    const ok = commit(() => {
      if (!s.ref) { const r = room(v, s.s); if (r <= 0) return false; insertAt(prevPitch(v, s.s)); E.sel.ref.d = Math.min(d, r); return; }
      const r = room(v, s.ref.s, s.ref);
      if (d > r && opts.toast) opts.toast('다음 음표 앞까지만 늘였어요');
      s.ref.d = Math.max(1, Math.min(d, r));
    });
    if (adv && ok !== false) advance();
  }
  function del() {
    const s = E.sel; if (!s || !s.ref) return;
    const v = voiceOf(s.vi), n = s.ref;
    commit(() => { const i = v.notes.indexOf(n); if (i >= 0) v.notes.splice(i, 1); E.sel = { vi: s.vi, s: n.s, d: n.d }; });
  }
  function restore(str) {
    const keep = E.sel ? { vi: E.sel.vi, s: E.sel.ref ? E.sel.ref.s : E.sel.s } : null;
    const o = JSON.parse(str), arr = Array.isArray(o) ? o : o.v;
    if (o.x != null && opts.state) opts.state.set(o.x);
    opts.model().voices.forEach((v, i) => { if (arr[i]) v.notes.splice(0, v.notes.length, ...arr[i]); });
    if (LY.on) lyClose();
    E.sel = null; opts.onChange && opts.onChange(); render();
    if (keep) { // 같은 자리를 다시 고른다(키보드로 이어서 고치게)
      const m = E.marks.filter(x => x.vi === keep.vi && !x.q.tiePrev && x.q.s <= keep.s).sort((a, b) => b.q.s - a.q.s)[0];
      if (m) { E.sel = m.q.p == null ? { vi: m.vi, s: m.q.s, d: m.q.d } : { vi: m.vi, ref: m.q.ref }; paintSel(); }
    }
  }
  function undo() {
    const last = E.hist.pop(); if (!last) return opts.toast && opts.toast('되돌릴 것이 없어요');
    E.fut.push(snap()); restore(last);
  }
  function redo() {
    const nx = E.fut.pop(); if (!nx) return opts.toast && opts.toast('다시 할 것이 없어요');
    E.hist.push(snap()); restore(nx);
  }
  function move(dir) {
    const s = E.sel; if (!s) return;
    const list = E.marks.filter(m => m.vi === s.vi && !m.q.tiePrev);
    const cur = selMarks()[0]; if (!cur) return;
    const i = list.indexOf(list.find(m => m.at === cur.at));
    const nx = list[i + dir]; if (!nx) return;
    E.sel = nx.q.p == null ? { vi: nx.vi, s: nx.q.s, d: nx.q.d } : { vi: nx.vi, ref: nx.q.ref };
    paintSel(); preview();
    const e = scoreEl.querySelector('.ed-on'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function midiPitch(p) {
    const s = E.sel; if (!s) return false;
    const v = voiceOf(s.vi); if (v.drum) return false;
    commit(() => {
      if (!s.ref) { insertAt(p); return; }
      const n = s.ref, dd = p - n.p; n.p = p; if (n.chord) n.chord = n.chord.map(x => x + dd);
    });
    return true;
  }
  // ── 피날레 스피디처럼: 키보드로 음표 고치기 ──
  const cur0 = () => { const s = E.sel; return s ? (s.ref ? s.ref.s : s.s) : 0; };
  const selS = () => { const s = E.sel; return s ? (s.ref ? s.ref.s : s.s) : 0; };
  const keyHere = (u = selS()) => C.keyAtS(Math.max(0, u), E.model.key, E.model.keys || C.KEYMAP.list); // 그 자리의 조(전조한 곳)
  const scale = () => { const k = C.KEYS[keyHere()] || C.KEYS.C; return C.MAJOR.map(x => (k.tonic + x) % 12); };
  function stepPitch(p, dir) { const sc = scale(); let q = p; do { q += dir; } while (!sc.includes(C.pc(q)) && Math.abs(q - p) < 3); return q; } // 음계 한 칸(조표대로)
  // 이조 악보로 보는 중이면 그 파트는 기보음으로 친다(B♭ 클라리넷에서 D = 실음 C) — 피날레처럼
  const trOf = () => { const s = E.sel; if (!s || E.concert) return 0; const v = voiceOf(s.vi); return v && v.trans ? v.trans : 0; };
  function letterPitch(L, ref) { // 음이름 → 조표를 따른 음, 지금 음에 가장 가까운 옥타브
    const tr = trOf(), kk = tr ? C.shiftKey(keyHere(), tr) : keyHere(), k = C.KEYS[kk] || C.KEYS.C, sc = C.MAJOR.map(x => (k.tonic + x) % 12), r0 = ref + tr;
    let pcv = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[L];
    if (!sc.includes(pcv)) pcv = (pcv + (k.flat ? 11 : 1)) % 12;
    let best = null; for (let o = -1; o <= 10; o++) { const p = pcv + 12 * o; if (best == null || Math.abs(p - r0) < Math.abs(best - r0) || (Math.abs(p - r0) === Math.abs(best - r0) && p > best)) best = p; }
    return Math.max(21, Math.min(108, best - tr));
  }
  function setPitch(p) { // 고른 음(쉼표면 새 음)을 이 높이로 — 제자리
    const s = E.sel; if (!s) return;
    const v = voiceOf(s.vi); if (v.drum) return opts.toast && opts.toast('드럼은 높이를 바꾸지 않아요');
    commit(() => {
      if (!s.ref) { insertAt(p); return; }
      const n = s.ref, dd = p - n.p; if (!dd) return false; n.p = p; if (n.chord) n.chord = n.chord.map(x => x + dd);
    });
    preview();
  }
  function natural() { // 제자리표: 조표 표기에서 올림·내림을 뗀다
    const s = E.sel; if (!s || !s.ref) return;
    const tr = trOf(), kk = tr ? C.shiftKey(keyHere(), tr) : keyHere(), k = C.KEYS[kk] || C.KEYS.C, nm = C.sciName(s.ref.p + tr, kk);
    if (!/[♯♭#b]/.test(nm.slice(1, 2))) return opts.toast && opts.toast('이미 제자리음이에요');
    setPitch(s.ref.p + (k.flat ? 1 : -1));
  }
  function advance() { // 다음 칸으로(음표·쉼표)
    const s = E.sel; if (!s) return;
    const at = cur0(), list = E.marks.filter(m => m.vi === s.vi && !m.q.tiePrev).sort((a, b) => a.q.s - b.q.s);
    const nx = list.find(m => m.q.s > at); if (!nx) return;
    E.sel = nx.q.p == null ? { vi: nx.vi, s: nx.q.s, d: nx.q.d } : { vi: nx.vi, ref: nx.q.ref };
    paintSel(); preview(); const e = scoreEl.querySelector('.ed-on'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function goBar(dir) { // [ ] 앞·뒤 마디 첫 칸
    const s = E.sel; if (!s) return;
    const b = C.barOf(cur0()) + dir, list = E.marks.filter(m => m.vi === s.vi && !m.q.tiePrev).sort((a, b2) => a.q.s - b2.q.s);
    const nx = list.find(m => m.q.s >= C.barStart(b) && m.q.s < C.barStart(b + 1)); if (!nx) return;
    E.sel = nx.q.p == null ? { vi: nx.vi, s: nx.q.s, d: nx.q.d } : { vi: nx.vi, ref: nx.q.ref };
    paintSel(); preview();
  }
  function goEdge(last) { const s = E.sel; if (!s) return; const list = E.marks.filter(m => m.vi === s.vi && !m.q.tiePrev).sort((a, b) => a.q.s - b.q.s); const nx = last ? list[list.length - 1] : list[0]; if (!nx) return; E.sel = nx.q.p == null ? { vi: nx.vi, s: nx.q.s, d: nx.q.d } : { vi: nx.vi, ref: nx.q.ref }; paintSel(); }
  function goVoice(dir) { // Alt+↑↓ 위·아래 보표
    const s = E.sel; if (!s) return; const at = cur0(), vs = E.model.voices;
    for (let vi = s.vi + dir; vi >= 0 && vi < vs.length; vi += dir) {
      if (!vs[vi].editable) continue;
      const list = E.marks.filter(m => m.vi === vi && !m.q.tiePrev).sort((a, b) => a.q.s - b.q.s);
      const nx = list.filter(m => m.q.s <= at).pop() || list[0]; if (!nx) continue;
      E.sel = nx.q.p == null ? { vi, s: nx.q.s, d: nx.q.d } : { vi, ref: nx.q.ref }; paintSel(); preview(); return;
    }
  }
  // ── 마디 고르기 · 복사 · 붙이기(v26, 피날레 선택 도구처럼) ──
  //  Shift+클릭 · Shift+←→ · Shift+[ ] 로 마디 범위, Shift+Alt+↑↓ 로 위·아래 보표까지 — Ctrl+C·X·V · Del · ↑↓(음계) · Shift+↑↓(옥타브) · +/−(반음)
  const barName = b => (b >= 0 ? `${b + 1}마디` : (E.model.intro ? `전주 ${b + E.model.intro + 1}마디` : '못갖춘마디'));
  const minBar = () => -(E.model.intro || (E.model.start < 0 ? 1 : 0)), maxBar = () => Math.max(0, (E.model.bars || 1) - 1);
  function setRange(av, ab, hv, hb) {
    hb = Math.max(minBar(), Math.min(maxBar(), hb)); hv = Math.max(0, Math.min(E.model.voices.length - 1, hv));
    E.range = { av, ab, hv, hb, v0: Math.min(av, hv), v1: Math.max(av, hv), b0: Math.min(ab, hb), b1: Math.max(ab, hb) }; E.sel = null;
    if (LY.on) lyClose();
    paintSel();
  }
  function extendRange(db, dv = 0) {
    const r = E.range || (E.sel ? { av: E.sel.vi, ab: C.barOf(cur0()), hv: E.sel.vi, hb: C.barOf(cur0()) } : null); if (!r) return;
    setRange(r.av, r.ab, r.hv + dv, r.hb + db);
  }
  const rngSpan = r => ({ s: C.barStart(r.b0), e: Math.min(C.barStart(r.b1 + 1), E.model.end ?? C.barStart(E.model.bars)) });
  const rngVis = (r, edit) => { const out = []; for (let vi = r.v0; vi <= r.v1; vi++) { const v = voiceOf(vi); if (v && (!edit || v.editable)) out.push(vi); } return out; };
  const curRange = () => E.range || (E.sel ? { v0: E.sel.vi, v1: E.sel.vi, b0: C.barOf(cur0()), b1: C.barOf(cur0()), av: E.sel.vi, ab: C.barOf(cur0()), hv: E.sel.vi, hb: C.barOf(cur0()) } : null);
  function clearIn(v, s0, e0) { // [s0, e0) 비우기 — 앞에서 넘어오는 음은 s0에서 끊는다
    v.notes.forEach(n => { if (n.s < s0 && n.s + n.d > s0) n.d = s0 - n.s; });
    for (let i = v.notes.length - 1; i >= 0; i--) if (v.notes[i].s >= s0 && v.notes[i].s < e0) v.notes.splice(i, 1);
  }
  function copyRange(cut) {
    const r = curRange(); if (!r) return opts.toast && opts.toast('먼저 마디의 음표를 눌러 골라요');
    const { s: s0, e: e0 } = rngSpan(r);
    CLIP = { len: e0 - s0, bars: r.b1 - r.b0 + 1, voices: rngVis(r, false).map(vi => { const v = voiceOf(vi); return { name: v.name, drum: !!v.drum, lyr: !!v.lyricsTarget, notes: v.notes.filter(n => n.p != null && n.s >= s0 && n.s < e0).map(n => { const c = JSON.parse(JSON.stringify(n)); delete c.id; delete c.ly; c.s = n.s - s0; c.d = Math.min(n.d, e0 - n.s); return c; }) }; }) };
    if (cut) { const ed = rngVis(r, true); if (ed.length) commit(() => { ed.forEach(vi => clearIn(voiceOf(vi), s0, e0)); E.range = { ...r }; }); }
    else if (!E.range) setRange(r.av, r.ab, r.hv, r.hb);
    const nn = CLIP.voices.reduce((a, x) => a + x.notes.length, 0);
    opts.toast && opts.toast(`${CLIP.bars}마디 · 보표 ${CLIP.voices.length}개 · 음 ${nn}개를 ${cut ? '잘라냈어요' : '복사했어요'} — 붙일 마디의 음표를 고르고 Ctrl+V`);
  }
  function pasteClip() {
    if (!CLIP) return opts.toast && opts.toast('먼저 마디를 고르고 Ctrl+C로 복사해요');
    const r = curRange(); if (!r) return opts.toast && opts.toast('붙일 마디의 음표를 눌러 골라요');
    const s0 = C.barStart(r.b0), end = E.model.end ?? C.barStart(E.model.bars), e0 = Math.min(end, s0 + CLIP.len);
    if (e0 <= s0) return opts.toast && opts.toast('붙일 자리가 없어요');
    const vs = E.model.voices, pairs = []; let skip = 0;
    CLIP.voices.forEach((cv, k) => { const vi = r.v0 + k, v = vs[vi]; if (!v || !v.editable || !!v.drum !== cv.drum) { skip++; return; } pairs.push({ v, cv }); });
    if (!pairs.length) return opts.toast && opts.toast(CLIP.voices[0] && CLIP.voices[0].drum ? '드럼 마디는 드럼 보표에만 붙여요' : '이 보표에는 붙일 수 없어요(드럼·고칠 수 없는 파트)');
    commit(() => {
      pairs.forEach(({ v, cv }) => {
        clearIn(v, s0, e0);
        cv.notes.forEach(n => { const s1 = s0 + n.s; if (s1 >= e0) return; const m = JSON.parse(JSON.stringify(n)); m.s = s1; m.d = Math.max(1, Math.min(n.d, e0 - s1)); if (v.lyricsTarget) { m.id = C.uid(); m.lx = cv.lyr && n.lx ? n.lx : 'n'; } else delete m.lx; v.notes.push(m); });
        v.notes.sort((a, b) => a.s - b.s);
      });
      const b1 = C.barOf(e0 - 1); E.range = { av: r.v0, ab: r.b0, hv: r.v0 + CLIP.voices.length - 1, hb: b1, v0: r.v0, v1: Math.min(vs.length - 1, r.v0 + CLIP.voices.length - 1), b0: r.b0, b1 }; E.sel = null;
    });
    const cutEnd = s0 + CLIP.len > end;
    opts.toast && opts.toast(`${barName(r.b0)}부터 ${CLIP.bars}마디를 붙였어요${skip ? ` · 맞지 않는 보표 ${skip}개는 건너뜀` : ''}${cutEnd ? ' · 악보 끝을 넘는 부분은 덜었어요' : ''}${pairs.some(x => x.v.lyricsTarget) ? ' — 노래 보표는 가사 줄의 글자가 새 음표에 차례로 붙어요' : ''}`);
  }
  function clearRange() {
    const r = E.range; if (!r) return; const ed = rngVis(r, true); if (!ed.length) return;
    const { s: s0, e: e0 } = rngSpan(r); commit(() => { ed.forEach(vi => clearIn(voiceOf(vi), s0, e0)); });
  }
  function moveRange(kind, dir) { // 범위 안 음 옮기기: step 음계 한 칸(그 자리 조표대로) · oct 옥타브 · semi 반음
    const r = E.range; if (!r) return; const { s: s0, e: e0 } = rngSpan(r);
    const ed = rngVis(r, true).filter(vi => !voiceOf(vi).drum); if (!ed.length) return opts.toast && opts.toast('드럼은 높이를 바꾸지 않아요');
    commit(() => { ed.forEach(vi => voiceOf(vi).notes.forEach(n => {
      if (n.p == null || n.s < s0 || n.s >= e0) return;
      let np = n.p;
      if (kind === 'oct') np += 12 * dir; else if (kind === 'semi') np += dir;
      else { const k = C.KEYS[keyHere(n.s)] || C.KEYS.C, sc = C.MAJOR.map(x => (k.tonic + x) % 12); np = n.p; do { np += dir; } while (!sc.includes(C.pc(np)) && Math.abs(np - n.p) < 3); }
      np = Math.max(21, Math.min(108, np)); const dd = np - n.p; n.p = np; if (n.chord) n.chord = n.chord.map(x => x + dd);
    })); });
  }
  function selectAll() { const vi = E.sel ? E.sel.vi : E.range ? E.range.v0 : 0; setRange(vi, minBar(), vi, maxBar()); }
  function collapse(last) { // ←→: 범위를 풀고 첫·끝 음표로
    const r = E.range; E.range = null; const { s: s0, e: e0 } = rngSpan(r);
    const list = E.marks.filter(m => m.vi === r.v0 && !m.q.tiePrev && m.q.s >= s0 && m.q.s < e0).sort((a, b) => a.q.s - b.q.s);
    const m = last ? list[list.length - 1] : list[0];
    E.sel = m ? (m.q.p == null ? { vi: m.vi, s: m.q.s, d: m.q.d } : { vi: m.vi, ref: m.q.ref }) : null; paintSel();
  }
  function rangeKey(e) {
    const code = e.code, go = f => { e.preventDefault(); f(); return true; };
    if (e.key === 'Escape') return go(() => { E.range = null; paintSel(); });
    if (e.shiftKey && e.altKey && e.key === 'ArrowUp') return go(() => extendRange(0, -1));
    if (e.shiftKey && e.altKey && e.key === 'ArrowDown') return go(() => extendRange(0, 1));
    if (e.shiftKey && (e.key === 'ArrowLeft' || code === 'BracketLeft')) return go(() => extendRange(-1));
    if (e.shiftKey && (e.key === 'ArrowRight' || code === 'BracketRight')) return go(() => extendRange(1));
    if (e.key === 'ArrowLeft') return go(() => collapse(false));
    if (e.key === 'ArrowRight') return go(() => collapse(true));
    if (e.key === 'ArrowUp') return go(() => moveRange(e.shiftKey ? 'oct' : 'step', 1));
    if (e.key === 'ArrowDown') return go(() => moveRange(e.shiftKey ? 'oct' : 'step', -1));
    if (e.key === '+' || code === 'NumpadAdd') return go(() => moveRange('semi', 1));
    if (e.key === '-' || code === 'NumpadSubtract' || code === 'Minus') return go(() => moveRange('semi', -1));
    if (e.key === 'Delete' || e.key === 'Backspace' || code === 'KeyR') return go(clearRange);
    return false;
  }
  function dot() { // . 점: 1.5배(점음표면 점을 뗀다)
    const s = E.sel; if (!s || !s.ref) return; const d = s.ref.d;
    if (d % 3 === 0 && [3, 6, 12].includes(d)) return setLen(d / 3 * 2);
    if (d % 2) return opts.toast && opts.toast('16분음표에는 점을 붙일 수 없어요(가장 짧은 칸이 16분)');
    const v = voiceOf(s.vi), r = room(v, s.ref.s, s.ref);
    if (d * 1.5 > r) return opts.toast && opts.toast('뒤에 자리가 없어 점을 붙일 수 없어요');
    setLen(d * 1.5);
  }
  function tie(back = false) { // = · T 붙임줄: 같은 높이로 이어지는 음과 하나로
    const s = E.sel; if (!s || !s.ref) return;
    const v = voiceOf(s.vi), list = sorted(v), i = list.indexOf(s.ref);
    const a = back ? list[i - 1] : s.ref, b = back ? s.ref : list[i + 1];
    if (!a || !b || a === b) return opts.toast && opts.toast(back ? '앞 음표가 없어요' : '뒤 음표가 없어요');
    if (a.p !== b.p || String(a.chord || '') !== String(b.chord || '')) return opts.toast && opts.toast('붙임줄은 같은 높이 음끼리만 — 높이를 먼저 맞춰요');
    if (a.s + a.d !== b.s) return opts.toast && opts.toast('사이에 쉼표가 있어 붙일 수 없어요');
    commit(() => { a.d += b.d; v.notes.splice(v.notes.indexOf(b), 1); E.sel = { vi: s.vi, ref: a }; });
  }
  function insertLen(d) { // Shift+3~7: 고른 자리 앞에 끼워 넣기(뒤 음들은 다음 쉼표까지 밀린다)
    const s = E.sel; if (!s) return; const v = voiceOf(s.vi); if (v.drum) return;
    const at = cur0(), list = sorted(v), end = E.model.end ?? C.barStart(E.model.bars);
    let k = list.findIndex(n => n.s >= at); if (k < 0) k = list.length;
    let c = at, j = k; while (j < list.length && list[j].s - c < d) { c = Math.max(c, list[j].s + list[j].d); j++; }
    if ((j < list.length ? list[j].s : end) - c < d) return opts.toast && opts.toast('뒤에 밀어 낼 쉼표 자리가 없어요');
    const p = s.ref ? s.ref.p : prevPitch(v, at); E.len = d;
    commit(() => {
      for (let q = k; q < j; q++) list[q].s += d;
      const n = { p, s: at, d }; if (v.lyricsTarget) { n.id = C.uid(); n.lx = 'n'; }
      v.notes.push(n); v.notes.sort((x, y) => x.s - y.s); E.sel = { vi: s.vi, ref: n };
    });
  }
  function pull() { // Shift+Delete: 지우고 바로 뒤에 붙은 음들을 앞으로 당긴다
    const s = E.sel; if (!s || !s.ref) return; const v = voiceOf(s.vi), n = s.ref, list = sorted(v), i = list.indexOf(n);
    commit(() => {
      let e = n.s + n.d; const d = n.d;
      for (let q = i + 1; q < list.length && list[q].s === e; q++) { e = list[q].s + list[q].d; list[q].s -= d; }
      v.notes.splice(v.notes.indexOf(n), 1);
      const nx = list[i + 1]; E.sel = nx && nx.s === n.s ? { vi: s.vi, ref: nx } : { vi: s.vi, s: n.s, d };
    });
  }
  function keyHelp(show) {
    const box = host.querySelector('.ed-keyhelp'); show = show ?? box.hidden; box.hidden = !show;
    host.querySelector('.ed-keys') && host.querySelector('.ed-keys').classList.toggle('on', show);
    if (!show || box.dataset.done) return; box.dataset.done = 1;
    const R = [['이동', [['← →', '앞·뒤 음표(쉼표)'], ['[ ]', '앞·뒤 마디'], ['Home End', '처음·끝'], ['Alt+↑↓', '위·아래 보표(파트)'], ['Esc', '고르기 풀기']]],
      ['높이', [['↑ ↓', '음계 한 칸(조표대로)'], ['Shift+↑↓', '옥타브'], ['A~G', '음이름(조표대로, 가까운 옥타브)'], ['+ −', '반음 올림·내림'], ['N', '제자리표'], ['MIDI 건반', '누른 음으로']]],
      ['길이', [['3 4 5 6 7', '16분·8분·4분·2분·온음표 — 바꾸고 다음으로'], ['.', '점(한 번 더 누르면 뗌)'], ['= 또는 T', '붙임줄(뒤 같은 음과 하나로)'], ['Shift+T', '앞 음과 붙임줄'], ['Shift+3~7', '그 길이를 앞에 끼워 넣기(뒤는 밀림)']]],
      ['표시(X)', [['X', '표시 창 — 고른 음표·마디 범위에'], ['S · A · T · M · F', '스타카토 · 악센트 · 테누토 · 마르카토 · 늘임표'], ['1~6', 'pp · p · mp · mf · f · ff'], ['< · >', '크레센도 · 디크레센도'], ['L', '이음줄'], ['Del', '표시 지우기']]],
      ['마디 복사(선택 도구)', [['Shift+클릭 · Shift+←→', '마디 범위 고르기'], ['Shift+[ ]', '범위 한 마디씩 늘이기·줄이기'], ['Shift+Alt+↑↓', '위·아래 보표까지'], ['Ctrl+C · Ctrl+X · Ctrl+V', '복사 · 잘라내기 · 붙이기(6·8단계 서로)'], ['Ctrl+A', '그 보표 전체'], ['↑↓ · Shift+↑↓ · + −', '범위 전체를 음계·옥타브·반음'], ['Del', '범위 비우기'], ['← → · Esc', '범위 풀기']]],
      ['넣기·지우기', [['쉼표에서 A~G·↑↓', '지난 길이로 새 음'], ['Enter', '다음으로(쉼표면 새 음)'], ['Del · Backspace · R', '쉼표로'], ['Shift+Delete', '지우고 뒤 음들을 당김'], ['Ctrl+Z · Ctrl+Y', '되돌리기 · 다시 하기'], ['Space', '듣기'], ['L', '가사 입력']]]];
    box.innerHTML = `<div class="ed-kh-h"><b>⌨ 키보드로 음표 고치기</b><small>피날레 스피디 엔트리처럼 — 높이를 고르고, 길이 숫자를 누르면 다음 음표로 넘어가요</small><button type="button" data-e="keys" aria-label="닫기">✕</button></div><div class="ed-kh-g">` +
      R.map(([h, rows]) => `<div><h5>${h}</h5><dl>${rows.map(([k, t]) => `<dt>${k.split(' ').map(x => /[가-힣]|^·$/.test(x) ? `<span>${x}</span>` : `<kbd>${x}</kbd>`).join(' ')}</dt><dd>${t}</dd>`).join('')}</dl></div>`).join('') + '</div>';
  }
  // 휴대폰: 편집 도구를 접어 악보가 바로 보이게(v37) — 펴 두면 다음에도 펴진 채로
  function foldTools(on, remember) {
    host.classList.toggle('ed-folded', on);
    const fb = host.querySelector('.ed-fold'); fb.setAttribute('aria-expanded', String(!on)); fb.textContent = on ? '편집 도구 ▾' : '도구 접기 ▴';
    if (remember) try { localStorage.setItem('livescore-tools', on ? 'fold' : 'open'); } catch (x) { }
  }
  try { foldTools(!opts.lyricOnly && innerWidth <= 720 && localStorage.getItem('livescore-tools') !== 'open'); } catch (x) { foldTools(!opts.lyricOnly && innerWidth <= 720); }
  host.querySelector('.ed-keyhelp').addEventListener('click', e => { if (e.target.closest('[data-e=keys]')) keyHelp(false); });
  host.querySelector('.ed-bar').addEventListener('click', e => {
    active = api;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.view) return setView(b.dataset.view);
    if (b.dataset.sp) return setSpeed(+b.dataset.sp);
    if (b.dataset.len) return setLen(+b.dataset.len);
    const a = b.dataset.e;
    if (a === 'fold') return foldTools(!host.classList.contains('ed-folded'), true);
    if (a === 'undo') return undo();
    if (a === 'redo') return redo();
    if (a === 'keys') return keyHelp();
    if (a === 'lyric') return LY.on ? lyClose() : lyStart();
    if (a === 'print') return printMenu(b);
    if (a === 'keysig') return keyMenu(b);
    if (a === 'timesig') return meterMenu(b);
    if (a === 'quant') return quantMenu(b);
    if (a === 'marks') return marksMenu(b);
    if (a === 'concert') { E.concert = !E.concert; try { localStorage.setItem('livescore-concert', E.concert ? '1' : '0'); } catch (x) { } render(); opts.toast && opts.toast(E.concert ? '실음 악보 — 모든 파트를 소리 나는 음으로' : '이조 악보 — 이조 악기는 기보음(연주자가 읽는 음)과 그 조표로'); return; }
    if (a === 'playall') { opts.onPlay && opts.onPlay(E.model.start ?? 0, b, E.speed); if (SND.isPlaying()) follow(); else endFollow(); return; }
    if (a === 'copy') return copyRange(false);
    if (a === 'paste') return pasteClip();
    if (E.range) { // 마디 범위가 골라져 있으면 범위 전체에
      if (a === 'up') return moveRange('semi', 1); if (a === 'down') return moveRange('semi', -1);
      if (a === 'oup') return moveRange('oct', 1); if (a === 'odown') return moveRange('oct', -1);
      if (a === 'del') return clearRange();
      if (a === 'play') { opts.onPlay && opts.onPlay(C.barStart(E.range.b0), b, E.speed); if (SND.isPlaying()) follow(); else endFollow(); return; }
      if (b.dataset.len) return;
    }
    if (!E.sel && a !== 'play') return opts.toast && opts.toast('먼저 악보에서 음표를 눌러 골라요');
    if (a === 'up') pitch(1); if (a === 'down') pitch(-1);
    if (a === 'oup') pitch(12); if (a === 'odown') pitch(-12);
    if (a === 'del') del();
    if (a === 'play') { const at = E.sel ? C.barStart(C.barOf(E.sel.ref ? E.sel.ref.s : E.sel.s)) : 0; opts.onPlay && opts.onPlay(at, b, E.speed); if (SND.isPlaying()) follow(); else endFollow(); }
  });
  host.addEventListener('pointerdown', () => { active = api; });
  scoreEl.addEventListener('pointerdown', e => { E.shift = e.shiftKey; }, true);
  dragPan(scoreEl, () => E.view === 'scroll', () => { E.dragged = Date.now(); });
  let bsT = 0; const barShowSoon = () => { if (bsT) return; bsT = requestAnimationFrame(() => { bsT = 0; if (host.offsetParent) barShow(); }); };
  window.addEventListener('scroll', () => { if (E.view !== 'scroll') barShowSoon(); }, { passive: true });
  window.addEventListener('resize', () => { E.bp = null; barShowSoon(); });
  { const inp = host.querySelector('.ed-barin');
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); goBarNo(+inp.value || 1); inp.blur(); } if (e.key === 'Escape') { inp.blur(); barShow(); } });
    inp.addEventListener('change', () => goBarNo(+inp.value || 1));
    inp.addEventListener('focus', () => inp.select()); }
  function onKey(e) {
    if (active !== api || !host.offsetParent || e.target.closest('input,textarea,select')) return false;
    if (host.querySelector('.ed-mkpop') && markKey(e)) return true; // 표시 창이 열려 있으면 한 글자 단축키
    if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey))) { e.preventDefault(); redo(); return true; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return true; }
    if (e.key === '?' && !E.sel) { e.preventDefault(); keyHelp(); return true; }
    if (e.key === ' ') { e.preventDefault(); host.querySelector(E.sel || E.range ? '[data-e=play]' : '[data-e=playall]').click(); return true; }
    // 마디 복사·붙이기(Ctrl+C·X·V · Ctrl+A) — 한글 입력 중에도 되게 자판 자리(code)로
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (E.sel || E.range)) {
      if (e.code === 'KeyC') { e.preventDefault(); copyRange(false); return true; }
      if (e.code === 'KeyX') { e.preventDefault(); copyRange(true); return true; }
      if (e.code === 'KeyV') { e.preventDefault(); pasteClip(); return true; }
      if (e.code === 'KeyA') { e.preventDefault(); selectAll(); return true; }
    }
    if (E.range && !e.ctrlKey && !e.metaKey && rangeKey(e)) return true;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && E.view === 'page') { e.preventDefault(); printMenu(host.querySelector('.ed-prbtn')); return true; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyL' && opts.lyric && lyVoice() >= 0) { e.preventDefault(); lyStart(); return true; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyK' && opts.keyMap) { e.preventDefault(); keyMenu(host.querySelector('.ed-ksbtn')); return true; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyQ') { e.preventDefault(); quantMenu(host.querySelector('.ed-qbtn')); return true; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyX' && (E.sel || E.range)) { e.preventDefault(); marksMenu(host.querySelector('.ed-mkbtn')); return true; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyM' && opts.meterMap) { e.preventDefault(); meterMenu(host.querySelector('.ed-tsbtn')); return true; }
    if (!E.sel) return false;
    if (e.ctrlKey || e.metaKey) return false; // 브라우저 단축키(탭 바꾸기 등)는 그대로
    const s = E.sel, v = voiceOf(s.vi), code = e.code, num = /^(Digit|Numpad)(\d)$/.exec(code), d = num ? +num[2] : null;
    const go = (f) => { e.preventDefault(); f(); return true; };
    // 마디 범위 시작: Shift+←→ · Shift+[ ] · Shift+Alt+↑↓
    if (e.shiftKey && e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) return go(() => extendRange(0, e.key === 'ArrowUp' ? -1 : 1));
    if (e.shiftKey && !e.altKey && (e.key === 'ArrowLeft' || code === 'BracketLeft')) return go(() => extendRange(-1));
    if (e.shiftKey && !e.altKey && (e.key === 'ArrowRight' || code === 'BracketRight')) return go(() => extendRange(1));
    // 이동
    if (e.key === 'ArrowUp' && e.altKey) return go(() => goVoice(-1));
    if (e.key === 'ArrowDown' && e.altKey) return go(() => goVoice(1));
    if (e.key === 'ArrowLeft') return go(() => move(-1));
    if (e.key === 'ArrowRight') return go(() => move(1));
    if (e.key === '[' || code === 'BracketLeft') return go(() => goBar(-1));
    if (e.key === ']' || code === 'BracketRight') return go(() => goBar(1));
    if (e.key === 'Home') return go(() => goEdge(false));
    if (e.key === 'End') return go(() => goEdge(true));
    if (e.key === 'Escape') { E.sel = null; paintSel(); keyHelp(false); return true; }
    // 높이: ↑↓ 음계 한 칸(조표대로) · Shift 옥타브 · A~G 음이름 · +/− 반음 · N 제자리
    const ref = s.ref ? s.ref.p : prevPitch(v, s.s);
    if (e.key === 'ArrowUp') return go(() => e.shiftKey ? pitch(12) : (v.drum ? pitch(1) : setPitch(s.ref ? stepPitch(ref, 1) : ref)));
    if (e.key === 'ArrowDown') return go(() => e.shiftKey ? pitch(-12) : (v.drum ? pitch(-1) : setPitch(s.ref ? stepPitch(ref, -1) : ref)));
    const L = /^Key([A-G])$/.exec(code);
    if (L && !e.altKey && !e.shiftKey) return go(() => setPitch(letterPitch(L[1], ref)));
    if (e.key === '+' || code === 'NumpadAdd') return go(() => pitch(1));
    if (e.key === '-' || e.key === '_' || code === 'NumpadSubtract' || code === 'Minus') return go(() => pitch(-1));
    if (code === 'KeyN' && !e.shiftKey) return go(natural);
    // 길이: 3~7(스피디와 같은 자리) — 바꾸고 다음으로 · Shift면 앞에 끼워 넣기
    if (d != null && !e.altKey) {
      const len = { 3: 1, 4: 2, 5: 4, 6: 8, 7: 16 }[d];
      if (!len) return go(() => opts.toast && opts.toast(d === 1 || d === 2 ? '16분음표보다 짧은 음은 쓰지 않아요(3 = 16분음표)' : d === 8 ? '겹온음표는 쓰지 않아요(7 = 온음표)' : '3 16분 · 4 8분 · 5 4분 · 6 2분 · 7 온음표'));
      return go(() => e.shiftKey ? insertLen(len) : setLen(len, true));
    }
    if (e.key === '.' || code === 'Period' || code === 'NumpadDecimal') return go(dot);
    if (e.key === '=' || (code === 'KeyT' && !e.shiftKey)) return go(() => tie(false));
    if (code === 'KeyT' && e.shiftKey) return go(() => tie(true));
    // 넣기·지우기
    if (e.key === 'Enter') return go(() => { if (!s.ref && !v.drum) { setPitch(ref); } else advance(); });
    if ((e.key === 'Delete' || e.key === 'Backspace') && e.shiftKey) return go(pull);
    if (e.key === 'Delete' || e.key === 'Backspace' || code === 'KeyR') return go(del);
    return false;
  }
  function avgPerBar(marks, bars) {
    const per = new Map(); marks.forEach(m => { const k = m.vi + ':' + m.bar; per.set(k, (per.get(k) || 0) + 1); });
    let mx = 0; for (let b = 0; b < bars; b++) { let t = 0; E.model.voices.forEach((v, vi) => { t = Math.max(t, per.get(vi + ':' + b) || 0); }); mx += t; }
    return mx / Math.max(1, bars);
  }
  // 재생 위치(16분음표) → 악보 위 x 좌표, 줄
  function timeline() {
    const cr = scoreEl.getBoundingClientRect(), sl = scoreEl.scrollLeft, st = scoreEl.scrollTop;
    const pts = new Map(), lines = new Map();
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.left - cr.left + sl, y: r.top - cr.top + st, r: r.right - cr.left + sl, b: r.bottom - cr.top + st }; };
    E.marks.forEach(m => {
      const el = elsOf(m)[0]; if (!el) return;
      const lc = [...el.classList].find(c => /^abcjs-l\d+$/.test(c)); const line = lc ? +lc.slice(7) : 0;
      const b = box(el); const cur = pts.get(m.q.s);
      if (!cur || b.x < cur.x) pts.set(m.q.s, { s: m.q.s, x: b.x, line });
      m.el = el;
    });
    scoreEl.querySelectorAll('.abcjs-staff, .abcjs-note, .abcjs-rest, .abcjs-bar').forEach(el => {
      const lc = [...el.classList].find(c => /^abcjs-l\d+$/.test(c)); if (!lc) return;
      const line = +lc.slice(7), b = box(el), L = lines.get(line);
      if (!L) lines.set(line, { top: b.y, bot: b.b, right: b.r }); else { L.top = Math.min(L.top, b.y); L.bot = Math.max(L.bot, b.b); L.right = Math.max(L.right, b.r); }
    });
    // 강조할 음표: 시작 순서대로(재생 중에는 바뀐 것만 고친다)
    const hl = E.marks.filter(m => m.el && m.q.p != null).map(m => ({ s: m.q.s, e: m.q.s + m.q.d, el: m.el })).sort((a, b) => a.s - b.s);
    E.tl = { pts: [...pts.values()].sort((a, b) => a.s - b.s), lines, hl, k: 0, on: new Set(), last: -1 };
  }
  function highlight(pos) {
    const T = E.tl;
    if (pos < T.last) { T.on.forEach(x => x.el.classList.remove('ed-play')); T.on.clear(); T.k = 0; } // 뒤로 갔으면 처음부터
    T.last = pos;
    while (T.k < T.hl.length && T.hl[T.k].s <= pos) { const h = T.hl[T.k++]; if (pos < h.e) { h.el.classList.add('ed-play'); T.on.add(h); } }
    T.on.forEach(h => { if (pos >= h.e) { h.el.classList.remove('ed-play'); T.on.delete(h); } });
  }
  function place(pos) {
    if (!E.tl) timeline();
    const { pts, lines } = E.tl; if (!pts.length) return;
    let i = 0; while (i < pts.length - 1 && pts[i + 1].s <= pos) i++;
    const a = pts[i], b = pts[i + 1];
    const L = lines.get(a.line) || { top: 0, bot: scoreEl.scrollHeight, right: a.x + 40 };
    const xEnd = b && b.line === a.line ? b.x : L.right;
    const sEnd = b ? b.s : E.model.end ?? C.barStart(E.model.bars);
    const t = Math.max(0, Math.min(1, (pos - a.s) / Math.max(1, sEnd - a.s)));
    const x = a.x + (xEnd - a.x) * t;
    const c = cursor(); c.hidden = false;
    c.style.transform = `translate(${x - 1}px, ${L.top - 6}px)`; c.style.height = (L.bot - L.top + 12) + 'px';
    // 지금 나는 음 강조(바뀐 음표만)
    highlight(pos);
    // 화면 따라가기
    if (E.view === 'scroll') {
      const want = Math.max(0, Math.round(x - scoreEl.clientWidth * .3));
      if (Math.abs(scoreEl.scrollLeft - want) >= 1) scoreEl.scrollLeft = want;
      if (!E.shown) { E.shown = true; const r = scoreEl.getBoundingClientRect(); if (r.bottom < 80 || r.top > window.innerHeight - 80) scoreEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }
    else if (E.lastLine !== a.line) {
      E.lastLine = a.line;
      const top = scoreEl.getBoundingClientRect().top + window.scrollY + L.top;
      const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 120;
      const bar = host.querySelector('.ed-bar').offsetHeight || 0;
      const want = top - hdr - bar - 40;
      if (top - window.scrollY < hdr + bar + 20 || top + (L.bot - L.top) - window.scrollY > window.innerHeight - 110) window.scrollTo({ top: want, behavior: 'smooth' });
    }
  }
  function endFollow() {
    E.follow = false; E.lastLine = null;
    const c = cursor(); if (c) c.hidden = true;
    const clr = () => scoreEl.querySelectorAll('.ed-play').forEach(e => e.classList.remove('ed-play'));
    clr(); requestAnimationFrame(clr);
    host.classList.remove('following');
  }
  function follow() {
    E.follow = true; E.lastLine = null; E.tl = null; E.shown = false; host.classList.add('following');
    const tick = () => {
      if (!E.follow) return;
      const pos = SND.position();
      if (pos == null || !SND.isPlaying()) { endFollow(); return; }
      place(pos); requestAnimationFrame(tick);
    };
    requestAnimationFrame(() => requestAnimationFrame(tick));
  }
  function setView(v) {
    E.view = v; try { localStorage.setItem('livescore-view', v); } catch (x) { }
    const was = E.follow; render(); if (was) { E.tl = null; }
  }
  // ── 타이프 인 스코어(가사 입력) — 피날레처럼 음표 아래에 바로 쳐 넣는다 ──
  // 띄어쓰기·Enter·Tab → 다음 음표, Shift+Tab·← → 앞 음표, - 붙임표(영어 음절), _ 앞 글자 늘이기, 빈 칸에서 ⌫ 앞 음표, Esc 끝
  const LY = { on: false, box: null, inp: null, orig: '' };
  function lyVoice() { const m = E.model; return m ? m.voices.findIndex(v => v.lyricsTarget && v.editable) : -1; }
  function lyNotes(vi) { const seen = new Set(), out = []; E.marks.forEach(m => { if (m.vi === vi && m.q.p != null && !m.q.tiePrev && m.q.ref && !seen.has(m.q.ref)) { seen.add(m.q.ref); out.push(m.q.ref); } }); return out; }
  function lyStart() {
    const vi = lyVoice(); if (vi < 0 || !opts.lyric) return;
    if (!E.sel || E.sel.vi !== vi || !E.sel.ref) {
      const ns = lyNotes(vi), firstEmpty = ns.find(n => !opts.lyric.get(voiceOf(vi), n));
      const n = firstEmpty || ns[0]; if (!n) return opts.toast && opts.toast('노래 음표가 아직 없어요');
      E.sel = { vi, ref: n };
    }
    LY.on = true; host.classList.add('ly-mode'); host.querySelector('.ed-lybtn').classList.add('on');
    paintSel(); lyOpen();
    if (!LY.told) { LY.told = true; opts.toast && opts.toast('글자를 치고 띄어쓰기로 다음 음표 · Esc로 끝'); }
  }
  function lyClose() {
    if (LY.box) { lySave(); LY.box.remove(); LY.box = LY.inp = null; }
    LY.on = false; host.classList.remove('ly-mode'); const b = host.querySelector('.ed-lybtn'); if (b) b.classList.remove('on');
  }
  function lyOpen() {
    if (!LY.box) {
      LY.box = document.createElement('div'); LY.box.className = 'ed-lyin';
      LY.box.innerHTML = '<input type="text" autocomplete="off" spellcheck="false" aria-label="가사 한 글자"><small>띄어쓰기 다음 · Esc 끝</small>';
      host.appendChild(LY.box); LY.inp = LY.box.querySelector('input');
      LY.inp.addEventListener('keydown', lyKey);
      LY.inp.addEventListener('input', lyInput);
      LY.inp.addEventListener('blur', () => setTimeout(() => { if (LY.on && !LY.ptr && document.activeElement !== LY.inp) lySave(); }, 0));
    }
    const v = voiceOf(E.sel.vi), cur = opts.lyric.get(v, E.sel.ref) || '';
    LY.orig = cur; LY.inp.value = cur;
    lyPlace(); LY.inp.focus({ preventScroll: true }); LY.inp.select();
  }
  function lyPlace() {
    if (!LY.box || !E.sel || !E.sel.ref) return;
    const m = selMarks()[0], el = m && elsOf(m)[0]; if (!el) return;
    const hr = host.getBoundingClientRect(), r = el.getBoundingClientRect();
    const lc = [...el.classList].find(c => /^abcjs-l\d+$/.test(c));
    let bottom = r.bottom;
    if (lc) { // 그 음표가 놓인 보표의 아래 줄 밑(가사 자리)
      const cy = (r.top + r.bottom) / 2;
      let best = null; scoreEl.querySelectorAll('.abcjs-staff.' + lc).forEach(st => { const b = st.getBoundingClientRect(), d = cy < b.top ? b.top - cy : cy > b.bottom ? cy - b.bottom : 0; if (!best || d < best.d) best = { d, b }; });
      const staffB = best ? best.b.bottom : r.bottom;
      if (best) bottom = Math.max(staffB, r.bottom - 4);
      // 이미 가사 줄이 있으면 그 높이에 맞춘다
      const ly = [...scoreEl.querySelectorAll('.abcjs-lyric')].map(e => e.getBoundingClientRect().top).filter(t => t > staffB - 2 && t < staffB + 70);
      if (ly.length) bottom = Math.min(...ly) - 9;
    }
    const x = (r.left + r.right) / 2 - hr.left, y = bottom - hr.top + 6;
    LY.box.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    // 화면 밖이면 보이게
    if (E.view === 'scroll') { const sr = scoreEl.getBoundingClientRect(); if (r.left < sr.left + 60 || r.right > sr.right - 60) scoreEl.scrollLeft += r.left - sr.left - sr.width * .35; requestAnimationFrame(() => { if (!LY.box || !el.isConnected) return; const r2 = el.getBoundingClientRect(); LY.box.style.transform = `translate(${Math.round((r2.left + r2.right) / 2 - host.getBoundingClientRect().left)}px, ${Math.round(y)}px)`; }); }
    else { const vb = LY.box.getBoundingClientRect(), top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 120) + (host.querySelector('.ed-bar').offsetHeight || 0) + 30; if (r.top < top || vb.bottom > window.innerHeight - 100) window.scrollBy({ top: r.top - top - 40, behavior: 'smooth' }); }
  }
  function lySave(text) {
    if (!LY.inp || !E.sel || !E.sel.ref) return;
    const t = C.fixHangul(text != null ? text : LY.inp.value.trim()); // 갈라진 자모('ㅎㅏㄴ')는 한 음절로(v46)
    const v = voiceOf(E.sel.vi), n = E.sel.ref;
    if (t === (opts.lyric.get(v, n) || '')) return;
    commit(() => { const r = opts.lyric.set(v, n, t); if (r && r.long) opts.toast && opts.toast('한 음표에는 두 글자까지 붙여요'); });
    LY.orig = t;
  }
  function lyMove(dir) {
    const vi = E.sel.vi, ns = lyNotes(vi), i = ns.indexOf(E.sel.ref);
    const nx = ns[i + dir];
    if (!nx) { opts.toast && opts.toast(dir > 0 ? '마지막 음표예요' : '첫 음표예요'); LY.inp.value = opts.lyric.get(voiceOf(vi), E.sel.ref) || ''; LY.inp.select(); return; }
    E.sel = { vi, ref: nx }; paintSel(); lyOpen();
  }
  function lyKey(e) {
    if (e.isComposing || e.keyCode === 229) return; // 한글 조합 중에는 입력기가 먼저
    const val = LY.inp.value;
    const k = e.key;
    if (k === ' ' || k === 'Enter' || (k === 'Tab' && !e.shiftKey)) { e.preventDefault(); lySave(); lyMove(1); return; }
    if (k === 'Tab' && e.shiftKey) { e.preventDefault(); lySave(); lyMove(-1); return; }
    if (k === '-') { e.preventDefault(); if (val.trim()) { lySave(val.trim() + (opts.lyric.hyphen ? '-' : '')); lyMove(1); } return; }
    if (k === '_') { e.preventDefault(); const all = LY.inp.selectionStart === 0 && LY.inp.selectionEnd === val.length; if (val.trim() && !all) lySave(); else lySave('_'); lyMove(1); return; } // 글자가 통째로 골라져 있으면(처음 연 칸) 그 음을 앞 글자 늘임으로
    if (k === 'Escape') { e.preventDefault(); lyClose(); paintSel(); return; }
    if (k === 'Backspace' && !val) { e.preventDefault(); const v = voiceOf(E.sel.vi); if (opts.lyric.get(v, E.sel.ref)) lySave(''); else lyMove(-1); return; }
    if (k === 'ArrowLeft' && LY.inp.selectionStart === 0 && LY.inp.selectionEnd === 0) { e.preventDefault(); lySave(); lyMove(-1); return; }
    if (k === 'ArrowRight' && LY.inp.selectionStart === val.length) { e.preventDefault(); lySave(); lyMove(1); return; }
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); lyClose(); undo(); return; }
  }
  function lyInput(e) { // 입력기가 조합을 끝내며 넣은 띄어쓰기·붙임표
    if (e.isComposing) return;
    const val = LY.inp.value;
    if (/\s$/.test(val)) { const t = val.trim(); LY.inp.value = t; lySave(t); lyMove(1); }
    else if (/^.+-$/.test(val)) { const t = val.slice(0, -1).trim(); lySave(t + (opts.lyric.hyphen ? '-' : '')); lyMove(1); }
  }
  document.addEventListener('pointerdown', e => { if (LY.on && !host.contains(e.target)) lyClose(); });
  // 악보를 누르는 동안에는 저장을 미룬다(누른 음표로 옮겨 가며 저장) — 음표가 아닌 곳이면 저장하고 입력 칸으로 돌아온다
  scoreEl.addEventListener('pointerdown', () => { if (LY.on) LY.ptr = true; }, true);
  document.addEventListener('pointerup', () => { if (!LY.ptr) return; setTimeout(() => { LY.ptr = false; if (LY.on && LY.inp && document.activeElement !== LY.inp) { lySave(); if (LY.inp) LY.inp.focus({ preventScroll: true }); } }, 80); });

  // ── 인쇄: 총보 · 파트보(파트마다 새 쪽, 빈 마디는 여러 마디 쉼표로, 이조 악기는 기보음으로) ──
  function partGroups() {
    const out = [];
    (E.model ? E.model.voices : []).forEach((v, i) => {
      const last = out[out.length - 1];
      if (v.group && last && last.group === v.group) { last.vs.push(v); return; }
      out.push({ group: v.group || null, name: (v.name || '').replace(/\s*\(\d+명\)$/, '') || `파트 ${out.length + 1}`, full: v.name, vs: [v], i });
    });
    return out;
  }
  // ── 퀀타이즈(피날레 '다시 기보'처럼): 음 시작·끝을 가장 짧은 음 칸에 맞추고, 겹친 음을 자르고, 짧은 쉼표를 메운다 ──
  function quantizeNotes(notes, g, fill, keepShort, mono = false) { // mono: 노래(글자가 붙은 음은 하나도 버리지 않는다)
    const out = notes.filter(n => n.d > 0).map(n => {
      let a = Math.round(n.s / g) * g, e = Math.round((n.s + n.d) / g) * g;
      if (e <= a) e = a + g;
      return { n, a, e };
    }).sort((x, y) => x.a - y.a || y.e - x.e);
    // 같은 자리에 둘 이상: 화음이면 하나로(가장 높은 음 = 대표), 아니면 긴 쪽
    const merged = [];
    out.forEach(x => {
      const prev = merged[merged.length - 1];
      if (prev && mono && x.a <= prev.a) { x.a = prev.a + g; if (x.e <= x.a) x.e = x.a + g; merged.push(x); return; } // 노래: 같은 칸이면 다음 칸으로
      if (prev && prev.a === x.a) { if (x.n.p != null && prev.n.p != null) { const ps = [...new Set([...(prev.n.chord || [prev.n.p]), ...(x.n.chord || [x.n.p])])].sort((p, q) => p - q); prev.chord = ps.length > 1 ? ps : null; prev.top = ps[ps.length - 1]; prev.e = Math.max(prev.e, x.e); } return; }
      merged.push(x);
    });
    for (let i = 0; i < merged.length; i++) {
      const x = merged[i], nx = merged[i + 1];
      if (nx && x.e > nx.a) x.e = nx.a; // 겹침은 다음 음 앞에서 자른다
      if (fill && nx && nx.a - x.e > 0 && nx.a - x.e <= fill && C.barOf(x.a) === C.barOf(nx.a - 1)) x.e = nx.a; // 짧은 쉼표는 앞 음을 늘여 메운다(마디 안에서)
    }
    return merged.filter(x => x.e > x.a && (mono || keepShort || x.e - x.a >= g)).map(x => {
      const n = x.n; n.s = x.a; n.d = x.e - x.a;
      if (x.chord) { n.chord = x.chord; n.p = x.top; } return n;
    });
  }
  // ── 표시(v27, 피날레 아티큘레이션·표현 도구처럼): 고른 음표 또는 고른 마디 범위에 ──
  function markTargets() {
    if (E.range) { const { s: s0, e: e0 } = rngSpan(E.range); return rngVis(E.range, true).map(vi => ({ vi, notes: sorted(voiceOf(vi)).filter(n => n.p != null && n.s >= s0 && n.s < e0) })).filter(t => t.notes.length); }
    if (E.sel && E.sel.ref) return [{ vi: E.sel.vi, notes: [E.sel.ref] }];
    return [];
  }
  function spanOf(t) { // 헤어핀·이음줄은 두 음 이상 — 한 음만 골랐으면 그 마디 끝까지(없으면 다음 음까지)
    if (t.notes.length > 1) return t.notes;
    const all = sorted(voiceOf(t.vi)).filter(n => n.p != null), n0 = t.notes[0], i = all.indexOf(n0), b = C.barOf(n0.s);
    const inBar = all.filter((n, j) => j >= i && C.barOf(n.s) === b);
    return inBar.length > 1 ? inBar : all.slice(i, i + 2);
  }
  function applyMark(k) {
    const T = markTargets(); if (!T.length) return opts.toast && opts.toast('음표를 고르거나 Shift+→로 마디를 골라요');
    let msg = '';
    const ok = commit(() => {
      if (ART_NAME[k]) {
        const on = !T.every(t => t.notes.every(n => (n.art || []).includes(k)));
        T.forEach(t => t.notes.forEach(n => { let a = (n.art || []).filter(x => x !== k); if (on) { if (k === 'acc') a = a.filter(x => x !== 'marc'); if (k === 'marc') a = a.filter(x => x !== 'acc'); a.push(k); } if (a.length) n.art = a; else delete n.art; }));
        msg = `${ART_NAME[k]} ${on ? '붙였어요' : '뗐어요'}`;
      } else if (DYNS.includes(k)) {
        T.forEach(t => { const n = t.notes[0]; if (n.dy === k && T.length === 1) delete n.dy; else n.dy = k; });
        msg = `셈여림 ${k}`;
      } else if (k === '<' || k === '>') {
        T.forEach(t => { const ns = spanOf(t); if (ns.length < 2) return; ns.forEach(n => { delete n.hp; delete n.hpE; }); ns[0].hp = k; ns[ns.length - 1].hpE = k; });
        msg = k === '<' ? '크레센도(점점 세게)' : '디크레센도(점점 여리게)';
      } else if (k === 'slur') {
        const on = !T.every(t => { const ns = spanOf(t); return ns[0].slS && ns[ns.length - 1].slE; });
        T.forEach(t => { const ns = spanOf(t); if (voiceOf(t.vi).drum || ns.length < 2) return; ns.forEach(n => { delete n.slS; delete n.slE; }); if (on) { ns[0].slS = 1; ns[ns.length - 1].slE = 1; } });
        msg = on ? '이음줄을 그었어요' : '이음줄을 지웠어요';
      } else if (k === 'clear') {
        T.forEach(t => t.notes.forEach(n => { ['art', 'dy', 'hp', 'hpE', 'slS', 'slE'].forEach(x => delete n[x]); }));
        msg = '표시를 모두 지웠어요';
      } else return false;
    });
    if (ok !== false && msg && opts.toast) opts.toast(msg + (E.range ? ` — ${E.range.b1 - E.range.b0 + 1}마디` : ''));
  }
  function markKey(e) {
    const c = e.code, pop = host.querySelector('.ed-mkpop'), close = () => pop && pop.remove(), go = k => { e.preventDefault(); close(); applyMark(k); return true; };
    if (e.key === 'Escape') { e.preventDefault(); close(); return true; }
    const a = ARTS.find(x => c === 'Key' + x[3]); if (a && !e.ctrlKey && !e.metaKey) return go(a[0]);
    const d = /^(Digit|Numpad)([1-6])$/.exec(c); if (d && !e.shiftKey) return go(DYNS[+d[2] - 1]);
    if (e.key === '<' || (c === 'Comma' && e.shiftKey)) return go('<');
    if (e.key === '>' || (c === 'Period' && e.shiftKey)) return go('>');
    if (c === 'KeyL' || e.key === '(') return go('slur');
    if (e.key === 'Delete' || e.key === 'Backspace') return go('clear');
    return false;
  }
  function marksMenu(btn) {
    const old = host.querySelector('.ed-pop'); if (old) { old.remove(); return; }
    if (!markTargets().length) return opts.toast && opts.toast('먼저 음표를 고르거나 Shift+→로 마디를 골라요 — 그다음 X');
    const pop = document.createElement('div'); pop.className = 'ed-pop ed-mkpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '표시');
    const kb = k => `<kbd>${k}</kbd>`;
    pop.innerHTML = `<div class="ep-h"><b>표시 넣기</b><button type="button" class="ep-x" aria-label="닫기">×</button></div>
      <p class="ks-at">${E.range ? `<b>${E.range.b1 - E.range.b0 + 1}마디</b> 범위의 음표 모두` : '<b>고른 음표</b>'}에 — 글자 하나로 바로(피날레처럼)</p>
      <h5>아티큘레이션</h5><div class="mk-row">${ARTS.map(([k, nm, sym, key]) => `<button type="button" data-mk="${k}"><i>${sym}</i>${nm} ${kb(key)}</button>`).join('')}</div>
      <h5>셈여림</h5><div class="mk-row dyn">${DYNS.map((k, i) => `<button type="button" data-mk="${k}"><i class="dy">${k}</i> ${kb(i + 1)}</button>`).join('')}</div>
      <h5>점점 · 이음줄 <small>두 음 이상(한 음이면 그 마디 끝까지)</small></h5><div class="mk-row"><button type="button" data-mk="<"><i>&lt;</i>크레센도 ${kb('&lt;')}</button><button type="button" data-mk=">"><i>&gt;</i>디크레센도 ${kb('&gt;')}</button><button type="button" data-mk="slur"><i>⌒</i>이음줄 ${kb('L')}</button><button type="button" data-mk="clear" class="ghost">표시 지우기 ${kb('Del')}</button></div>`;
    host.appendChild(pop);
    const hr = host.getBoundingClientRect(), br = btn.getBoundingClientRect();
    pop.style.top = (br.bottom - hr.top + 8) + 'px'; pop.style.right = Math.max(8, hr.right - br.right) + 'px';
    pop.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ep-x')) return pop.remove();
      if (b.dataset.mk) { pop.remove(); applyMark(b.dataset.mk); }
    });
    setTimeout(() => { const off = e => { if (!pop.contains(e.target) && e.target !== btn) { pop.remove(); document.removeEventListener('pointerdown', off); } }; document.addEventListener('pointerdown', off); }, 0);
  }
  function quantMenu(btn) {
    const old = host.querySelector('.ed-pop'); if (old) { old.remove(); return; }
    const m = E.model, sel = E.sel, cur = sel ? voiceOf(sel.vi) : null;
    const eds = m.voices.map((v, i) => [v, i]).filter(([v]) => v.editable && !v.drum && !v.slash);
    if (!eds.length) return opts.toast && opts.toast('여기서 고칠 수 있는 파트가 없어요');
    const pop = document.createElement('div'); pop.className = 'ed-pop ed-qpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '퀀타이즈');
    pop.innerHTML = `<div class="ep-h"><b>퀀타이즈 · 다시 기보</b><button type="button" class="ep-x" aria-label="닫기">×</button></div>
      <div class="ks-mode"><label><input type="radio" name="qt" value="sel" ${cur && cur.editable && !cur.drum ? 'checked' : 'disabled'}><span><b>고른 파트</b><small>${cur ? esc(cur.name || '파트') : '음표를 고르면 그 파트만'}</small></span></label>
      <label><input type="radio" name="qt" value="vocal" ${!(cur && cur.editable && !cur.drum) ? 'checked' : ''}><span><b>노래</b><small>${esc((eds[0][0].name) || '노래')}</small></span></label>
      <label><input type="radio" name="qt" value="all"><span><b>모든 파트</b><small>노래와 고칠 수 있는 악기 ${eds.length}개</small></span></label></div>
      <label class="ks-row"><span>가장 짧은 음</span><select class="q-g"><option value="1" selected>16분음표</option><option value="2">8분음표</option><option value="4">4분음표</option></select></label>
      <label class="q-chk"><input type="checkbox" class="q-fill" checked> <span>박 안의 짧은 쉼표 메우기(앞 음을 늘임)</span></label>
      <label class="q-chk"><input type="checkbox" class="q-short"> <span>가장 짧은 음보다 짧은 음도 남기기(악기)</span></label><p class="ks-none">노래는 글자가 붙은 음을 하나도 버리지 않고, 같은 칸에 몰리면 다음 칸으로 옮겨요.</p>
      <div class="ks-go"><button type="button" class="btn sm" data-q="go">퀀타이즈</button></div>`;
    host.appendChild(pop);
    const hr = host.getBoundingClientRect(), br = btn.getBoundingClientRect();
    pop.style.top = (br.bottom - hr.top + 8) + 'px'; pop.style.right = Math.max(8, hr.right - br.right) + 'px';
    pop.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ep-x')) return pop.remove();
      if (b.dataset.q !== 'go') return;
      const tgt = pop.querySelector('[name=qt]:checked').value, g = +pop.querySelector('.q-g').value, fill = pop.querySelector('.q-fill').checked ? Math.max(g, 4) : 0, keep = pop.querySelector('.q-short').checked;
      const vs = tgt === 'all' ? eds.map(x => x[0]) : tgt === 'sel' && cur ? [cur] : [eds[0][0]];
      pop.remove();
      let before = 0, after = 0;
      commit(() => { vs.forEach(v => { before += v.notes.length; const q = quantizeNotes(v.notes, g, fill, keep, v.inst === 'melody' || !!v.lyricsTarget); v.notes.splice(0, v.notes.length, ...q); after += q.length; }); });
      E.sel = null; render();
      opts.toast && opts.toast(`퀀타이즈: ${vs.length}개 파트 · ${{ 1: '16분', 2: '8분', 4: '4분' }[g]}음표 칸 · 음 ${before}개 → ${after}개`);
    });
    setTimeout(() => { const off = e => { if (!pop.contains(e.target) && e.target !== btn) { pop.remove(); document.removeEventListener('pointerdown', off); } }; document.addEventListener('pointerdown', off); }, 0);
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // ── 박자표 바꾸기(피날레 박자표 도구처럼, v22): 고른 마디부터 · 그 마디만 · 가사 줄 끝 마디마다 ──
  function meterMenu(btn) {
    const old = host.querySelector('.ed-pop'); if (old) { old.remove(); return; }
    const K = opts.meterMap; if (!K) return;
    const sel = E.sel, bar = sel ? Math.max(0, C.barOf(sel.ref ? sel.ref.s : sel.s)) : 0;
    const list = K.list(), here = C.meterAtBar(bar), at = list.find(x => x.bar === bar);
    const opt = k => `<option value="${k}" ${k === here ? 'selected' : ''}>${C.meterLabel(k)}</option>`;
    const pop = document.createElement('div'); pop.className = 'ed-pop ed-kspop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '박자표 바꾸기');
    pop.innerHTML = `<div class="ep-h"><b>박자표 바꾸기</b><button type="button" class="ep-x" aria-label="닫기">×</button></div>
      <p class="ks-at"><b>${bar + 1}마디</b> · 지금 ${C.meterLabel(here)}${sel ? '' : ' <small>(음표를 고르면 그 마디)</small>'}</p>
      <label class="ks-row"><span>새 박자</span><select class="ks-key">${Object.entries(C.METER_KINDS).map(([kd, nm]) => `<optgroup label="${nm}">${Object.keys(C.METERS).filter(m => C.METERS[m].kind === kd).map(opt).join('')}</optgroup>`).join('')}</select></label>
      <div class="ks-mode"><label><input type="radio" name="tsm" value="one" checked><span><b>이 마디만</b><small>다음 마디는 앞 박자로(구절 끝 2/4 한 마디 같은 곳)</small></span></label>
      <label><input type="radio" name="tsm" value="from"><span><b>이 마디부터</b><small>다음 박자 바뀜 앞까지 이 박자</small></span></label>
      <label><input type="radio" name="tsm" value="lines"><span><b>가사 줄 끝 마디마다</b><small>줄마다 마지막 마디만 이 박자(수노 ‘a 2/4 bar at each phrase ending’)</small></span></label></div>
      <label class="q-chk ts-fitrow"><input type="checkbox" class="ts-fit" checked><span><b>마디 안 음 그대로</b> — 뒤 음악을 당기거나 밀어 가사 줄을 지켜요(끄면 음 자리는 두고 세로줄만 다시 나눠요)</span></label>
      <div class="ks-go"><button type="button" class="btn sm" data-ts="set">박자 바꾸기</button>${at ? '<button type="button" class="btn sm ghost" data-ts="del">이 바뀜 지우기</button>' : ''}</div>
      <div class="ks-auto">${list.length ? '<button type="button" data-ts="clear">박자 바뀜 모두 지우기</button>' : ''}</div>
      ${list.length ? `<ul class="ks-list">${list.slice(0, 12).map(x => `<li><b>${x.bar + 1}마디</b> → ${C.meterLabel(x.meter)}${x.one ? ' (그 마디만)' : ''}</li>`).join('')}${list.length > 12 ? `<li>… 모두 ${list.length}곳</li>` : ''}</ul>` : '<p class="ks-none">음표 자리는 그대로 두고 마디줄만 새로 그어요(피날레처럼 다시 마디 나누기).</p>'}`;
    host.appendChild(pop);
    const hr = host.getBoundingClientRect(), br = btn.getBoundingClientRect();
    pop.style.top = (br.bottom - hr.top + 8) + 'px'; pop.style.right = Math.max(8, hr.right - br.right) + 'px';
    pop.querySelectorAll('[name=tsm]').forEach(r => { r.onchange = () => { pop.querySelector('.ts-fit').checked = r.value !== 'from'; }; }); // '이 마디부터'는 대개 다시 마디 나누기
    pop.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ep-x')) return pop.remove();
      const act = b.dataset.ts; if (!act) return;
      const to = pop.querySelector('.ks-key').value, mode = pop.querySelector('[name=tsm]:checked').value, fit = pop.querySelector('.ts-fit').checked;
      pop.remove();
      const msg = act === 'set' ? K.set(bar, to, mode, fit) : act === 'del' ? K.remove(bar, fit) : K.clear(fit);
      E.sel = null; render(); if (msg && opts.toast) opts.toast(msg);
    });
    setTimeout(() => { const off = e => { if (!pop.contains(e.target) && e.target !== btn) { pop.remove(); document.removeEventListener('pointerdown', off); } }; document.addEventListener('pointerdown', off); }, 0);
  }
  // ── 조표 바꾸기(피날레 조표 도구처럼): 고른 마디부터 새 조 · 음은 그대로 두거나 함께 옮기기 · 전조 자동 찾기 ──
  function keyMenu(btn) {
    const old = host.querySelector('.ed-pop'); if (old) { old.remove(); return; }
    const K = opts.keyMap; if (!K) return;
    const sel = E.sel, bar = sel ? Math.max(0, C.barOf(sel.ref ? sel.ref.s : sel.s)) : 0;
    const base = E.model.key, list = K.list(), here = C.keyAtBar(bar, base, list), hm = C.minorAtBar(bar, !!E.model.minor, list), at = list.find(x => x.bar === bar);
    const lab = k => k.replace('b', '♭').replace('#', '♯');
    const opt = (k, mi) => `<option value="${k}${mi ? ':m' : ''}" ${k === here && mi === hm ? 'selected' : ''}>${C.keyName(k, mi)} (${lab(mi ? C.MINOR[k][1] : k)})</option>`;
    const pop = document.createElement('div'); pop.className = 'ed-pop ed-kspop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '조표 바꾸기');
    pop.innerHTML = `<div class="ep-h"><b>조표 바꾸기</b><button type="button" class="ep-x" aria-label="닫기">×</button></div>
      <p class="ks-at">${bar ? `<b>${bar + 1}마디</b>부터` : '<b>곡 처음</b>부터'} · 지금 ${C.keyName(here, hm)}${sel ? '' : ' <small>(음표를 고르면 그 마디부터)</small>'}</p>
      <label class="ks-row"><span>새 조</span><select class="ks-key"><optgroup label="장조">${C.KEY_ORDER.map(k => opt(k, false)).join('')}</optgroup><optgroup label="단조(나란한조)">${C.KEY_ORDER.map(k => opt(k, true)).join('')}</optgroup></select></label>
      <div class="ks-mode"><label><input type="radio" name="ksm" value="hold" checked><span><b>음은 그대로</b><small>조표만 바꾸고 임시표를 정리(전조한 선율을 이미 쳤을 때)</small></span></label>
      <label><input type="radio" name="ksm" value="move"><span><b>음도 함께 옮기기</b><small>이 마디부터 끝(또는 다음 조바꿈)까지 선율·반주를 새 조로 조옮김</small></span></label></div>
      <div class="ks-go"><button type="button" class="btn sm" data-ks="set">${bar ? `${bar + 1}마디부터 바꾸기` : '곡 전체 조 바꾸기'}</button>${at ? '<button type="button" class="btn sm ghost" data-ks="del">이 조바꿈 지우기</button>' : ''}</div>
      <div class="ks-auto"><button type="button" data-ks="auto" title="가사 한 줄마다 음 높이 분포를 견줘 오래 머무는 조를 찾아요">전조 자동 찾기</button>${list.length ? '<button type="button" data-ks="clear">조바꿈 모두 지우기</button>' : ''}</div>
      ${list.length ? `<ul class="ks-list">${list.map(x => `<li><b>${x.bar + 1}마디</b> → ${C.keyName(x.key, !!x.minor)}</li>`).join('')}</ul>` : '<p class="ks-none">아직 곡 중간 조바꿈이 없어요.</p>'}`;
    host.appendChild(pop);
    const hr = host.getBoundingClientRect(), br = btn.getBoundingClientRect();
    pop.style.top = (br.bottom - hr.top + 8) + 'px'; pop.style.right = Math.max(8, hr.right - br.right) + 'px';
    pop.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ep-x')) return pop.remove();
      const act = b.dataset.ks; if (!act) return;
      const to = pop.querySelector('.ks-key').value, move = pop.querySelector('[name=ksm]:checked').value === 'move';
      pop.remove();
      const msg = act === 'set' ? K.set(bar, to, move) : act === 'del' ? K.remove(bar) : act === 'auto' ? K.detect() : K.clear();
      E.sel = null; render(); if (msg && opts.toast) opts.toast(msg);
    });
    setTimeout(() => { const off = e => { if (!pop.contains(e.target) && e.target !== btn) { pop.remove(); document.removeEventListener('pointerdown', off); } }; document.addEventListener('pointerdown', off); }, 0);
  }
  function printMenu(btn) {
    const old = host.querySelector('.ed-pop'); if (old) { old.remove(); return; }
    if (!E.model || !E.model.voices.length) return;
    const gs = partGroups(), hasTr = gs.some(g => g.vs.some(v => v.trans));
    const pop = document.createElement('div'); pop.className = 'ed-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '악보 인쇄');
    pop.innerHTML = `<div class="ep-h"><b>악보 인쇄</b><button type="button" class="ep-x" aria-label="닫기">×</button></div>
      <div class="ep-kind"><label><input type="radio" name="epk" value="score" checked><span><b>총보</b><small>모든 파트를 한 악보에 · 실음</small></span></label>
      <label><input type="radio" name="epk" value="parts"><span><b>파트보</b><small>파트마다 새 쪽 · 빈 마디는 여러 마디 쉼표</small></span></label></div>
      <div class="ep-parts" hidden><div class="ep-all"><button type="button" data-ep="all">모두</button><button type="button" data-ep="none">지우기</button></div>
      ${gs.map((g, k) => `<label><input type="checkbox" data-pg="${k}" checked><span>${escH(g.full || g.name)}${g.vs.some(v => v.trans) ? ` <em>${escH(transLabel(g.vs[0].trans))}</em>` : ''}</span></label>`).join('')}
      ${hasTr ? '<label class="ep-tr"><input type="checkbox" id="epTr" checked><span>이조 악기는 기보음(연주자가 읽는 음)으로</span></label>' : ''}</div>
      <div class="ep-size"><span>악보 크기</span><select id="epScale"><option value="0.86">작게</option><option value="1" selected>보통</option><option value="1.15">크게</option></select></div>
      <div class="ep-go"><button type="button" class="btn sm" data-ep="go">인쇄 · PDF로 저장</button></div>`;
    host.appendChild(pop);
    const hr = host.getBoundingClientRect(), br = btn.getBoundingClientRect();
    pop.style.top = (br.bottom - hr.top + 8) + 'px'; pop.style.right = Math.max(8, hr.right - br.right) + 'px';
    const kind = () => pop.querySelector('[name=epk]:checked').value;
    pop.addEventListener('change', e => { if (e.target.name === 'epk') pop.querySelector('.ep-parts').hidden = kind() !== 'parts'; });
    pop.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ep-x')) return pop.remove();
      if (b.dataset.ep === 'all' || b.dataset.ep === 'none') { pop.querySelectorAll('[data-pg]').forEach(c => { c.checked = b.dataset.ep === 'all'; }); return; }
      if (b.dataset.ep === 'go') {
        const scale = +pop.querySelector('#epScale').value || 1;
        if (kind() === 'score') { pop.remove(); return doPrint([{ vs: E.model.voices, label: '총보' }], scale); }
        const pick = [...pop.querySelectorAll('[data-pg]')].filter(c => c.checked).map(c => gs[+c.dataset.pg]);
        if (!pick.length) return opts.toast && opts.toast('인쇄할 파트를 하나 이상 골라요');
        const tr = !pop.querySelector('#epTr') || pop.querySelector('#epTr').checked;
        pop.remove(); doPrint(pick.map(g => ({ vs: g.vs, label: g.name, part: true, tr })), scale);
      }
    });
    setTimeout(() => { const off = e => { if (!pop.contains(e.target) && e.target !== btn) { pop.remove(); document.removeEventListener('pointerdown', off); } }; document.addEventListener('pointerdown', off); }, 0);
  }
  const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TRN = { 2: 'B♭ 악기', 9: 'E♭ 악기', 14: 'B♭ 악기(한 옥타브 위)', 21: 'E♭ 악기(한 옥타브 위)', '-3': 'A 악기', 7: 'F 악기' };
  const transLabel = t => TRN[t] || `${t > 0 ? '+' : ''}${t}반음`;
  function doPrint(pages, scale = 1) {
    if (!buildPrint(pages, scale)) return;
    setTimeout(() => window.print(), 120);
  }
  // 인쇄 쪽 만들기(v33): 보기(페이지·스크롤)와 상관없이 A4 쪽으로 — ‘PDF로 인쇄’·브라우저 인쇄(Ctrl+P)도 이것으로
  function buildPrint(pages, scale = 1) {
    if (!E.model) render();
    const m = E.model; if (!m || !m.voices.length) return false;
    if (!pages) pages = [{ vs: m.voices, label: '총보' }];
    let box = document.getElementById('lsPrint');
    if (!box) { box = document.createElement('div'); box.id = 'lsPrint'; document.body.appendChild(box); }
    box.innerHTML = '';
    const title = m.title || (opts.printTitle && opts.printTitle()) || '우리 노래';
    const header = { ...(m.header || {}), ...(opts.printHeader ? opts.printHeader() : {}) };
    pages.forEach(pg => {
      const sec = document.createElement('section'); sec.className = 'lsp-page' + (pg.part ? ' part' : ' full');
      let key = m.key, voices = pg.vs.map(v => ({ ...v, notes: v.notes }));
      let trNote = '', keys = m.keys || C.KEYMAP.list;
      if (pg.part && pg.tr && voices[0].trans) { // 기보음: 조표와 음을 함께 옮긴다(곡 중간 조바꿈도)
        const t = voices[0].trans; key = C.shiftKey(m.key, t); keys = keys.map(x => ({ bar: x.bar, key: C.shiftKey(x.key, t) }));
        voices = voices.map(v => ({ ...v, notes: v.notes.map(n => (n.p == null ? n : { ...n, p: n.p + t, chord: n.chord ? n.chord.map(x => x + t) : n.chord })), chords: null }));
        trNote = `${transLabel(t)} · 기보음 · ${C.KEYS[key].name}`;
      } else if (pg.part && voices[0].trans) trNote = '실음';
      if (pg.part && !voices.some(v => v.chords) && m.voices[0] && m.voices[0].chords && !voices[0].drum && !voices[0].trans) voices[0] = { ...voices[0], chords: m.voices[0].chords }; // 리듬 파트도 코드 기호를
      if (pg.part) voices = voices.map(v => ({ ...v, name: v.group ? v.name : '', sub: v.group ? v.sub : '', analysis: null })); // 파트보에는 화성 분석을 싣지 않는다
      const fullTr = !pg.part && !E.concert && voices.some(v => v.trans);
      const build = () => SC.buildAbcMap({ title, sub: m.sub, header: null, tempo: m.tempo, key, bars: m.bars, perLine: m.perLine || 4, voices, showTitle: false, intro: m.intro || 0, sections: m.sections, multirest: !!pg.part, keys, transposed: fullTr, ...(m.minor != null ? { minor: !!m.minor } : {}), ...(m.pickup != null ? { pickup: m.pickup } : {}) }).abc;
      const credit = header.credit || m.sub || '', style = header.style ? `${header.style} ` : '';
      sec.innerHTML = `<header class="lsp-h"><div class="lsp-part"><b>${escH(pg.label)}</b>${trNote ? `<small>${escH(trNote)}</small>` : pg.part ? '' : `<small>${fullTr ? '이조 총보(기보음)' : '실음(C) 총보'}</small>`}</div><div class="lsp-meta">${escH(C.keyName(m.key, !!m.minor))} · ${m.bars}마디</div></header>
        <div class="lsp-title"><h1>${escH(title)}</h1>${!pg.part && header.subtitle ? `<p class="lsp-sub">${escH(header.subtitle)}</p>` : ''}<div class="lsp-cr"><span>${escH(style)}♩ = ${m.tempo}</span><span>${escH(credit)}</span></div>${!pg.part && header.info ? `<p class="lsp-info">${escH(header.info)}</p>` : ''}</div>
        <div class="lsp-score"></div><footer class="lsp-f">LIVE SCORE · 실시간 악보${pg.part ? ` · ${escH(pg.label)}` : ''}</footer>`;
      box.appendChild(sec);
      const tgt = sec.querySelector('.lsp-score'), abc = build();
      let W = Math.round(740 / scale);
      SC.renderAbc(tgt, abc, { staffwidth: W, print: true });
      // 한 단(악보 한 줄)이 한 쪽에 들어가도록: 단이 너무 높으면 넓게 그려 작게 줄인다(총보처럼 보표가 많을 때)
      const tall = Math.max(0, ...[...tgt.querySelectorAll('svg')].map(v => (v.viewBox && v.viewBox.baseVal ? v.viewBox.baseVal.height : 0)));
      const need = Math.ceil(tall * 703 / 760); // A4 본문 높이에서 머리글·제목 자리를 뺀 만큼(첫 단도 제목과 한 쪽에)
      if (need > W) { W = Math.min(2400, need); tgt.innerHTML = ''; SC.renderAbc(tgt, abc, { staffwidth: W, print: true }); }
    });
    document.body.classList.add('ls-printing');
    const done = () => { document.body.classList.remove('ls-printing'); box.innerHTML = ''; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    return true;
  }

  const api = { render, onKey, midiPitch, follow, setView, mark: (v0, v1, b) => { if (!E.model) return; setRange(v0, b, v1, b); const el = scoreEl.querySelector('.ed-rng'); if (el) el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); }, print: (scale = 1) => doPrint(null, scale), pageSvg, preparePrint: () => buildPrint(null), printMenu: () => printMenu(host.querySelector('.ed-prgrp button')), clear: () => { E.sel = null; E.range = null; E.hist = []; }, lyricAt: n => { const vi = lyVoice(); if (vi < 0 || !n) return; E.sel = { vi, ref: n }; lyStart(); }, lyClose: () => { if (LY.on) { lyClose(); paintSel(); } }, host, get sel() { return E.sel; }, get speed() { return E.speed; } };
  return api;
}
