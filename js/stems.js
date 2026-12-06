// LIVE SCORE · 스템 분리(v58) — 완성곡을 보컬·드럼·베이스·나머지(·기타·피아노)로, 브라우저 안에서만
// · 모델: HTDemucs(4트랙) · HTDemucs 6s(6트랙) · SCNet small(빠르게) — unblend(MIT) + onnxruntime-web(MIT), lib/unblend/NOTICE.md
// · 가중치는 처음 한 번 Hugging Face에서 받아 브라우저 캐시에 둔다(다음부터는 바로) · 음원은 밖으로 나가지 않는다
// · 나눈 보컬 + 원곡을 '음원으로 악보 만들기'로 넘긴다(IndexedDB 'livescore-handoff')
import { Separator, clearModelCache } from '../lib/unblend/index.js';
import { encodeMp3 } from './sound.js?v=61';

const ORT_WASM = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.26.0/dist/';
const SR = 44100;
const MODELS = [
  { id: 'htdemucs', precision: 'fp16', mb: 85, name: '4트랙 — 보컬 · 드럼 · 베이스 · 나머지', note: 'HTDemucs · 처음 한 번 약 85MB · 가장 고른 품질(추천)' },
  { id: 'htdemucs_6s', precision: 'fp16', mb: 56, name: '6트랙 — 보컬 · 드럼 · 베이스 · 기타 · 피아노 · 나머지', note: 'HTDemucs 6s · 처음 한 번 약 56MB · 악기를 더 잘게(피아노·기타는 조금 덜 깔끔)' },
  { id: 'scnet_small', precision: 'fp16', mb: 27, name: '가볍게 4트랙', note: 'SCNet small · 처음 받는 파일이 가장 작음(약 27MB) — 인터넷이 느린 곳용 · 계산은 4트랙보다 느릴 수 있음' },
];
const KO = { vocals: '보컬', drums: '드럼', bass: '베이스', other: '나머지 악기', guitar: '기타', piano: '피아노', inst: '반주(MR)' };
const SUB = { vocals: '노래 목소리', inst: '보컬을 뺀 전체 — 노래 연습·발표용' };
const ORDER = ['vocals', 'inst', 'drums', 'bass', 'guitar', 'piano', 'other'];

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let tT = null;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 3200); }
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const ST = { file: null, name: '', buf: null, stems: null, abort: null, busy: false };
let ctx = null;
const ac = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };

