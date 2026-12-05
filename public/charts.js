/* AF Trading Journal — SVG charts (line/area, bars, horizontal bars, donut) with hover tooltips. No outside libraries. */
'use strict';
(function () {
  const reg = new Set();
  const NS = 'http://www.w3.org/2000/svg';
  const C = { grid: '#1E2740', axis: '#2A3450', purple: '#8B5CF6', violet: '#A855F7', green: '#16C784', red: '#F05252', gold: '#D6AE55', muted: '#64748B' };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function nice(min, max, count = 5, int = false) {
    if (min === max) { if (min === 0) max = 1; else { min -= Math.abs(min) * 0.1 || 1; max += Math.abs(max) * 0.1 || 1; } }
    const span = max - min;
    const raw = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    let step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count + 0.5) || mag * 10;
    if (int) step = Math.max(1, Math.round(step));
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const ticks = []; for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e8) / 1e8);
    return { lo, hi, ticks };
  }
  const shortNum = (v) => { const a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : a >= 1e4 ? (v / 1e3).toFixed(0) + 'k' : a >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : String(Math.round(v * 100) / 100); };
  function mount(el, spec, draw) {
    el.classList.add('chart');
    el._spec = spec; el._draw = draw;
    reg.add(el);
    draw(el, spec);
  }
  function none(el, h, text) { el.innerHTML = `<div class="none" style="height:${h}px">${esc(text || 'No data for this period yet.')}</div>`; }
  function tooltip(el) { let t = el.querySelector('.tt'); if (!t) { t = document.createElement('div'); t.className = 'tt'; t.hidden = true; el.appendChild(t); } return t; }

  /* ---------- line / area ---------- */
  function drawLine(el, s) {
    const H = s.height || 260;
    const pts = (s.series || []).flatMap((x) => x.points);
    if (!pts.length || (s.minPoints && pts.length < s.minPoints)) return none(el, H, s.empty);
    const W = Math.max(280, el.clientWidth || 600);
    const pad = { l: s.yWidth || 54, r: 14, t: 14, b: 28 };
    const ys = pts.map((p) => p.y);
    let min = Math.min(...ys), max = Math.max(...ys);
    if (s.zero) { min = Math.min(0, min); max = Math.max(0, max); }
    const yr = nice(min, max, H < 200 ? 3 : 5);
    const n = Math.max(...s.series.map((x) => x.points.length));
    const X = (i) => pad.l + (n <= 1 ? (W - pad.l - pad.r) / 2 : (i / (n - 1)) * (W - pad.l - pad.r));
    const Y = (v) => pad.t + (1 - (v - yr.lo) / (yr.hi - yr.lo)) * (H - pad.t - pad.b);
    const fmtY = s.yFmt || shortNum;
    let g = '';
    for (const v of yr.ticks) g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 0 && s.zero ? C.axis : C.grid}" stroke-width="1" ${v === 0 && s.zero ? '' : 'stroke-dasharray="2 4"'}/><text x="${pad.l - 8}" y="${Y(v) + 4}" text-anchor="end">${esc(fmtY(v, true))}</text>`;
    const labels = s.series[0].points;
    const every = Math.max(1, Math.ceil(labels.length / Math.max(2, Math.floor((W - pad.l) / 90))));
    labels.forEach((p, i) => { if (p.label && (i % every === 0 || i === labels.length - 1) && !(i === labels.length - 1 && i % every !== 0 && i % every < every / 2)) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}">${esc(p.label)}</text>`; });
    let paths = '';
    s.series.forEach((sr, k) => {
      const col = sr.color || C.purple;
      if (!sr.points.length) return;
      const d = sr.points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
      if (sr.area) {
        const base = Y(s.zero ? 0 : yr.lo);
        paths += `<defs><linearGradient id="ga${k}${el._id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".32"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>`;
        paths += `<path d="${d} L${X(sr.points.length - 1)},${base} L${X(0)},${base} Z" fill="url(#ga${k}${el._id})"/>`;
      }
      paths += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sr.width || 2.2}" stroke-linejoin="round" stroke-linecap="round" ${sr.dash ? 'stroke-dasharray="5 5"' : ''}/>`;
      if (sr.points.length < 40 && sr.dots !== false) sr.points.forEach((p, i) => { paths += `<circle cx="${X(i)}" cy="${Y(p.y)}" r="2.6" fill="${p.color || col}"/>`; });
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(s.label || 'Chart')}">${g}${paths}<line class="hx" y1="${pad.t}" y2="${H - pad.b}" stroke="#94A3B8" stroke-opacity=".35" stroke-dasharray="3 3" visibility="hidden"/><circle class="hd" r="5" fill="${s.series[0].color || C.purple}" stroke="#0B1020" stroke-width="2" visibility="hidden"/><rect class="hit" x="${pad.l}" y="0" width="${W - pad.l - pad.r}" height="${H}" fill="transparent"/></svg>`;
    const svg = el.querySelector('svg'), tt = tooltip(el), hx = svg.querySelector('.hx'), hd = svg.querySelector('.hd');
    if (s.lastPill) {
      const lp = s.series[0].points[s.series[0].points.length - 1];
      const pill = document.createElement('div'); pill.className = 'vpill'; pill.textContent = s.lastPill(lp.y);
      const r0 = el.clientWidth / W;
      pill.style.left = Math.max(90, X(s.series[0].points.length - 1) * r0 - 6) + 'px'; pill.style.top = (Y(lp.y) * (H ? 1 : 1)) + 'px';
      el.appendChild(pill);
      svg.insertAdjacentHTML('beforeend', `<circle cx="${X(s.series[0].points.length - 1)}" cy="${Y(lp.y)}" r="5" fill="#fff" stroke="${s.series[0].color || C.purple}" stroke-width="3"/>`);
    }
    const move = (ev) => {
      const r = svg.getBoundingClientRect();
      const x = (ev.clientX - r.left) * (W / r.width);
      const i = Math.max(0, Math.min(n - 1, Math.round(((x - pad.l) / (W - pad.l - pad.r)) * (n - 1))));
      const p = s.series[0].points[i]; if (!p) return;
      hx.setAttribute('x1', X(i)); hx.setAttribute('x2', X(i)); hx.setAttribute('visibility', 'visible');
      hd.setAttribute('cx', X(i)); hd.setAttribute('cy', Y(p.y)); hd.setAttribute('visibility', 'visible');
      tt.innerHTML = p.tip || `<b>${esc(fmtY(p.y))}</b>${esc(p.label || '')}`; tt.hidden = false;
      tt.style.left = Math.max(70, Math.min(r.width - 70, X(i) * (r.width / W))) + 'px'; tt.style.top = Y(p.y) * (r.height / H) + 'px';
    };
    const leave = () => { tt.hidden = true; hx.setAttribute('visibility', 'hidden'); hd.setAttribute('visibility', 'hidden'); };
    const hit = svg.querySelector('.hit');
    hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move); hit.addEventListener('pointerleave', leave);
  }

  /* ---------- vertical bars (positive/negative) ---------- */
  function drawBars(el, s) {
    const H = s.height || 240;
    const items = s.items || [];
    if (!items.length) return none(el, H, s.empty);
    const W = Math.max(280, el.clientWidth || 600);
    const pad = { l: s.yWidth || 54, r: 10, t: 12, b: 30 };
    const vals = items.map((x) => x.value);
    const yr = nice(Math.min(0, ...vals), Math.max(0, ...vals), H < 200 ? 3 : 5, s.int);
    const Y = (v) => pad.t + (1 - (v - yr.lo) / (yr.hi - yr.lo)) * (H - pad.t - pad.b);
    const bw = (W - pad.l - pad.r) / items.length;
    const fmtY = s.yFmt || shortNum;
    let g = '';
    for (const v of yr.ticks) g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 0 ? C.axis : C.grid}" ${v === 0 ? '' : 'stroke-dasharray="2 4"'}/><text x="${pad.l - 8}" y="${Y(v) + 4}" text-anchor="end">${esc(fmtY(v, true))}</text>`;
    const every = Math.max(1, Math.ceil(items.length / Math.max(2, Math.floor((W - pad.l) / 56))));
    items.forEach((it, i) => {
      const x = pad.l + i * bw, w = Math.max(2, Math.min(46, bw * 0.68)), cx = x + bw / 2;
      const y0 = Y(0), y1 = Y(it.value);
      const col = it.color || (s.mono ? C.purple : it.value >= 0 ? C.green : C.red);
      g += `<rect x="${cx - w / 2}" y="${Math.min(y0, y1)}" width="${w}" height="${Math.max(1, Math.abs(y1 - y0))}" rx="${Math.min(4, w / 3)}" fill="${col}" fill-opacity=".88" data-i="${i}"/>`;
      if (i % every === 0) g += `<text x="${cx}" y="${H - 10}" text-anchor="middle">${esc(it.label)}</text>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(s.label || 'Bar chart')}">${g}<rect class="hit" x="${pad.l}" y="0" width="${W - pad.l - pad.r}" height="${H}" fill="transparent"/></svg>`;
    const svg = el.querySelector('svg'), tt = tooltip(el);
    const move = (ev) => {
      const r = svg.getBoundingClientRect();
      const i = Math.max(0, Math.min(items.length - 1, Math.floor(((ev.clientX - r.left) * (W / r.width) - pad.l) / bw)));
      const it = items[i];
      svg.querySelectorAll('rect[data-i]').forEach((b) => b.setAttribute('fill-opacity', +b.dataset.i === i ? '1' : '.55'));
      tt.innerHTML = it.tip || `<b>${esc(fmtY(it.value))}</b>${esc(it.label)}`; tt.hidden = false;
      tt.style.left = Math.max(70, Math.min(r.width - 70, (pad.l + (i + 0.5) * bw) * (r.width / W))) + 'px'; tt.style.top = Math.min(Y(it.value), Y(0)) * (r.height / H) + 'px';
    };
    const hit = svg.querySelector('.hit');
    hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', () => { tt.hidden = true; svg.querySelectorAll('rect[data-i]').forEach((b) => b.setAttribute('fill-opacity', '.88')); });
  }

  /* ---------- horizontal bars (rankings / breakdowns) ---------- */
  function drawHBars(el, s) {
    const items = s.items || [];
    if (!items.length) return none(el, 120, s.empty);
    const max = Math.max(...items.map((x) => Math.abs(x.value))) || 1;
    const fmt = s.fmt || shortNum;
    el.innerHTML = `<div style="display:grid;gap:10px">${items.map((it) => {
      const w = Math.abs(it.value) / max * 100;
      const col = it.color || (s.mono ? C.purple : it.value >= 0 ? C.green : C.red);
      return `<div><div class="row between" style="font-size:12.5px;margin-bottom:5px"><span style="color:#CBD5E1;font-weight:600">${esc(it.label)}${it.sub ? ` <span style="color:#64748B;font-weight:400">${esc(it.sub)}</span>` : ''}</span><b style="font-variant-numeric:tabular-nums;color:${s.mono ? '#E2E8F0' : col}">${esc(fmt(it.value))}</b></div>
        <div style="height:8px;background:#101526;border-radius:99px;overflow:hidden"><i style="display:block;height:100%;width:${w}%;background:${col};border-radius:99px;opacity:.9"></i></div></div>`;
    }).join('')}</div>`;
  }

  /* ---------- donut ---------- */
  function drawDonut(el, s) {
    const items = (s.items || []).filter((x) => x.value > 0);
    const size = s.size || 168;
    const total = items.reduce((a, b) => a + b.value, 0);
    if (!total) return none(el, size, s.empty);
    const sw = s.stroke || 16;
    const r = size / 2 - sw / 2 - 2, c = 2 * Math.PI * r;
    let off = 0, arcs = '';
    for (const it of items) {
      const len = it.value / total * c;
      arcs += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${it.color}" stroke-width="${sw}" stroke-dasharray="${Math.max(0, len - (items.length > 1 ? 3 : 0))} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 ${size / 2} ${size / 2})"><title>${esc(it.label)}: ${it.value}</title></circle>`;
      off += len;
    }
    el.innerHTML = `<div class="row nowrap" style="gap:18px;align-items:center"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="flex:none;width:${size}px">${`<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#101526" stroke-width="${sw}"/>`}${arcs}
      ${s.center ? `<text x="50%" y="48%" text-anchor="middle" style="font-size:${s.centerSize || 22}px;font-weight:700;fill:#F8FAFC">${esc(s.center.value)}</text><text x="50%" y="62%" text-anchor="middle" style="font-size:11px;fill:#94A3B8">${esc(s.center.label)}</text>` : ''}</svg>
      ${s.ringOnly ? '' : `<div style="display:grid;gap:8px;font-size:12.5px;min-width:0">${items.map((it) => `<div class="row nowrap" style="gap:8px"><i style="width:10px;height:10px;border-radius:3px;background:${it.color};flex:none"></i><span style="color:#CBD5E1">${esc(it.label)}</span><b style="margin-left:auto;padding-left:10px">${it.value}</b><span style="color:#64748B">${Math.round(it.value / total * 100)}%</span></div>`).join('')}</div>`}</div>`;
  }

  let ids = 0;
  const api = (draw) => (el, spec) => { if (!el) return; el._id = el._id || ++ids; mount(el, spec, draw); };
  window.AFCharts = {
    C, line: api(drawLine), bars: api(drawBars), hbars: api(drawHBars), donut: api(drawDonut),
    redraw() { for (const el of reg) { if (!el.isConnected) { reg.delete(el); continue; } el._draw(el, el._spec); } },
  };
})();
