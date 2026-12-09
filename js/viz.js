/* 九死一生 · 动态可视化引擎
   纯原生，零依赖。把公式和概率变成看得见的过程。
   - 滚动淡入：元素进入视口时揭示
   - 数字滚动：结果数字从 0 跳到目标值
   - 生存衰减：折线逐点绘制 + 节点逐个点亮，直观看到 0.9⁹ = 0.387%
   - 公式解释：hover 公式显示人话解读
   - 沙盘联动：图表从左到右画出 + 结果数字滚动 */
(function () {
  'use strict';

  const $ = (s, ctx) => (ctx || document).querySelector(s);
  const $$ = (s, ctx) => Array.prototype.slice.call((ctx || document).querySelectorAll(s));
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const fmtPct = (v, d) => (v * 100).toFixed(d === undefined ? 2 : d) + '%';

  /* ---------- 1. 滚动淡入 ---------- */
  function initReveal() {
    if (REDUCED || !('IntersectionObserver' in window)) return;
    const items = $$('.reveal');
    if (!items.length) return;
    items.forEach((el) => el.classList.add('reveal-ready'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('reveal-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
    items.forEach((el) => io.observe(el));
    // 兜底：4 秒后揭示所有仍在隐藏态的元素，避免锚点跳转/截图时出现空白
    setTimeout(() => items.forEach((el) => el.classList.add('reveal-in')), 4000);
  }

  /* ---------- 2. 数字滚动 ---------- */
  function countUp(el, target, opts) {
    opts = opts || {};
    if (REDUCED) { el.textContent = target; return; }
    const dur = opts.duration || 900;
    const prefix = opts.prefix || '';
    const suffix = opts.suffix || '';
    const decimals = opts.decimals === undefined ? 2 : opts.decimals;
    const isPct = opts.pct === true;
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      const v = target * easeOut(t);
      el.textContent = prefix + (isPct ? (v * 100).toFixed(decimals) + '%' : v.toFixed(decimals)) + suffix;
      if (t < 1) requestAnimationFrame(frame);
      else el.textContent = prefix + (isPct ? (target * 100).toFixed(decimals) + '%' : target.toFixed(decimals)) + suffix;
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 3. 生存衰减可视化（首页） ---------- */
  function initSurvivalViz() {
    const root = $('#survival-viz');
    if (!root) return;
    const p = 0.9, n = 9;
    const svg = $('#survival-svg', root);
    const label = $('#survival-label', root);
    const status = $('#survival-status', root);
    const play = $('#survival-play', root);
    const W = 760, H = 260, pad = { l: 56, r: 24, t: 26, b: 42 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const Y = (v) => pad.t + ih - v * ih; // v 0..1
    const X = (i) => pad.l + (i / n) * iw;

    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs) => {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      return e;
    };

    // 网格与坐标轴
    const g = mk('g', {});
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      g.appendChild(mk('line', { x1: pad.l, y1: Y(v), x2: W - pad.r, y2: Y(v), stroke: '#dedbd2', 'stroke-width': 1 }));
      const t = mk('text', { x: pad.l - 10, y: Y(v) + 4, 'text-anchor': 'end', fill: '#86827a', 'font-size': 11, 'font-family': 'monospace' });
      t.textContent = (v * 100).toFixed(0) + '%';
      g.appendChild(t);
    });
    g.appendChild(mk('line', { x1: pad.l, y1: Y(0), x2: W - pad.r, y2: Y(0), stroke: '#bdb9ae', 'stroke-width': 1 }));
    svg.appendChild(g);

    // 对照组 p=0.8（虚线，静态）
    const cmpPath = mk('path', {
      d: Array.from({ length: n + 1 }, (_, i) => (i ? 'L' : 'M') + X(i) + ',' + Y(Math.pow(0.8, i))).join(' '),
      fill: 'none', stroke: '#a56b16', 'stroke-width': 1.5, 'stroke-dasharray': '5 4', opacity: 0.55
    });
    svg.appendChild(cmpPath);

    // 主折线路径（逐点绘制）
    const path = mk('path', { d: '', fill: 'none', stroke: '#c8412f', 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    svg.appendChild(path);
    const nodeLayer = mk('g', {});
    svg.appendChild(nodeLayer);

    const nodes = [];
    for (let i = 0; i <= n; i++) {
      const c = mk('circle', { cx: X(i), cy: Y(Math.pow(p, i)), r: 0, fill: '#fdfcf9', stroke: '#c8412f', 'stroke-width': 2 });
      const t = mk('text', { x: X(i), y: Y(Math.pow(p, i)) - 14, 'text-anchor': 'middle', fill: '#c8412f', 'font-size': 11, 'font-family': 'monospace', opacity: 0 });
      t.textContent = fmtPct(Math.pow(p, i), i === 0 ? 0 : (Math.pow(p, i) < 0.01 ? 3 : 1));
      nodeLayer.appendChild(c); nodeLayer.appendChild(t);
      nodes.push({ c, t });
    }

    let running = false;
    function reset() {
      running = false;
      path.setAttribute('d', '');
      nodes.forEach((nd) => { nd.c.setAttribute('r', 0); nd.t.setAttribute('opacity', 0); });
      label.textContent = '100%';
      status.textContent = '点击播放，看高概率如何塌缩';
    }
    function playAnim() {
      if (running) return;
      reset(); running = true;
      status.textContent = '推演中…';
      const start = performance.now();
      const stepMs = 420;
      function frame(now) {
        const t = (now - start) / stepMs;
        const upto = Math.min(n, t);
        let d = '';
        for (let i = 0; i <= Math.floor(upto); i++) d += (i ? 'L' : 'M') + X(i) + ',' + Y(Math.pow(p, i)) + ' ';
        if (upto > Math.floor(upto)) {
          const i = Math.floor(upto), f = upto - i;
          const v0 = Math.pow(p, i), v1 = Math.pow(p, i + 1);
          d += 'L' + (X(i) + (X(i + 1) - X(i)) * f) + ',' + Y(v0 + (v1 - v0) * f);
        }
        path.setAttribute('d', d.trim());
        const cur = Math.floor(upto);
        for (let i = 0; i <= cur; i++) {
          const r = i === cur ? 4 + 1.5 * Math.sin(t * 6) : 4;
          nodes[i].c.setAttribute('r', r);
          nodes[i].t.setAttribute('opacity', 1);
        }
        label.textContent = fmtPct(Math.pow(p, cur), Math.pow(p, cur) < 0.01 ? 3 : 1);
        if (t < n) requestAnimationFrame(frame);
        else { running = false; status.textContent = '九次之后，只剩 38.7% —— 这就是"九死一生"的代价'; }
      }
      requestAnimationFrame(frame);
    }

    reset();
    if (play) play.addEventListener('click', playAnim);
    // 进入视口自动播放一次
    if ('IntersectionObserver' in window && !REDUCED) {
      const io = new IntersectionObserver((e) => {
        if (e[0].isIntersecting) { playAnim(); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(root);
    } else if (!REDUCED) { setTimeout(playAnim, 400); }
  }

  /* ---------- 4. 公式 hover 解释 ---------- */
  function initFormulaTips() {
    $$('[data-explain]').forEach((el) => {
      // 结果数值用 CSS ::after 显示解释（countUp 会重写 textContent，DOM 子节点会被冲掉）
      if (el.classList && el.classList.contains('value')) {
        el.classList.add('has-tip');
        return;
      }
      const tip = document.createElement('span');
      tip.className = 'formula-tip';
      tip.textContent = el.getAttribute('data-explain');
      el.appendChild(tip);
      el.classList.add('has-tip');
    });
  }

  /* ---------- 5. 沙盘结果数字滚动 ---------- */
  function initSandboxEnhance() {
    if (!$('#simNav')) return;
    const values = $$('.result .value');
    values.forEach((el) => el.setAttribute('data-last', el.textContent.trim()));
    const mo = new MutationObserver((muts) => {
      muts.forEach((m) => {
        const el = m.target;
        if (!el.classList || !el.classList.contains('value')) return;
        if (el.getAttribute('data-animating') === '1') return;
        const txt = el.textContent.trim();
        if (txt === el.getAttribute('data-last')) return;
        el.setAttribute('data-last', txt);
        const mnum = txt.match(/^(-?\d+(?:\.\d+)?)(%|K|M|B|倍|枪|局)?$/);
        if (!mnum || REDUCED) return;
        const target = parseFloat(mnum[1]);
        const suffix = mnum[2] || '';
        const dec = (mnum[1].split('.')[1] || '').length;
        el.setAttribute('data-animating', '1');
        countUp(el, target, { duration: 650, decimals: dec, suffix: suffix });
        setTimeout(() => el.setAttribute('data-animating', '0'), 720);
      });
    });
    values.forEach((el) => mo.observe(el, { childList: true, characterData: true, subtree: true }));
  }

  /* ---------- boot ---------- */
  function boot() {
    initReveal();
    initFormulaTips();
    initSurvivalViz();
    initSandboxEnhance();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
