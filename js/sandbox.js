/* 九死一生 · 推演沙盘
   Pure-vanilla Monte Carlo engines + canvas charts. No dependencies. */
(function () {
  'use strict';

  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  const rand = () => Math.random();
  const fmtPct = (v, d) => (v * 100).toFixed(d === undefined ? 2 : d) + '%';
  const fmtNum = (v) => {
    if (!isFinite(v)) return '—';
    const a = Math.abs(v);
    if (a >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (a >= 1e4) return (v / 1e3).toFixed(1) + 'K';
    if (a >= 100) return v.toFixed(0);
    if (a >= 1) return v.toFixed(2);
    return v.toFixed(4);
  };
  const median = (arr) => {
    if (!arr.length) return 0;
    const s = arr.slice().sort((a, b) => a - b);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const setStatus = (key, text) => { const el = document.querySelector('[data-status="' + key + '"]'); if (el) el.textContent = text; };

  let totalRuns = 0;
  function addRuns(n) {
    totalRuns += n;
    const el = $('globalRuns');
    if (el) el.textContent = totalRuns.toLocaleString('en-US');
  }

  // ---------- tiny canvas chart engine ----------
  const COLORS = { red: '#ff4a3d', amber: '#ffc857', green: '#57d9a3', blue: '#7aa2f7', dim: '#55555f' };

  function chart(id, series, opts) {
    opts = opts || {};
    const canvas = $(id);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const pad = { l: 62, r: 18, t: 16, b: 38 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0d0d0f';
    ctx.fillRect(0, 0, W, H);

    let minY = opts.minY !== undefined ? opts.minY : Infinity;
    let maxY = opts.maxY !== undefined ? opts.maxY : -Infinity;
    let minX = Infinity, maxX = -Infinity;
    series.forEach((s) => s.points.forEach((pt) => {
      if (isFinite(pt[0])) { minX = Math.min(minX, pt[0]); maxX = Math.max(maxX, pt[0]); }
      if (isFinite(pt[1])) { minY = Math.min(minY, pt[1]); maxY = Math.max(maxY, pt[1]); }
    }));
    if (!isFinite(minX)) { minX = 0; maxX = 1; }
    if (!isFinite(minY)) { minY = 0; maxY = 1; }
    if (minY === maxY) { minY -= 1; maxY += 1; }
    if (opts.zeroLine) { minY = Math.min(minY, 0); maxY = Math.max(maxY, 0); }
    const yr = maxY - minY;
    minY -= yr * 0.08; maxY += yr * 0.08;
    if (opts.xMin !== undefined) minX = opts.xMin;
    if (opts.xMax !== undefined) maxX = opts.xMax;
    if (minX === maxX) maxX = minX + 1;

    const X = (x) => pad.l + (x - minX) / (maxX - minX) * iw;
    const Y = (y) => pad.t + ih - (y - minY) / (maxY - minY) * ih;

    // grid + axes
    ctx.strokeStyle = '#24242a'; ctx.lineWidth = 1;
    ctx.fillStyle = '#71717a'; ctx.font = '11px SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const y = minY + (maxY - minY) * i / 4;
      const py = Y(y);
      ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(W - pad.r, py); ctx.stroke();
      const label = opts.yFmt ? opts.yFmt(y) : fmtNum(y);
      ctx.fillText(label, pad.l - 8, py);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let i = 0; i <= 4; i++) {
      const x = minX + (maxX - minX) * i / 4;
      const px = X(x);
      ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, H - pad.b); ctx.stroke();
      const label = opts.xFmt ? opts.xFmt(x) : fmtNum(x);
      ctx.fillText(label, px, H - pad.b + 8);
    }
    if (opts.zeroLine && minY < 0 && maxY > 0) {
      ctx.strokeStyle = '#4a4a52'; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(W - pad.r, Y(0)); ctx.stroke();
      ctx.setLineDash([]);
    }

    // series
    series.forEach((s) => {
      if (!s.points.length) return;
      ctx.strokeStyle = s.color || COLORS.red;
      ctx.lineWidth = s.width || 1.6;
      ctx.globalAlpha = s.alpha === undefined ? 1 : s.alpha;
      if (s.dash) ctx.setLineDash(s.dash);
      ctx.beginPath();
      let started = false;
      s.points.forEach((pt, i) => {
        if (!isFinite(pt[1])) return;
        const px = X(pt[0]), py = Y(pt[1]);
        if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    });

    // legend
    if (series.length > 1 && opts.legend !== false) {
      let lx = pad.l + 8;
      ctx.font = '11px SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      series.forEach((s) => {
        if (!s.label) return;
        ctx.fillStyle = s.color || COLORS.red;
        ctx.fillRect(lx, pad.t + 4, 12, 3);
        ctx.fillStyle = '#a8a8b0';
        ctx.fillText(s.label, lx + 17, pad.t + 1);
        lx += 17 + ctx.measureText(s.label).width + 18;
      });
    }
  }

  function bars(id, values, opts) {
    opts = opts || {};
    const canvas = $(id); if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const pad = { l: 62, r: 18, t: 16, b: 38 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0d0d0f'; ctx.fillRect(0, 0, W, H);
    const max = Math.max.apply(null, values) || 1;
    const bw = iw / values.length;
    const X = (y) => pad.t + ih - (y / max) * ih;
    ctx.strokeStyle = '#24242a'; ctx.lineWidth = 1;
    ctx.fillStyle = '#71717a'; ctx.font = '11px SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const y = max * i / 4, py = X(y);
      ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(W - pad.r, py); ctx.stroke();
      ctx.fillText(fmtNum(y), pad.l - 8, py);
    }
    values.forEach((v, i) => {
      const h = (v / max) * ih;
      const neg = v < 0;
      ctx.fillStyle = neg ? COLORS.red : (opts.color || COLORS.blue);
      ctx.globalAlpha = .85;
      ctx.fillRect(pad.l + i * bw + .5, X(Math.max(v, 0)), Math.max(bw - 1.5, 1), Math.abs(X(Math.max(v, 0)) - X(0)));
      ctx.globalAlpha = 1;
    });
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const xt = opts.xTicks || [];
    xt.forEach((t) => {
      const px = pad.l + (t.i + .5) * bw;
      ctx.fillText(t.label, px, H - pad.b + 8);
    });
  }

  // ---------- SIM 1: Gambler's Ruin ----------
  function runRuin() {
    const B = +$('ruin-b').value, T = +$('ruin-t').value, p = +$('ruin-p').value / 100;
    const bet = +$('ruin-bet').value, N = +$('ruin-n').value, maxSteps = Math.min(+$('ruin-max').value, 4000);
    const q = 1 - p;
    let ruins = 0, wins = 0, timeouts = 0, stepSum = 0;
    const drawPaths = [];
    const pathsToDraw = 20;
    const i = Math.floor(B / bet), k = Math.ceil(T / bet);
    for (let n = 0; n < N; n++) {
      let cap = B, steps = 0;
      const keep = n < pathsToDraw;
      const path = keep ? [[0, cap]] : null;
      while (cap > 0 && cap < T && steps < maxSteps) {
        cap += rand() < p ? bet : -bet;
        steps++;
        if (keep) path.push([steps, cap]);
      }
      stepSum += steps;
      if (cap <= 0) ruins++;
      else if (cap >= T) wins++;
      else timeouts++;
      if (keep) drawPaths.push(path);
    }
    let theory;
    if (i <= 0) theory = 1;
    else if (k <= i) theory = 0;
    else if (Math.abs(p - 0.5) < 1e-9) theory = 1 - i / k;
    else {
      const r = q / p;
      const a = Math.pow(r, i), b = Math.pow(r, k);
      theory = (a - b) / (1 - b);
    }
    theory = Math.max(0, Math.min(1, theory));

    $('ruin-r-ruin').textContent = fmtPct(ruins / N);
    $('ruin-r-win').textContent = fmtPct(wins / N);
    $('ruin-r-steps').textContent = fmtNum(stepSum / N);
    $('ruin-r-theory').textContent = fmtPct(theory);
    const drawnMaxStep = Math.max(1, ...drawPaths.map((p) => p[p.length - 1][0]));
    chart('ruin-canvas', drawPaths.map((pts, idx) => ({
      points: pts, color: idx % 3 === 0 ? COLORS.red : (idx % 3 === 1 ? COLORS.amber : COLORS.blue),
      width: 1, alpha: .5
    })).concat([{ points: [[0, T], [drawnMaxStep, T]], color: COLORS.green, dash: [5, 4], width: 1.5, label: '目标线' }]), {
      yFmt: (y) => fmtNum(y), xFmt: (x) => fmtNum(x), legend: true, xMin: 0, xMax: drawnMaxStep
    });
    setStatus('ruin', N.toLocaleString() + ' 条路径 · 超时 ' + timeouts);
    addRuns(N);
  }

  // ---------- SIM 2: Survival Decay ----------
  function runSurvival() {
    const p = +$('sur-p').value / 100, n = +$('sur-n').value, pc = +$('sur-c').value / 100;
    const M = +$('sur-m').value;
    let survived = 0;
    for (let m = 0; m < M; m++) {
      let ok = true;
      for (let j = 0; j < n; j++) if (rand() > p) { ok = false; break; }
      if (ok) survived++;
    }
    const pn = Math.pow(p, n), cn = Math.pow(pc, n);
    $('sur-r-pn').textContent = fmtPct(pn, pn < .01 ? 4 : 2);
    $('sur-r-sim').textContent = fmtPct(survived / M, survived / M < .01 ? 3 : 2);
    $('sur-r-cmp').textContent = fmtPct(cn, cn < .01 ? 4 : 2);
    $('sur-r-dead').textContent = fmtPct(1 - pn, 3);
    const s1 = [], s2 = [], maxN = Math.max(n, 12);
    for (let j = 0; j <= maxN; j++) { s1.push([j, Math.pow(p, j)]); s2.push([j, Math.pow(pc, j)]); }
    chart('sur-canvas', [
      { points: s1, color: COLORS.red, label: 'p = ' + p.toFixed(2), width: 2 },
      { points: s2, color: COLORS.amber, label: 'p = ' + pc.toFixed(2), width: 1.6, dash: [5, 4] }
    ], { yFmt: (y) => (y * 100).toFixed(y < .01 ? 2 : 0) + '%', xFmt: (x) => x.toFixed(0), xMin: 0, xMax: maxN });
    setStatus('survival', M.toLocaleString() + ' 次重复实验');
    addRuns(M);
  }

  // ---------- SIM 3: Russian Roulette ----------
  function runRoulette() {
    const S = +$('rou-s').value, k = Math.min(+$('rou-k').value, S - 1), n = +$('rou-n').value;
    const M = +$('rou-m').value;
    const one = (S - k) / S;
    let survived = 0;
    for (let m = 0; m < M; m++) {
      let ok = true;
      for (let j = 0; j < n; j++) {
        if (rand() < k / S) { ok = false; break; }
      }
      if (ok) survived++;
    }
    $('rou-r-pn').textContent = fmtPct(Math.pow(one, n), Math.pow(one, n) < .01 ? 4 : 2);
    $('rou-r-one').textContent = fmtPct(one);
    $('rou-r-exp').textContent = (S / k).toFixed(2) + ' 枪';
    $('rou-r-sim').textContent = fmtPct(survived / M, survived / M < .01 ? 3 : 2);
    const pts = [], simPts = [];
    // empirical survival at each shot
    const alive = new Array(n + 1).fill(0);
    for (let m = 0; m < M; m++) {
      let j = 0;
      for (; j < n; j++) if (rand() < k / S) break;
      alive[j]++;
    }
    let cum = 0;
    for (let j = 0; j <= n; j++) { cum += alive[j]; simPts.push([j, cum / M]); }
    for (let j = 0; j <= n; j++) pts.push([j, Math.pow(one, j)]);
    chart('rou-canvas', [
      { points: pts, color: COLORS.red, label: '理论', width: 2 },
      { points: simPts, color: COLORS.green, label: '模拟', width: 1.5, alpha: .85 }
    ], { yFmt: (y) => (y * 100).toFixed(0) + '%', xFmt: (x) => x.toFixed(0), xMin: 0, xMax: n });
    setStatus('roulette', M.toLocaleString() + ' 次重复实验');
    addRuns(M);
  }

  // ---------- SIM 4: Monty Hall ----------
  function runMonty() {
    const D = +$('mon-d').value, H = Math.min(+$('mon-h').value, D - 2);
    const N = +$('mon-n').value;
    let stayWin = 0, swapWin = 0;
    const cs = [], cw = [];
    const checkpoints = [];
    for (let f = 1; f <= 20; f++) checkpoints.push(Math.max(1, Math.floor(N * f / 20)));
    let ci = 0;
    for (let i = 1; i <= N; i++) {
      const prize = Math.floor(rand() * D);
      const pick = Math.floor(rand() * D);
      if (pick === prize) stayWin++;
      // host (who knows the prize) opens H goat doors, never the player's pick
      const candidates = [];
      for (let d = 0; d < D; d++) if (d !== pick && d !== prize) candidates.push(d);
      const opened = [];
      for (let h = 0; h < H && candidates.length; h++) {
        opened.push(candidates.splice(Math.floor(rand() * candidates.length), 1)[0]);
      }
      // switching picks uniformly among unopened doors except the original one
      const remaining = [];
      for (let d = 0; d < D; d++) if (d !== pick && opened.indexOf(d) < 0) remaining.push(d);
      if (pick !== prize && remaining.length && remaining[Math.floor(rand() * remaining.length)] === prize) swapWin++;
      if (ci < checkpoints.length && i === checkpoints[ci]) {
        cs.push([i, stayWin / i]); cw.push([i, swapWin / i]); ci++;
      }
    }
    const tStay = 1 / D, tSwap = (D - 1) / D / (D - 1 - H);
    $('mon-r-stay').textContent = fmtPct(stayWin / N);
    $('mon-r-swap').textContent = fmtPct(swapWin / N);
    $('mon-r-tstay').textContent = fmtPct(tStay);
    $('mon-r-tswap').textContent = fmtPct(tSwap);
    chart('mon-canvas', [
      { points: cs, color: COLORS.red, label: '坚持', width: 1.8 },
      { points: cw, color: COLORS.green, label: '换门', width: 2 },
      { points: [[1, tStay], [N, tStay]], color: COLORS.red, dash: [4, 4], alpha: .5, width: 1 },
      { points: [[1, tSwap], [N, tSwap]], color: COLORS.green, dash: [4, 4], alpha: .5, width: 1 }
    ], { yFmt: (y) => (y * 100).toFixed(0) + '%', xFmt: (x) => fmtNum(x), xMin: 0, xMax: N });
    setStatus('monty', N.toLocaleString() + ' 局 · 主持人开 ' + H + ' 门');
    addRuns(N);
  }

  // ---------- SIM 5: Expected Value ----------
  function runEV() {
    const p = +$('ev-p').value / 100, W = +$('ev-w').value, L = +$('ev-l').value;
    const G = +$('ev-g').value, M = +$('ev-m').value;
    const ev = p * W - (1 - p) * L;
    const sigma = Math.sqrt(p * (1 - p)) * (W + L);
    let losers = 0;
    const finals = [];
    for (let m = 0; m < M; m++) {
      let total = 0;
      for (let g = 0; g < G; g++) total += rand() < p ? W : -L;
      finals.push(total);
      if (total < 0) losers++;
    }
    $('ev-r-ev').textContent = ev.toFixed(4);
    $('ev-r-total').textContent = (G * ev).toFixed(1);
    $('ev-r-lose').textContent = fmtPct(losers / M, 1);
    $('ev-r-sd').textContent = (Math.sqrt(G) * sigma).toFixed(1);
    // histogram with fixed bins around theoretical range
    const sd = Math.sqrt(G) * sigma, center = G * ev;
    const lo = Math.min(center - 3 * sd, Math.min.apply(null, finals));
    const hi = Math.max(center + 3 * sd, Math.max.apply(null, finals));
    const bins = 26, counts = new Array(bins).fill(0);
    finals.forEach((v) => {
      let b = Math.floor((v - lo) / (hi - lo) * bins);
      b = Math.max(0, Math.min(bins - 1, b)); counts[b]++;
    });
    bars('ev-canvas', counts, {
      color: ev >= 0 ? COLORS.blue : COLORS.red,
      xTicks: [0, 6, 12, 18, 24].map((b) => ({ i: b, label: fmtNum(lo + (hi - lo) * b / bins) }))
    });
    setStatus('ev', M.toLocaleString() + ' 名玩家 × ' + G + ' 局');
    addRuns(M * G);
  }

  // ---------- SIM 6: Kelly ----------
  function runKelly() {
    const p = +$('kel-p').value / 100, b = +$('kel-b').value / 10;
    const W0 = +$('kel-w').value, G = +$('kel-g').value, N = +$('kel-n').value;
    const q = 1 - p;
    const fStar = Math.max(0, (b * p - q) / b);
    const strategies = [
      { name: '全凯利', f: fStar, color: COLORS.red, medianPath: new Array(G + 1).fill(0), finals: [] },
      { name: '半凯利', f: fStar / 2, color: COLORS.amber, medianPath: new Array(G + 1).fill(0), finals: [] },
      { name: '固定10%', f: 0.1, color: COLORS.blue, medianPath: new Array(G + 1).fill(0), finals: [] },
      { name: '梭哈', f: 1, color: COLORS.dim, medianPath: new Array(G + 1).fill(0), finals: [] }
    ];
    strategies.forEach((s) => {
      const snapshots = [];
      for (let n = 0; n < N; n++) {
        let w = W0;
        const snap = new Array(G + 1).fill(0);
        snap[0] = w;
        for (let g = 1; g <= G; g++) {
          if (w <= 1e-9) { w = 0; snap[g] = 0; continue; }
          w = w * (rand() < p ? (1 + s.f * b) : (1 - s.f));
          snap[g] = w;
        }
        snapshots.push(snap);
        s.finals.push(w);
      }
      for (let g = 0; g <= G; g++) {
        const vals = snapshots.map((sn) => sn[g]);
        s.medianPath[g] = Math.max(1e-9, median(vals));
      }
    });
    $('kel-r-f').textContent = fmtPct(fStar, 1);
    $('kel-r-full').textContent = fmtNum(strategies[0].finals.reduce((a, v) => a + v, 0) / N);
    $('kel-r-half').textContent = fmtNum(strategies[1].finals.reduce((a, v) => a + v, 0) / N);
    $('kel-r-allin').textContent = fmtPct(strategies[3].finals.filter((v) => v <= 1e-9).length / N, 1);
    const chartSeries = strategies.map((s) => ({
      points: s.medianPath.map((v, g) => [g, Math.log10(Math.max(v, 1e-9))]),
      color: s.color, label: s.name, width: s.name === '梭哈' ? 1 : 2
    }));
    chart('kel-canvas', chartSeries, {
      yFmt: (y) => '10^' + y.toFixed(0), xFmt: (x) => x.toFixed(0), xMin: 0, xMax: G
    });
    setStatus('kelly', N.toLocaleString() + ' 条资金路径 × ' + G + ' 局');
    addRuns(N * G);
  }

  // ---------- wiring ----------
  const RUNNERS = { ruin: runRuin, survival: runSurvival, roulette: runRoulette, monty: runMonty, ev: runEV, kelly: runKelly };
  const RANGE_LABELS = {
    'ruin-b': 'ruin-b-v', 'ruin-t': 'ruin-t-v', 'ruin-p': 'ruin-p-v', 'ruin-bet': 'ruin-bet-v',
    'ruin-n': 'ruin-n-v', 'ruin-max': 'ruin-max-v',
    'sur-p': 'sur-p-v', 'sur-n': 'sur-n-v', 'sur-m': 'sur-m-v', 'sur-c': 'sur-c-v',
    'rou-s': 'rou-s-v', 'rou-k': 'rou-k-v', 'rou-n': 'rou-n-v', 'rou-m': 'rou-m-v',
    'mon-d': 'mon-d-v', 'mon-n': 'mon-n-v', 'mon-h': 'mon-h-v',
    'ev-p': 'ev-p-v', 'ev-w': 'ev-w-v', 'ev-l': 'ev-l-v', 'ev-g': 'ev-g-v', 'ev-m': 'ev-m-v',
    'kel-p': 'kel-p-v', 'kel-b': 'kel-b-v', 'kel-w': 'kel-w-v', 'kel-g': 'kel-g-v', 'kel-n': 'kel-n-v'
  };
  const DECIMALS = { 'ruin-p': 2, 'sur-p': 2, 'sur-c': 2, 'ev-p': 2, 'kel-p': 2, 'kel-b': 1 };

  function refreshLabels() {
    Object.keys(RANGE_LABELS).forEach((id) => {
      const el = $(id), out = $(RANGE_LABELS[id]);
      if (!el || !out) return;
      const d = DECIMALS[id];
      let v = +el.value;
      if (id === 'kel-b') v = v / 10;
      else if (id === 'kel-p') v = v / 100;
      else if (d === 2 && ['ruin-p','sur-p','sur-c','ev-p'].indexOf(id) >= 0) v = v / 100;
      out.textContent = d !== undefined ? v.toFixed(d) : v.toLocaleString('en-US');
    });
  }

  function activate(name) {
    document.querySelectorAll('.sim-view').forEach((v) => v.classList.add('hidden'));
    const view = $('view-' + name);
    if (view) view.classList.remove('hidden');
    document.querySelectorAll('#simNav button').forEach((b) => b.classList.toggle('active', b.dataset.sim === name));
    if (history.replaceState) history.replaceState(null, '', '#sim-' + name);
  }

  document.querySelectorAll('#simNav button').forEach((btn) => {
    btn.addEventListener('click', () => activate(btn.dataset.sim));
  });
  document.querySelectorAll('[data-run]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.run;
      setStatus(key, '计算中…');
      setTimeout(() => { try { RUNNERS[key](); } catch (e) { setStatus(key, '错误：' + e.message); console.error(e); } }, 10);
    });
  });
  Object.keys(RANGE_LABELS).forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('input', refreshLabels);
  });

  window.addEventListener('DOMContentLoaded', () => {
    refreshLabels();
    const hash = (location.hash || '').replace('#sim-', '');
    if (RUNNERS[hash]) activate(hash);
    // run all models on first load so every view has real numbers
    Object.keys(RUNNERS).forEach((key) => RUNNERS[key]());
  });
})();
