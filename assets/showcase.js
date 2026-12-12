// PaulyFx indicator showcase: animated, ILLUSTRATIVE chart previews drawn on <canvas>.
// Usage: <canvas data-showcase="pro"></canvas> or <canvas data-showcase="imd"></canvas>
// These are generated demo charts, not real market data or trading results.
(function () {
  var C = {
    bg: '#0a1120', grid: 'rgba(149,163,187,0.07)', text: '#95a3bb',
    up: '#22c55e', down: '#f05252', primary: '#2be4c1', blue: '#3a9bff', gold: '#f5b83d'
  };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  // Build a candle series from a list of [bars, drift, noise] legs
  function series(seed, legs, start) {
    var r = rng(seed), out = [], p = start;
    legs.forEach(function (leg) {
      for (var i = 0; i < leg[0]; i++) {
        var o = p, c = o + leg[1] + (r() - 0.5) * leg[2];
        var h = Math.max(o, c) + r() * leg[2] * 0.6, l = Math.min(o, c) - r() * leg[2] * 0.6;
        out.push({ o: o, h: h, l: l, c: c }); p = c;
      }
    });
    return out;
  }

  // ---- Scenarios ----
  var PRO = (function () {
    var s = series(7, [[14, -0.35, 2.2], [6, 0.05, 1.4], [8, -0.55, 2], [6, 0.1, 1.2], [24, 0.85, 1.9]], 100);
    return {
      candles: s,
      // buy at the end of the pullback
      cancelled: { i: 19, dir: 1 },          // earlier signal that the AI filter cancelled
      signal: { i: 34, dir: 1 },
      atr: 2.2
    };
  })();

  var IMD = (function () {
    var s = series(21, [[22, 0, 1.5], [3, 1.9, 1.6], [8, 0.35, 1.4], [5, -0.25, 1.2], [14, 0.95, 1.8]], 100);
    return { candles: s, range: [0, 21], breakout: 23, cont: 39 };
  })();

  function setup(cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function frame(g, candles, upto, padR, priceArea) {
    var ctx = g.ctx, w = g.w, h = g.h;
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (var y = 0; y < h; y += h / 6) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke(); }
    for (var x = 0; x < w; x += w / 8) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke(); }

    var lo = Infinity, hi = -Infinity;
    candles.forEach(function (k) { lo = Math.min(lo, k.l); hi = Math.max(hi, k.h); });
    var pad = (hi - lo) * 0.18; lo -= pad; hi += pad * 1.6;
    var top = priceArea[0], bot = priceArea[1];
    var n = candles.length, cw = (w - padR) / n;
    var X = function (i) { return i * cw + cw / 2; };
    var Y = function (p) { return top + (hi - p) / (hi - lo) * (bot - top); };

    for (var i = 0; i < Math.min(upto, n); i++) {
      var k = candles[i], up = k.c >= k.o, col = up ? C.up : C.down;
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(i), Y(k.h)); ctx.lineTo(X(i), Y(k.l)); ctx.stroke();
      var bt = Y(Math.max(k.o, k.c)), bb = Y(Math.min(k.o, k.c));
      ctx.fillRect(X(i) - cw * 0.32, bt, cw * 0.64, Math.max(1, bb - bt));
    }
    return { X: X, Y: Y, cw: cw };
  }

  function glowText(ctx, txt, x, y, col, size, align) {
    ctx.font = '700 ' + size + 'px Inter, system-ui, sans-serif';
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.shadowBlur = 0;
  }

  function pill(ctx, txt, x, y, col, size) {
    ctx.font = '700 ' + size + 'px Inter, system-ui, sans-serif';
    var tw = ctx.measureText(txt).width, ph = size + 8, pw = tw + 14;
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16;
    roundRect(ctx, x - pw / 2, y - ph / 2, pw, ph, ph / 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#04131a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 0.5);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function hline(ctx, x1, x2, y, col, dash, label, fs) {
    ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.setLineDash(dash ? [5, 4] : []);
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.setLineDash([]);
    if (label) {
      ctx.font = '700 ' + fs + 'px Inter, system-ui, sans-serif';
      var tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = col; roundRect(ctx, x2 + 4, y - fs * 0.75, tw, fs * 1.5, 4); ctx.fill();
      ctx.fillStyle = '#04131a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, x2 + 9, y + 0.5);
    }
  }

  function watermark(g) {
    var ctx = g.ctx; ctx.font = '600 10px Inter, system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(149,163,187,0.55)'; ctx.fillText('Illustrative preview', g.w - 8, g.h - 6);
  }

  function drawPro(g, t) {
    var d = PRO, n = d.candles.length, small = g.w < 420, fs = small ? 9 : 11;
    var upto = Math.floor(t * n) + 1;
    var m = frame(g, d.candles, upto, small ? 58 : 74, [26, g.h - 18]);
    var ctx = g.ctx;

    if (upto > d.cancelled.i) {
      var kc = d.candles[d.cancelled.i], cx = m.X(d.cancelled.i), cy = m.Y(kc.l) + 18;
      ctx.globalAlpha = 0.85; glowText(ctx, '▲', cx, cy, '#6b7a93', 14, 'center');
      ctx.strokeStyle = C.down; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy + 6); ctx.moveTo(cx + 6, cy - 6); ctx.lineTo(cx - 6, cy + 6); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.font = '600 ' + (fs - 1) + 'px Inter, sans-serif'; ctx.fillStyle = '#8391a9'; ctx.textAlign = 'center';
      ctx.fillText('Cancelled by AI filter', cx, cy + 16);
    }
    if (upto > d.signal.i) {
      var k = d.candles[d.signal.i], x = m.X(d.signal.i), entry = k.c, atr = d.atr;
      var xr = g.w - (small ? 58 : 74);
      hline(ctx, x, xr, m.Y(entry + atr * 4.5), C.primary, true, 'TP3', fs);
      hline(ctx, x, xr, m.Y(entry + atr * 3), C.primary, true, 'TP2', fs);
      hline(ctx, x, xr, m.Y(entry + atr * 1.5), C.primary, true, 'TP1', fs);
      hline(ctx, x, xr, m.Y(entry), C.blue, false, 'ENTRY', fs);
      hline(ctx, x, xr, m.Y(entry - atr * 1.6), C.down, true, 'SL', fs);
      glowText(ctx, '▲', x, m.Y(k.l) + 14, C.up, 16, 'center');
      pill(ctx, 'BUY', x, m.Y(k.l) + 34, C.up, fs + 1);
    }
    // header strip
    ctx.fillStyle = 'rgba(14,22,38,0.9)'; ctx.fillRect(0, 0, g.w, 22);
    ctx.font = '700 ' + fs + 'px Inter, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = C.primary; ctx.fillText('PaulyFx Pro v7', 10, 11);
    ctx.fillStyle = C.text; ctx.fillText('  •  NAS100 • 1m', 10 + ctx.measureText('PaulyFx Pro v7').width, 11);
    ctx.textAlign = 'right'; ctx.fillStyle = upto > d.signal.i ? C.up : C.text;
    ctx.fillText(upto > d.signal.i ? 'AI FILTER ✓ PASSED' : 'Scanning…', g.w - 10, 11);
    watermark(g);
  }

  function drawIMD(g, t) {
    var d = IMD, n = d.candles.length, small = g.w < 420, fs = small ? 9 : 11;
    var upto = Math.floor(t * n) + 1, histH = Math.round(g.h * 0.2);
    var m = frame(g, d.candles, upto, 16, [26, g.h - histH - 14]);
    var ctx = g.ctx;

    // consolidation range box
    var rs = d.candles.slice(d.range[0], d.range[1] + 1), rhi = -Infinity, rlo = Infinity;
    rs.forEach(function (k) { rhi = Math.max(rhi, k.h); rlo = Math.min(rlo, k.l); });
    var bx1 = m.X(d.range[0]) - m.cw / 2, bx2 = m.X(Math.min(d.range[1], upto - 1)) + m.cw / 2;
    ctx.fillStyle = 'rgba(58,155,255,0.08)'; ctx.strokeStyle = 'rgba(58,155,255,0.45)'; ctx.setLineDash([4, 4]);
    ctx.fillRect(bx1, m.Y(rhi), bx2 - bx1, m.Y(rlo) - m.Y(rhi)); ctx.strokeRect(bx1, m.Y(rhi), bx2 - bx1, m.Y(rlo) - m.Y(rhi)); ctx.setLineDash([]);
    ctx.font = '600 ' + (fs - 1) + 'px Inter, sans-serif'; ctx.fillStyle = C.blue; ctx.textAlign = 'left';
    ctx.fillText('Accumulation range', bx1 + 6, m.Y(rlo) - 8);

    if (upto > d.breakout) {
      var kb = d.candles[d.breakout];
      glowText(ctx, '▲', m.X(d.breakout), m.Y(kb.l) + 14, C.gold, 15, 'center');
      pill(ctx, 'BREAKOUT', m.X(d.breakout), m.Y(kb.l) + 33, C.gold, fs);
    }
    if (upto > d.cont) {
      var kc = d.candles[d.cont];
      glowText(ctx, '▲', m.X(d.cont), m.Y(kc.l) + 14, C.primary, 15, 'center');
      pill(ctx, 'CONTINUATION', m.X(d.cont), m.Y(kc.l) + 33, C.primary, fs);
    }

    // momentum histogram
    var base = g.h - 10, top = g.h - histH;
    ctx.strokeStyle = C.grid; ctx.beginPath(); ctx.moveTo(0, top - 4); ctx.lineTo(g.w, top - 4); ctx.stroke();
    for (var i = 1; i < Math.min(upto, n); i++) {
      var mom = d.candles[i].c - d.candles[Math.max(0, i - 4)].c, v = Math.max(-1, Math.min(1, mom / 6));
      var bh = Math.abs(v) * (histH - 12), mid = (base + top) / 2;
      var strong = Math.abs(v) > 0.55;
      ctx.fillStyle = v >= 0 ? (strong ? C.primary : 'rgba(43,228,193,0.4)') : (strong ? C.down : 'rgba(240,82,82,0.4)');
      if (strong) { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8; }
      ctx.fillRect(m.X(i) - m.cw * 0.3, v >= 0 ? mid - bh / 2 : mid, m.cw * 0.6, bh / 2 + 1);
      ctx.shadowBlur = 0;
    }

    // dashboard panel
    var state = upto > d.cont ? ['STRONG ▲', C.primary, 'Bullish', 'Continuation'] : upto > d.breakout ? ['RISING ▲', C.gold, 'Bullish', 'Breakout'] : ['NEUTRAL', C.text, 'Range', 'Waiting'];
    var pw = small ? 128 : 160, ph = small ? 62 : 74, px = g.w - pw - 12, py = 32, lh = small ? 14 : 17;
    ctx.fillStyle = 'rgba(14,22,38,0.92)'; ctx.strokeStyle = 'rgba(43,228,193,0.35)'; roundRect(ctx, px, py, pw, ph, 8); ctx.fill(); ctx.stroke();
    ctx.font = '600 ' + fs + 'px Inter, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var rows = [['Momentum', state[0], state[1]], ['Bias', state[2], state[2] === 'Bullish' ? C.up : C.text], ['Signal', state[3], C.text]];
    rows.forEach(function (r, j) {
      ctx.fillStyle = C.text; ctx.fillText(r[0], px + 10, py + 14 + j * lh);
      ctx.fillStyle = r[2]; ctx.textAlign = 'right'; ctx.fillText(r[1], px + pw - 10, py + 14 + j * lh); ctx.textAlign = 'left';
    });

    ctx.fillStyle = 'rgba(14,22,38,0.9)'; ctx.fillRect(0, 0, g.w, 22);
    ctx.font = '700 ' + fs + 'px Inter, sans-serif'; ctx.fillStyle = C.gold; ctx.fillText('PaulyFx IMD v1.1', 10, 11);
    ctx.fillStyle = C.text; ctx.fillText('  •  XAUUSD • NY Open', 10 + ctx.measureText('PaulyFx IMD v1.1').width, 11);
    watermark(g);
  }

  var LOOP = 9000; // ms: build-up, then hold, then restart
  function run(cv) {
    var draw = cv.getAttribute('data-showcase') === 'imd' ? drawIMD : drawPro;
    var g = setup(cv), t0 = performance.now(), visible = true;
    var last = 1;
    window.addEventListener('resize', function () { g = setup(cv); draw(g, last); });
    draw(g, 1); // full frame right away, so the chart is never blank
    if (reduce) return;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
      var now = e[0].isIntersecting; if (now && !visible) t0 = performance.now(); visible = now; // replay when scrolled into view
    }).observe(cv);
    (function tick(now) {
      if (visible) { var p = ((now - t0) % LOOP) / LOOP; last = Math.min(1, p / 0.7); draw(g, last); }
      requestAnimationFrame(tick);
    })(t0);
  }

  function init() { document.querySelectorAll('canvas[data-showcase]').forEach(run); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
