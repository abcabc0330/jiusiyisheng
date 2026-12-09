/* 九死一生 · 逐条规则的动画图解
   每条规则一个会动的 mini-demo，点击"看图示"展开。
   纯原生 canvas/SVG，零依赖。 */
(function () {
  'use strict';

  const $ = (s, ctx) => (ctx || document).querySelector(s);
  const $$ = (s, ctx) => Array.prototype.slice.call((ctx || document).querySelectorAll(s));
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 每条规则一个动画绘制函数：ctx, w, h, t(秒), 随机种子
  const DEMOS = {
    ruin: {
      title: '本金随机游走，撞到 0 就出局',
      draw(c, w, h, t) {
        const pad = 30, mid = h * 0.45;
        grid(c, w, h, pad);
        line(c, w, h, pad, mid, '#bdb9ae', [4, 4]);
        text(c, '破产线 0', pad + 4, h - 10, '#c8412f', 11);
        text(c, '目标线', pad + 4, pad + 12, '#2a7d5b', 11);
        // 多条随机路径，随时间逐步显现
        for (let k = 0; k < 5; k++) {
          const seed = k + 1;
          let v = 0.5, pts = [];
          for (let i = 0; i <= 60; i++) {
            const n = Math.sin((i + seed * 7) * 12.9898) * 43758.5453;
            const r = n - Math.floor(n);
            v += (r - 0.48) * 0.055;
            v = Math.max(0.05, Math.min(0.95, v));
            pts.push([pad + i / 60 * (w - 2 * pad), h - pad - v * (h - 2 * pad)]);
          }
          const show = Math.min(pts.length, Math.floor((t * 14 + k * 8) % 75));
          c.strokeStyle = ['#c8412f', '#a56b16', '#3a659f', '#7b7f88', '#2a7d5b'][k];
          c.globalAlpha = 0.75; c.lineWidth = 1.5; c.beginPath();
          pts.slice(0, show).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
          c.stroke(); c.globalAlpha = 1;
        }
      }
    },
    kelly: {
      title: '下注超过 f*，长期增长反而变慢',
      draw(c, w, h, t) {
        const pad = 30; grid(c, w, h, pad);
        const N = 80;
        const series = [
          { f: 0.1, color: '#c8412f', label: '全凯利 f*' },
          { f: 0.05, color: '#2a7d5b', label: '半凯利' },
          { f: 0.25, color: '#7b7f88', label: '梭哈/过度' }
        ];
        series.forEach((s, k) => {
          let v = 30; const pts = [];
          for (let i = 0; i <= N; i++) {
            // 对数增长：f* 最大，过度下注波动大
            v = 30 * Math.exp((s.f === 0.1 ? 0.022 : s.f === 0.05 ? 0.013 : -0.004) * i);
            pts.push([pad + i / N * (w - 2 * pad), h - pad - Math.min(1, Math.log(v / 20) / Math.log(200)) * (h - 2 * pad)]);
          }
          const show = Math.min(N, Math.floor((t * 20 + k * 10) % 100));
          c.strokeStyle = s.color; c.lineWidth = 2; c.beginPath();
          pts.slice(0, show).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
          c.stroke();
          text(c, s.label, w - pad - 76, pad + 12 + k * 16, s.color, 10);
        });
      }
    },
    survival: {
      title: '单次 90% 生还，九次相乘后只剩 38.7%',
      draw(c, w, h, t) {
        const pad = 26, n = 9;
        const step = (w - 2 * pad) / n;
        const now = Math.min(n, (t * 1.3) % (n + 2));
        for (let i = 0; i < n; i++) {
          const alive = Math.pow(0.9, i + 1);
          const x = pad + i * step + step * 0.15;
          const on = i < now;
          c.fillStyle = on ? '#c8412f' : '#e6e3da';
          c.globalAlpha = on ? 0.35 + alive * 0.65 : 1;
          roundRect(c, x, h * 0.35, step * 0.7, h * 0.3, 3); c.fill();
          c.globalAlpha = 1;
          text(c, (i + 1) + '', x + step * 0.35 - 3, h * 0.35 - 8, '#86827a', 10);
          if (on && i === Math.floor(now) - 1) {
            text(c, (alive * 100).toFixed(1) + '%', x + step * 0.35 - 16, h * 0.78, '#c8412f', 11);
          }
        }
        text(c, '每多一次，格子就更暗一分', pad, h - 8, '#86827a', 10);
      }
    },
    monty: {
      title: '主持人开空门后，换门胜率从 1/3 变 2/3',
      draw(c, w, h, t) {
        const pad = 30, dw = 46, gap = 22;
        const xs = [w / 2 - dw - gap, w / 2, w / 2 + dw + gap];
        const openAt = 1.6 + (t % 4);
        xs.forEach((x, i) => {
          const open = t > openAt && i === 1;
          c.fillStyle = open ? '#f1efe8' : '#c8412f';
          c.globalAlpha = open ? 1 : 0.85;
          roundRect(c, x - dw / 2, h * 0.3, dw, h * 0.32, 3); c.fill();
          c.globalAlpha = 1;
          text(c, open ? '🐐' : '门', x - (open ? 6 : 8), h * 0.3 + h * 0.19, open ? '#86827a' : '#fff', 14);
        });
        const p = (t % 4) / 4;
        text(c, '不换 1/3', pad, h - 10, '#86827a', 11);
        text(c, '换门 2/3', w - pad - 62, h - 10, '#2a7d5b', 11);
        // 箭头从门1滑向门3
        const ax = xs[0] + (xs[2] - xs[0]) * p;
        c.strokeStyle = '#2a7d5b'; c.lineWidth = 2; c.beginPath();
        c.moveTo(ax, h * 0.22); c.lineTo(ax + 12, h * 0.22); c.stroke();
      }
    },
    fallacy: {
      title: '独立事件没有记忆：连输不会提高下一次胜率',
      draw(c, w, h, t) {
        const pad = 30, n = 10, step = (w - 2 * pad) / n;
        const seq = [1, 0, 1, 0, 0, 1, 0, 0, 0, 0]; // 1=红 0=黑
        for (let i = 0; i < n; i++) {
          const x = pad + i * step;
          const on = (t * 3) % 12 > i;
          c.fillStyle = seq[i] ? '#c8412f' : '#3a659f';
          c.globalAlpha = on ? 0.85 : 0.15;
          roundRect(c, x + 2, h * 0.3, step - 6, h * 0.26, 2); c.fill();
        }
        c.globalAlpha = 1;
        // 下一把固定 50%
        const bw = (w - 2 * pad) * 0.5;
        c.fillStyle = '#c8412f'; roundRect(c, pad, h * 0.7, bw, 10, 2); c.fill();
        c.fillStyle = '#3a659f'; roundRect(c, pad + bw, h * 0.7, bw, 10, 2); c.fill();
        text(c, '红 50%', pad + 4, h * 0.7 - 6, '#c8412f', 10);
        text(c, '黑 50%', pad + bw + 4, h * 0.7 - 6, '#3a659f', 10);
        text(c, '连输之后，下一把仍是 50/50', pad, h - 8, '#86827a', 10);
      }
    },
    roulette: {
      title: '每扣一次扳机，生还率再乘 (S−k)/S',
      draw(c, w, h, t) {
        const cx = w * 0.3, cy = h * 0.5, r = Math.min(h * 0.32, 46);
        const S = 6, k = 1;
        for (let i = 0; i < S; i++) {
          const a0 = (i / S) * Math.PI * 2 - Math.PI / 2;
          const a1 = ((i + 1) / S) * Math.PI * 2 - Math.PI / 2;
          c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a0, a1); c.closePath();
          c.fillStyle = i === 0 ? '#c8412f' : '#f1efe8'; c.fill();
          c.strokeStyle = '#d8d5cc'; c.stroke();
        }
        const a = (t * 0.9) % (Math.PI * 2);
        c.strokeStyle = '#1c1b19'; c.lineWidth = 2; c.beginPath();
        c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke();
        const n = Math.floor(t * 0.9 / (Math.PI * 2)) + 1;
        text(c, '开 ' + n + ' 枪', w * 0.62, h * 0.4, '#1c1b19', 14);
        text(c, '生还 (5/6)ⁿ', w * 0.62, h * 0.6, '#c8412f', 12);
      }
    },
    ev: {
      title: 'EV = p·W − (1−p)·L，正值只说方向不说结果',
      draw(c, w, h, t) {
        const pad = 30, mid = w / 2, base = h * 0.7;
        c.strokeStyle = '#8f8b83'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(mid, base); c.lineTo(mid, h * 0.25); c.stroke(); // 支柱
        const swing = Math.sin(t * 1.4) * 0.12;
        c.beginPath(); c.moveTo(pad, base - 6 + swing * 60); c.lineTo(w - pad, base - 6 - swing * 60); c.stroke();
        const lw = 60 + swing * 40, rw = 60 - swing * 40;
        c.fillStyle = '#2a7d5b'; roundRect(c, mid - lw - 6, base - 6 + swing * 60 - 16, lw, 16, 2); c.fill();
        c.fillStyle = '#c8412f'; roundRect(c, mid + 6, base - 6 - swing * 60 - 16, rw, 16, 2); c.fill();
        text(c, 'p·W 赢', mid - lw - 6, base - 26 + swing * 60, '#2a7d5b', 10);
        text(c, '(1−p)·L 输', mid + 6, base - 26 - swing * 60, '#c8412f', 10);
      }
    },
    variance: {
      title: '两个游戏 EV 相同，方差不同，风险曲线天差地别',
      draw(c, w, h, t) {
        const pad = 30, mid = w / 2, base = h * 0.78;
        grid(c, w, h, pad);
        c.strokeStyle = '#bdb9ae'; c.beginPath(); c.moveTo(mid, pad); c.lineTo(mid, base); c.stroke();
        const bell = (sigma, color) => {
          c.beginPath();
          for (let x = pad; x <= w - pad; x += 3) {
            const d = (x - mid) / sigma;
            const y = base - Math.exp(-d * d / 2) * (base - pad) * 0.8;
            x === pad ? c.moveTo(x, y) : c.lineTo(x, y);
          }
          c.strokeStyle = color; c.lineWidth = 2; c.stroke();
        };
        bell(24, '#2a7d5b'); // 窄
        bell(70 + Math.sin(t) * 12, '#c8412f'); // 宽，呼吸
        text(c, '低方差', pad + 4, pad + 12, '#2a7d5b', 10);
        text(c, '高方差', w - pad - 46, pad + 12, '#c8412f', 10);
      }
    },
    ll: {
      title: '样本越多，频率才越靠近概率',
      draw(c, w, h, t) {
        const pad = 30, mid = h * 0.45;
        grid(c, w, h, pad);
        line(c, w, h, pad, mid, '#bdb9ae', [4, 4]);
        c.beginPath();
        for (let i = 0; i <= 100; i++) {
          const x = pad + i / 100 * (w - 2 * pad);
          const damp = Math.exp(-i / 22) * 0.18;
          const n = Math.sin(i * 1.7) * 43758.5453;
          const r = (n - Math.floor(n)) - 0.5;
          const y = mid + (r * 2 * damp + Math.sin(i * 0.15) * 0.05) * h;
          i ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = '#3a659f'; c.lineWidth = 1.6; c.stroke();
        const cursor = pad + ((t * 0.25) % 1) * (w - 2 * pad);
        c.strokeStyle = '#c8412f'; c.lineWidth = 1; c.beginPath(); c.moveTo(cursor, pad); c.lineTo(cursor, h - pad); c.stroke();
        text(c, '样本量 →', w - pad - 60, h - 8, '#86827a', 10);
      }
    },
    tail: {
      title: '99% 的小赢，抵不过 1% 的归零',
      draw(c, w, h, t) {
        const pad = 30, base = h * 0.78;
        grid(c, w, h, pad);
        c.beginPath();
        for (let x = pad; x <= w - pad; x += 3) {
          const u = (x - pad) / (w - 2 * pad);
          const spike = Math.exp(-Math.pow((u - 0.72) * 7, 2)) * 0.55;
          const tailL = u < 0.25 ? (0.25 - u) * 1.2 : 0;
          const y = base - (spike + tailL * (0.8 + Math.sin(t) * 0.15)) * (base - pad);
          x === pad ? c.moveTo(x, y) : c.lineTo(x, y);
        }
        c.strokeStyle = '#c8412f'; c.lineWidth = 2; c.stroke();
        c.fillStyle = 'rgba(200,65,47,.12)';
        c.fillRect(pad, base - 30, (w - 2 * pad) * 0.22, 30);
        text(c, '肥尾：小概率的大损失', pad + 4, pad + 12, '#c8412f', 10);
      }
    },
    ratio: {
      title: '胜率 30% 也能赢，只要 p·b > q',
      draw(c, w, h, t) {
        const pad = 30, mid = w / 2, base = h * 0.8;
        const bh = (0.35 + Math.sin(t) * 0.08) * (base - pad);
        const lh = (0.22 + Math.sin(t + 1) * 0.05) * (base - pad);
        c.fillStyle = '#2a7d5b'; roundRect(c, mid - 70, base - bh, 56, bh, 2); c.fill();
        c.fillStyle = '#c8412f'; roundRect(c, mid + 14, base - lh, 56, lh, 2); c.fill();
        text(c, 'p·b = ' + (bh / (base - pad) * 100).toFixed(0), mid - 66, base - bh - 8, '#2a7d5b', 11);
        text(c, 'q = ' + (lh / (base - pad) * 100).toFixed(0), mid + 18, base - lh - 8, '#c8412f', 11);
        text(c, '绿柱 > 红柱 → 值得下注', pad, h - 8, '#86827a', 10);
      }
    },
    hot: {
      title: '独立还是相关？先判明，再谈策略',
      draw(c, w, h, t) {
        const pad = 30, mid = h * 0.5;
        const line1 = [], line2 = [];
        for (let i = 0; i <= 60; i++) {
          const x = pad + i / 60 * (w - 2 * pad);
          const n = Math.sin(i * 3.7) * 43758.5453, r = (n - Math.floor(n)) - 0.5;
          line1.push([x, mid - 40 + Math.sin(i * 0.2) * 22 + r * 6]);
          line2.push([x, mid + 40 + r * 26]);
        }
        c.strokeStyle = '#2a7d5b'; c.lineWidth = 1.8; c.beginPath();
        line1.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
        c.strokeStyle = '#c8412f'; c.beginPath();
        line2.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
        text(c, '相关（有记忆）', pad + 4, pad + 12, '#2a7d5b', 10);
        text(c, '独立（无记忆）', pad + 4, pad + 26, '#c8412f', 10);
      }
    }
  };

  // canvas helpers
  function grid(c, w, h, pad) {
    c.strokeStyle = '#e6e3da'; c.lineWidth = 1;
    for (let y = pad; y < h - pad; y += (h - 2 * pad) / 4) {
      c.beginPath(); c.moveTo(pad, y); c.lineTo(w - pad, y); c.stroke();
    }
  }
  function line(c, w, h, pad, y, color, dash) {
    c.strokeStyle = color; c.setLineDash(dash || []); c.beginPath();
    c.moveTo(pad, y); c.lineTo(w - pad, y); c.stroke(); c.setLineDash([]);
  }
  function text(c, s, x, y, color, size) {
    c.fillStyle = color; c.font = (size || 11) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(s, x, y);
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  // 给规则库每条规则插入"看图示"按钮 + 展开区
  function initRules() {
    const rows = $$('.rule-row');
    if (!rows.length) return;
    // 规则库页 12 条按完整顺序；首页精选 4 条按首页顺序
    const keys = rows.length >= 12
      ? ['ruin', 'kelly', 'survival', 'monty', 'fallacy', 'roulette', 'ev', 'variance', 'll', 'tail', 'ratio', 'hot']
      : ['ruin', 'kelly', 'monty', 'survival'];
    rows.forEach((row, i) => {
      const key = keys[i] || 'ev';
      const demo = DEMOS[key];
      if (!demo) return;
      const btn = document.createElement('button');
      btn.className = 'demo-toggle';
      btn.innerHTML = '▶ 看图示';
      const panel = document.createElement('div');
      panel.className = 'demo-panel';
      panel.innerHTML = '<div class="demo-title">' + demo.title + '</div><canvas class="demo-canvas" width="520" height="180"></canvas>';
      // 插入到规则行末尾（grid 第 4 列之后_newline 整行跨越）
      row.appendChild(btn);
      row.appendChild(panel);
      btn.addEventListener('click', () => {
        const open = panel.classList.toggle('open');
        btn.innerHTML = open ? '▼ 收起图示' : '▶ 看图示';
        if (open) startDemo(panel, key);
      });
    });
  }

  function startDemo(panel, key) {
    const canvas = $('.demo-canvas', panel);
    if (!canvas || canvas._running) return;
    const c = canvas.getContext('2d');
    const demo = DEMOS[key];
    canvas._running = true;
    const t0 = performance.now();
    let visible = true, tick = 0;
    // 滚出视口就跳过绘制，避免多个动画同时跑拖帧
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.02 }).observe(panel);
    }
    function frame(now) {
      if (!panel.classList.contains('open')) { canvas._running = false; return; }
      if (visible && (tick++ % 2 === 0)) {
        const t = (now - t0) / 1000;
        c.clearRect(0, 0, canvas.width, canvas.height);
        demo.draw(c, canvas.width, canvas.height, REDUCED ? 2 : t);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // 沙盘结果卡：给每个结果加人话解释气泡（hover 数值）
  function initResults() {
    const MAP = {
      'ruin-r-ruin': '破产概率：本金归零的模拟占比。理论值在右边，两者接近说明模型跑对了。',
      'ruin-r-win': '达标概率：赚到目标就收手的模拟占比。它和破产率之和不一定等于 100%，因为还有超时。',
      'ruin-r-steps': '平均步数：一局平均要玩多少次才结束。步数越长，你的本金和心理越容易被消耗。',
      'ruin-r-theory': '理论破产率：用公式直接算出的精确值，用来校验模拟结果。',
      'sur-r-pn': 'n 次后生还率：0.9⁹ = 38.7%，不是 0.387%。这是直觉最容易算错的地方。',
      'sur-r-sim': '模拟实测：一万次实验里真正活下来的比例，用来验证公式。',
      'sur-r-cmp': '对比组：单次生还率更低时，衰减更快。拖滑块看两条曲线怎么分叉。',
      'sur-r-dead': '至少死一次：1 − pⁿ。重复次数越多，这个数越接近 100%。',
      'rou-r-pn': 'n 枪后生还率：每枪 (5/6)，连开六枪就是 (5/6)⁶ ≈ 33.5%。',
      'rou-r-one': '单发生还率：六膛一弹，每枪 5/6。看起来很高，重复就塌。',
      'rou-r-exp': '期望死亡枪数：几何分布给出的平均值 = 弹膛/子弹。',
      'rou-r-sim': '模拟实测：两万次实验里真正活下来的比例，用来验证公式。',
      'mon-r-stay': '坚持不换胜率：就是你第一次选中的概率 = 1/门数。',
      'mon-r-swap': '换门胜率：主持人开空门后，你选错的概率全转移到换门上。',
      'mon-r-tstay': '理论不换：1/门数，模拟值应该收敛到这里。',
      'mon-r-tswap': '理论换门：(D−1)/D ÷ (D−1−H)。门越多，换门越划算。',
      'ev-r-ev': '单局期望值：赢了拿 W、输了付 L，按概率加权平均。正值才值得长期玩。',
      'ev-r-total': '总期望：局数 × 单局 EV。但实际结果会围绕它大幅波动。',
      'ev-r-lose': '亏损玩家占比：即使 EV 为正，仍有人亏钱——这就是方差的力量。',
      'ev-r-sd': '结果标准差：波动的量尺。√N 增长得比 N 慢，所以样本越多越收敛。',
      'kel-r-f': '凯利最优比例：长期增长最快的上注比例。超过它，增长反而变慢。',
      'kel-r-full': '全凯利终值中位数：增长最快但波动也最大，别被单条路径吓到。',
      'kel-r-half': '半凯利终值中位数：牺牲一点增长换更稳的曲线，实盘更常用。',
      'kel-r-allin': '梭哈破产率：每次全押，只要输一次就归零。玩得越久，破产越接近 100%。'
    };
    Object.keys(MAP).forEach((id) => {
      const el = document.getElementById(id);
      if (!el || !el.closest('.result')) return;
      el.setAttribute('data-explain', MAP[id]);
      el.setAttribute('tabindex', '0');
      el.classList.add('has-tip');
    });
  }

  // 沙盘六个模拟器：在方法描述下插入一行会动的"方法演示"
  function initSandboxDemos() {
    const sims = ['ruin', 'survival', 'roulette', 'monty', 'ev', 'kelly'];
    const descs = $$('.sim-desc');
    if (descs.length < 6) return;
    descs.forEach((desc, i) => {
      const key = sims[i];
      const demo = DEMOS[key];
      if (!demo) return;
      const wrap = document.createElement('div');
      wrap.className = 'method-demo';
      wrap.innerHTML = '<div class="method-demo-head"><span class="mono-label">METHOD IN MOTION / 方法演示</span><span class="method-demo-title">' + demo.title + '</span></div><canvas class="method-canvas" width="520" height="150"></canvas>';
      desc.parentNode.insertBefore(wrap, desc.nextSibling);
      const canvas = $('.method-canvas', wrap);
      const c = canvas.getContext('2d');
      const t0 = performance.now() + i * 300;
      let tick = 0;
      function frame(now) {
        if (!document.hidden && tick++ % 2 === 0) {
          const t = Math.max(0, (now - t0) / 1000);
          c.clearRect(0, 0, canvas.width, canvas.height);
          demo.draw(c, canvas.width, canvas.height, REDUCED ? 2 : t);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  // 首页三张模块卡：各配一个对应主题的小动画
  function initHomeCards() {
    const cards = $$('.card.feature');
    if (cards.length < 3) return;
    const keys = ['ruin', 'survival', 'kelly'];
    cards.forEach((card, i) => {
      const demo = DEMOS[keys[i]];
      if (!demo) return;
      const cv = document.createElement('canvas');
      cv.className = 'card-demo-canvas';
      cv.width = 320; cv.height = 90;
      card.insertBefore(cv, card.querySelector('.card-bottom'));
      const c = cv.getContext('2d');
      const t0 = performance.now() + i * 400;
      function frame(now) {
        const t = Math.max(0, (now - t0) / 1000);
        c.clearRect(0, 0, cv.width, cv.height);
        demo.draw(c, cv.width, cv.height, REDUCED ? 2 : t);
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  // 实验页四张悖论卡：各配一个对应动画
  function initExperimentCards() {
    const cards = $$('.card:not(.feature)');
    if (cards.length < 4) return;
    const keys = ['monty', 'fallacy', 'ev', 'kelly'];
    cards.slice(0, 4).forEach((card, i) => {
      const demo = DEMOS[keys[i]];
      if (!demo) return;
      const cv = document.createElement('canvas');
      cv.className = 'card-demo-canvas'; cv.width = 320; cv.height = 90;
      card.insertBefore(cv, card.querySelector('.card-bottom'));
      const c = cv.getContext('2d');
      const t0 = performance.now() + i * 350;
      let tick = 0;
      function frame(now) {
        if (!document.hidden && tick++ % 2 === 0) {
          c.clearRect(0, 0, cv.width, cv.height);
          demo.draw(c, cv.width, cv.height, REDUCED ? 2 : (now - t0) / 1000);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  // 关于页四个使用步骤：各配一个对应动画
  function initAboutSteps() {
    const steps = $$('.exp');
    if (steps.length < 4) return;
    const keys = ['ev', 'ruin', 'kelly', 'tail'];
    steps.slice(0, 4).forEach((step, i) => {
      const demo = DEMOS[keys[i]];
      if (!demo) return;
      const cv = document.createElement('canvas');
      cv.className = 'card-demo-canvas'; cv.width = 320; cv.height = 84;
      step.appendChild(cv);
      const c = cv.getContext('2d');
      const t0 = performance.now() + i * 400;
      let tick = 0;
      function frame(now) {
        if (!document.hidden && tick++ % 2 === 0) {
          c.clearRect(0, 0, cv.width, cv.height);
          demo.draw(c, cv.width, cv.height, REDUCED ? 2 : (now - t0) / 1000);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  function boot() {
    initRules();
    initResults();
    initSandboxDemos();
    initHomeCards();
    initExperimentCards();
    initAboutSteps();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