// ── 1 · 음원 ──
$('#models').innerHTML = MODELS.map((m, i) => `<label class="s-opt"><input type="radio" name="model" value="${m.id}" ${i ? '' : 'checked'}><span><b>${esc(m.name)}</b><small>${esc(m.note)}</small></span></label>`).join('');
async function decode(arr) {
  const c = ac(); let b = await c.decodeAudioData(arr);
  if (b.sampleRate !== SR) { // 모델은 44.1kHz만 — 다시 표본화
    const oc = new OfflineAudioContext(2, Math.ceil(b.duration * SR), SR), s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start(); b = await oc.startRendering();
  }
  return b;
}
async function setFile(f, name) {
  stopPlay(); ST.stems = null; $('#mix').classList.remove('on');
  try {
    $('#fileInfo').textContent = '음원을 읽는 중…';
    ST.buf = await decode(await f.arrayBuffer()); ST.file = f; ST.name = (name || f.name || '음원').replace(/\.[^.]+$/, '');
    $('#fileInfo').innerHTML = `<b>${esc(ST.name)}</b> · ${fmt(ST.buf.duration)} · ${ST.buf.numberOfChannels === 1 ? '모노' : '스테레오'}${ST.buf.duration > 330 ? ' · <span style="color:#9A3B1F">5분이 넘어 메모리가 모자랄 수 있어요</span>' : ''}`;
    $('#go').disabled = false;
  } catch (e) { ST.buf = null; $('#go').disabled = true; $('#fileInfo').textContent = '이 파일은 열 수 없어요 — MP3·WAV를 골라요'; }
}
$('#file').onchange = e => { const f = e.target.files[0]; if (f) setFile(f); e.target.value = ''; };
const drop = $('#drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) setFile(f); });
$('#sample').onclick = async () => {
  try { const r = await fetch('samples/morning.mp3'); if (!r.ok) throw 0; const b = await r.blob(); setFile(new File([b], '우리들의 아침.mp3', { type: 'audio/mpeg' }), '우리들의 아침'); }
  catch (e) { toast('실습 자료를 불러오지 못했어요'); }
};

// ── 2 · 나누기 ──
let gpu = null;
(async () => {
  try { gpu = !!(navigator.gpu && await navigator.gpu.requestAdapter()); } catch (e) { gpu = false; }
  $('#env').innerHTML = gpu ? '✅ 이 컴퓨터는 <b>WebGPU</b>(그래픽 장치)로 계산해요 — 곡 길이의 1~2배쯤 걸려요(3분 곡 3~6분, 컴퓨터에 따라 다름).' : '⚠️ 이 브라우저는 WebGPU를 쓸 수 없어 <b>CPU</b>로 계산해요 — 3분 곡이 15분 넘게 걸릴 수 있어요. 크롬·엣지 최신판을 쓰거나 1분 정도로 잘라서 나눠요.';
  $('#env').innerHTML += '<br>모델은 처음 한 번만 받아 이 브라우저에 저장해요. 음원은 이 컴퓨터 밖으로 나가지 않아요.';
})();
function prog(f, m) { $('#prog').classList.add('on'); $('#bar').style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'; if (m) $('#msg').textContent = m; }
$('#go').onclick = async () => {
  if (!ST.buf || ST.busy) return;
  const M = MODELS.find(m => m.id === document.querySelector('input[name=model]:checked').value) || MODELS[0];
  ST.busy = true; $('#go').disabled = true; $('#cancel').hidden = false; stopPlay();
  const ab = new AbortController(); ST.abort = ab;
  let sep = null; const t0 = performance.now();
  try {
    prog(0, '모델을 준비하는 중…');
    sep = await Separator.load(M.id, {
      backend: gpu ? 'webgpu' : 'wasm', precision: M.precision, wasmPaths: ORT_WASM, numThreads: 1, signal: ab.signal,
      onProgress: (phase, loaded, total, source) => {
        if (phase === 'download') prog(total ? loaded / total * .3 : .05, source === 'cache' ? '저장해 둔 모델을 여는 중…' : `모델 받는 중… ${Math.round(loaded / 1048576)} / ${Math.round((total || M.mb * 1048576) / 1048576)}MB (처음 한 번만)`);
        else prog(.3, '모델을 여는 중…');
      },
    });
    prog(.32, `나누는 중… (${sep.backend === 'webgpu' ? 'WebGPU' : 'CPU'})`);
    const res = await sep.separate(ST.buf, {
      signal: ab.signal,
      onProgress: p => { const el = (performance.now() - t0) / 1000; prog(.32 + .66 * (p.fraction || 0), `나누는 중… ${Math.round((p.fraction || 0) * 100)}% · ${Math.round(el)}초 (${sep.backend === 'webgpu' ? 'WebGPU' : 'CPU'})`); },
    });
    ST.stems = toBuffers(res.stems);
    ST.lic = sep.license; ST.model = M;
    prog(1, `다 나눴어요 — ${Math.round((performance.now() - t0) / 1000)}초`);
    showMix();
  } catch (e) {
    if (ab.signal.aborted) prog(0, '그만뒀어요');
    else { console.error(e); prog(0, `나누지 못했어요 — ${String(e && e.message || e).slice(0, 140)}`); toast(gpu ? '그래픽 메모리가 모자랄 수 있어요 — 곡을 짧게 잘라 다시 해 봐요' : '컴퓨터 메모리가 모자랄 수 있어요 — 더 짧은 곡으로 다시 해 봐요'); }
  } finally {
    ST.busy = false; ST.abort = null; $('#go').disabled = false; $('#cancel').hidden = true;
    try { if (sep) await sep.unload(); } catch (e) { }
  }
};
$('#cancel').onclick = () => { if (ST.abort) ST.abort.abort(); };
// 섞인 L/R → AudioBuffer · 반주(MR) = 보컬을 뺀 나머지 스템의 합
function toBuffers(stems) {
  const c = ac(), out = {};
  const mk = (L, R) => { const b = c.createBuffer(2, L.length, SR); b.copyToChannel(L, 0); b.copyToChannel(R, 1); return b; };
  let iL = null, iR = null;
  Object.entries(stems).forEach(([k, inter]) => {
    const n = inter.length >> 1, L = new Float32Array(n), R = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 2) { L[i] = inter[j]; R[i] = inter[j + 1]; }
    out[k] = mk(L, R);
    if (k !== 'vocals') { if (!iL) { iL = new Float32Array(n); iR = new Float32Array(n); } for (let i = 0; i < n; i++) { iL[i] += L[i]; iR[i] += R[i]; } }
  });
  if (iL && stems.vocals) out.inst = mk(iL, iR);
  return out;
}

// ── 3 · 듣고 받기 ──
const MIX = { vol: {}, mute: {}, solo: null, play: null, at: 0 };
function showMix() {
  const keys = ORDER.filter(k => ST.stems[k]);
  keys.forEach(k => { MIX.vol[k] = MIX.vol[k] ?? 1; MIX.mute[k] = k === 'inst'; }); // 반주(MR)는 다른 스템과 겹치니 처음엔 끔
  $('#rows').innerHTML = keys.map(k => `<div class="s-row ${k === 'vocals' ? 'vox' : ''}" data-k="${k}"><span><b>${KO[k] || k}</b><small>${SUB[k] || ''}</small></span><canvas width="600" height="76"></canvas>
    <button class="tog solo" type="button">솔로</button><button class="tog mute ${MIX.mute[k] ? 'on' : ''}" type="button">끄기</button>
    <input type="range" min="0" max="150" value="100" aria-label="${KO[k]} 크기"><span class="dl"><button class="btn ghost sm" type="button" data-dl="mp3">MP3</button><button class="btn ghost sm" type="button" data-dl="wav">WAV</button></span></div>`).join('');
  keys.forEach(k => drawWave($(`.s-row[data-k="${k}"] canvas`), ST.stems[k]));
  $('#mix').classList.add('on'); $('#mix').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#lic').innerHTML = `모델: ${esc(ST.model.note.split(' · ')[0])} (unblend · onnxruntime-web, MIT) · 가중치 라이선스: ${esc(ST.lic || '표시 없음')} — 수업·연구용으로 쓰고, 나눈 스템은 원곡의 저작권을 그대로 따라요(수노 곡은 수노 이용 약관).`;
  MIX.at = 0; updTime();
}
function drawWave(cv, b) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, L = b.getChannelData(0), R = b.getChannelData(1), step = Math.max(1, Math.floor(L.length / W));
  g.clearRect(0, 0, W, H); g.fillStyle = '#2C6650';
  for (let x = 0; x < W; x++) { let m = 0; for (let i = x * step, e = Math.min(L.length, i + step); i < e; i += 4) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); const h = Math.max(1, m * H * .95); g.fillRect(x, (H - h) / 2, 1, h); }
}
function gainOf(k) { return (MIX.solo ? (MIX.solo === k ? 1 : 0) : (MIX.mute[k] ? 0 : 1)) * MIX.vol[k]; }
function startPlay(from) {
  stopPlay(); const c = ac(), t = c.currentTime + .05, g = {};
  const srcs = Object.entries(ST.stems).map(([k, b]) => { const s = c.createBufferSource(); s.buffer = b; const gn = c.createGain(); gn.gain.value = gainOf(k); s.connect(gn); gn.connect(c.destination); s.start(t, from); g[k] = gn; return s; });
  MIX.play = { srcs, g, t0: t - from }; $('#play').textContent = '⏸ 멈춤';
  srcs[0].onended = () => { if (MIX.play && MIX.play.srcs === srcs) { MIX.play = null; MIX.at = 0; $('#play').textContent = '▶ 듣기'; updTime(); } };
  tick();
}
function stopPlay() { if (!MIX.play) return; MIX.at = Math.max(0, ac().currentTime - MIX.play.t0); MIX.play.srcs.forEach(s => { s.onended = null; try { s.stop(); } catch (e) { } }); MIX.play = null; $('#play').textContent = '▶ 듣기'; }
const dur = () => (ST.stems ? Object.values(ST.stems)[0].duration : 0);
function updTime() { const t = MIX.play ? ac().currentTime - MIX.play.t0 : MIX.at; $('#time').textContent = `${fmt(Math.max(0, t))} / ${fmt(dur())}`; $('#pos').value = dur() ? Math.round(t / dur() * 1000) : 0; }
function tick() { if (!MIX.play) return; updTime(); requestAnimationFrame(tick); }
$('#play').onclick = () => (MIX.play ? stopPlay() : startPlay(MIX.at));
$('#stop').onclick = () => { stopPlay(); MIX.at = 0; updTime(); };
$('#pos').oninput = e => { MIX.at = +e.target.value / 1000 * dur(); if (MIX.play) startPlay(MIX.at); else updTime(); };
$('#rows').addEventListener('click', async e => {
  const row = e.target.closest('.s-row'); if (!row) return; const k = row.dataset.k;
  if (e.target.classList.contains('solo')) { MIX.solo = MIX.solo === k ? null : k; document.querySelectorAll('.s-row .solo').forEach(b => b.classList.toggle('on', b.closest('.s-row').dataset.k === MIX.solo)); }
  if (e.target.classList.contains('mute')) { MIX.mute[k] = !MIX.mute[k]; e.target.classList.toggle('on', MIX.mute[k]); }
  if (MIX.play) Object.entries(MIX.play.g).forEach(([kk, gn]) => gn.gain.setTargetAtTime(gainOf(kk), ac().currentTime, .02));
  const dl = e.target.closest('[data-dl]'); if (dl) await download(k, dl.dataset.dl, dl);
});
$('#rows').addEventListener('input', e => {
  if (e.target.type !== 'range') return; const k = e.target.closest('.s-row').dataset.k; MIX.vol[k] = +e.target.value / 100;
  if (MIX.play && MIX.play.g[k]) MIX.play.g[k].gain.setTargetAtTime(gainOf(k), ac().currentTime, .02);
});
function wavBlob(b) {
  const ch = 2, len = b.length, data = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const w = (o, s) => [...s].forEach((x, i) => data.setUint8(o + i, x.charCodeAt(0)));
  w(0, 'RIFF'); data.setUint32(4, 36 + len * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true);
  data.setUint32(24, SR, true); data.setUint32(28, SR * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true); w(36, 'data'); data.setUint32(40, len * ch * 2, true);
  const L = b.getChannelData(0), R = b.getChannelData(1); let o = 44;
  for (let i = 0; i < len; i++) for (const v0 of [L[i], R[i]]) { const v = Math.max(-1, Math.min(1, v0)); data.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
  return new Blob([data], { type: 'audio/wav' });
}
const mp3Of = (b, onP) => encodeMp3([b.getChannelData(0), b.getChannelData(1)], SR, 192, onP);
function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function download(k, kind, btn) {
  const b = ST.stems[k], label = btn ? btn.textContent : ''; if (!b) return;
  try {
    if (btn) btn.disabled = true;
    const blob = kind === 'wav' ? wavBlob(b) : await mp3Of(b, p => { if (btn) btn.textContent = Math.round(p * 100) + '%'; });
    save(blob, `${ST.name}_${KO[k] || k}.${kind}`);
  } catch (e) { toast('파일을 만들지 못했어요'); }
  finally { if (btn) { btn.disabled = false; btn.textContent = label; } }
}
$('#zipAll').onclick = async () => { for (const k of ORDER.filter(x => ST.stems && ST.stems[x])) await download(k, 'mp3', null); toast('스템 MP3를 모두 받았어요'); };

// ── 실시간 악보로: 원곡 + 나눈 보컬을 '음원으로 악보 만들기'에 넣어 연다 ──
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('livescore-handoff', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
$('#toScore').onclick = async () => {
  if (!ST.stems || !ST.stems.vocals) return toast('보컬 스템이 없어요');
  try {
    $('#toScore').disabled = true; $('#toScore').textContent = '보컬을 담는 중…';
    const vox = new File([await mp3Of(ST.stems.vocals)], `${ST.name}_보컬.mp3`, { type: 'audio/mpeg' });
    const mix = ST.file instanceof File ? ST.file : new File([ST.file], `${ST.name}.mp3`, { type: 'audio/mpeg' });
    const db = await idb(); await new Promise((res, rej) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put({ mix, vox, at: Date.now() }, 'stems'); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    location.href = './?from=stems';
  } catch (e) { toast('넘기지 못했어요 — 보컬 MP3를 받아 \'음원으로 악보 만들기\'에 넣어요'); $('#toScore').disabled = false; $('#toScore').textContent = '🎼 보컬로 악보 만들기 (실시간 악보로)'; }
};
window.LS_clearModels = clearModelCache; // (교사용) 저장된 모델 지우기 — 콘솔에서
