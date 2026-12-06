/* AF Trading Journal — app core: API, state, formatting, shell, navigation, dialogs, sign-in. */
'use strict';
(function () {
  const AF = (window.AF = { pages: {}, acts: {}, state: { user: null, data: null, filters: null }, cleanup: [] });

  /* ---------- icons (original line icons, 24×24) ---------- */
  const P = {
    dashboard: '<rect x="3" y="3" width="7.5" height="9" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="1.6"/><rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.6"/><rect x="3" y="15" width="7.5" height="6" rx="1.6"/>',
    journal: '<path d="M5 3.5h11.5A2.5 2.5 0 0 1 19 6v14.5H7.5A2.5 2.5 0 0 1 5 18z"/><path d="M5 18a2.5 2.5 0 0 1 2.5-2.5H19"/><path d="M9 7.5h6M9 11h4"/>',
    analytics: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    performance: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    analysis: '<circle cx="11" cy="11" r="7"/><path d="M11 7v4l2.5 2.5M20.5 20.5 16 16"/>',
    academy: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v5c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-5"/><path d="M21.5 9v5"/>',
    risk: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6z"/><path d="M12 8v4.5M12 16h.01"/>',
    plan: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M8.5 11l2 2 4-4M8.5 17h7"/>',
    psychology: '<path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10-7.5 10z"/><path d="M8 12h2l1.3-2.3 1.9 4.3 1.2-2H16"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.2h.01M12 17.2h.01"/>',
    reports: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    resources: '<path d="M4 19.5V5a1.5 1.5 0 0 1 1.5-1.5H9V19.5"/><path d="M9 3.5h4v16H9M13 6.2l3.6-.9 3.4 13.6-3.6.9z"/><path d="M3 20.5h18"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', filter: '<path d="M3 5h18l-7 8.5V20l-4-2v-4.5z"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>', upload: '<path d="M12 20V9M7 13.5l5-5 5 5M4 4h16"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>', edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    right: '<path d="m9 5 7 7-7 7"/>', left: '<path d="m15 5-7 7 7 7"/>', down: '<path d="m5 9 7 7 7-7"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>', alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>', logout: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 16.5 14.5 12 10 7.5M14.5 12H4"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>', bookmark: '<path d="M6.5 3.5h11V21L12 17l-5.5 4z"/>',
    note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5M8.5 8.5h7M8.5 12h4"/>', image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-5-5-8.5 8.5"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15v2.5M8.5 18h3.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', dn: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    refresh: '<path d="M20 12a8 8 0 0 1-14.3 4.9M4 12A8 8 0 0 1 18.3 7.1"/><path d="M18.5 3v4.3h-4.3M5.5 21v-4.3h4.3"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    award: '<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>', play: '<path d="M7 4.5v15l12-7.5z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/>',
    tools: '<path d="M14.5 6.5a4 4 0 0 0 4.9 5.3l-7.6 7.6a2.1 2.1 0 0 1-3-3l7.6-7.6a4 4 0 0 1-1.9-2.3z"/><path d="M4 4l4 4M3 7l4-4"/>', chevdown: '<path d="m7 10 5 5 5-5"/>',
    coins: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 10v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-4M5 14v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-4"/>',
    flame: '<path d="M12 21c-3.9 0-6.5-2.7-6.5-6.3 0-3.2 2.2-5.3 3.5-7.4.4 1.8 1.4 3 2.6 3.6C11.5 7.6 13 4.8 15.3 3c-.2 3 1.2 4.6 2.4 6.4A7.4 7.4 0 0 1 18.5 15c0 3.5-2.6 6-6.5 6z"/><path d="M12 21c-1.8 0-3-1.2-3-2.9 0-1.6 1.2-2.6 2-3.7.8 1.4 1.8 1.7 2.4 1.4.5.8.6 1.5.6 2.3 0 1.7-1.2 2.9-2 2.9z"/>',
    barsup: '<path d="M5 20v-5M10 20V11M15 20V8M20 20V4"/>', brain: '<path d="M9.5 4.5A3 3 0 0 0 4.7 7a3.2 3.2 0 0 0-1.2 5.2A3.3 3.3 0 0 0 6 18a3 3 0 0 0 3.5 2V4.5zM14.5 4.5A3 3 0 0 1 19.3 7a3.2 3.2 0 0 1 1.2 5.2A3.3 3.3 0 0 1 18 18a3 3 0 0 1-3.5 2V4.5z"/>',
    candles: '<path d="M6 3v3M6 17v4M18 3v5M18 16v5M12 6v2M12 15v3"/><rect x="4" y="6" width="4" height="11" rx="1"/><rect x="16" y="8" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="7" rx="1"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.4-3.5-8.5s1.1-5.9 3.5-8.5z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>', install: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7.5v7M9 12l3 3 3-3M10.5 18.5h3"/>',
  };
  AF.icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || P.info}</svg>`;
  let uid = 0;
  AF.logo = (size = 38, id = 'afg' + (++uid)) => `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 56 48" aria-label="AF"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A6"/><stop offset=".45" stop-color="#E0B857"/><stop offset="1" stop-color="#A9781F"/></linearGradient></defs><g transform="translate(9.5 0) skewX(-12)" fill="url(#${id})"><path fill-rule="evenodd" d="M2 41 L13 7 H21 L32 41 H24.5 L22.4 34 H11.6 L9.5 41 Z M13.6 28 H20.4 L17 17.5 Z"/><path d="M30 7 H47 V12.6 H37 V19.4 H45 V25 H37 V41 H32.6 L30 33 Z"/></g></svg>`;
  AF.verified = () => `<svg class="verified" viewBox="0 0 24 24" aria-label="Verified"><path d="M12 1.8l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3-3.2-.1L12 22.2l-2.6-1.9-3.2.1-1-3-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3 3.2.1z" fill="#8B5CF6"/><path d="m8 12.2 2.7 2.7L16.2 9.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // Instrument marks (drawn here, no outside images): EU flag, gold bars, Bitcoin, generic.
  AF.symIcon = (sym) => {
    const s = String(sym || '').toUpperCase();
    if (s.startsWith('EUR')) { const st = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(12 + 5.2 * Math.cos(a)).toFixed(2)}" cy="${(12 + 5.2 * Math.sin(a)).toFixed(2)}" r=".95" fill="#FFCC00"/>`; }).join(''); return `<svg class="sym-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="3" fill="#1D3F9E"/>${st}</svg>`; }
    if (s.startsWith('XAU') || s.includes('GOLD')) { const id = 'gb' + (++uid); return `<svg class="sym-ic" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCE38A"/><stop offset="1" stop-color="#C8922E"/></linearGradient></defs><path d="M2.5 20 4.6 14h6.3l2.1 6z" fill="url(#${id})"/><path d="M11 20l2.1-6h6.3l2.1 6z" fill="url(#${id})"/><path d="M6.8 13.2 8.9 7.2h6.3l2.1 6z" fill="url(#${id})"/><path d="M5.2 15.2h4.9M13.7 15.2h4.9M9.5 8.4h4.9" stroke="#FFF6D2" stroke-width=".8" stroke-linecap="round"/></svg>`; }
    if (s.startsWith('BTC')) return `<svg class="sym-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#F7931A"/><path d="M9.2 6.4v11.2M9.2 6.9h4.1c1.6 0 2.7.9 2.7 2.3s-1.1 2.3-2.7 2.3H9.2m0 0h4.6c1.7 0 2.9 1 2.9 2.5s-1.2 2.5-2.9 2.5H9.2M10.8 5v2M13.2 5v2M10.8 17v2M13.2 17v2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    return `<svg class="sym-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2A2350" stroke="#8B5CF6"/><text x="12" y="15.5" text-anchor="middle" font-size="9" font-weight="700" fill="#DDD6FE" font-family="Poppins,sans-serif">${AF.esc(s.slice(0, 2))}</text></svg>`;
  };
  AF.symCell = (sym) => `<span class="sym-cell">${AF.symIcon(sym)}${AF.esc(sym)}</span>`;

  /* ---------- text & numbers ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  AF.esc = (s) => (s === null || s === undefined ? '' : String(s).replace(/[&<>"']/g, (c) => ESC[c]));
  AF.md = (s) => AF.esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const SYM = { USD: '$', EUR: '€', GBP: '£', GHS: 'GH₵', NGN: '₦', JPY: '¥', ZAR: 'R', KES: 'KSh ' };
  AF.ccy = () => AF.state.ccy || 'USD';
  AF.money = (v, ccy = AF.ccy(), { sign = false, dp = 2 } = {}) => {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
    const pre = v < 0 ? '−' : sign && v > 0 ? '+' : '';
    return `${pre}${SYM[ccy] || ccy + ' '}${s}`;
  };
  AF.pct = (v, dp = 1, sign = false) => (v === null || v === undefined || !isFinite(v) ? '—' : `${v < 0 ? '−' : sign && v > 0 ? '+' : ''}${Math.abs(v * 100).toFixed(dp)}%`);
  AF.n = (v, dp = 2) => (v === null || v === undefined || (typeof v === 'number' && isNaN(v)) ? '—' : v === Infinity ? '∞' : Number(v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }));
  AF.price = (v, digits) => (v === null || v === undefined ? '—' : Number(v).toFixed(digits ?? 5).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1'));
  AF.tone = (v) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
  AF.tz = () => (AF.state.user && AF.state.user.timezone) || 'Africa/Accra';
  const dtf = (opts) => new Intl.DateTimeFormat('en-GB', { timeZone: AF.tz(), ...opts });
  AF.date = (d) => (d ? dtf({ day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)) : '—');
  AF.dateShort = (d) => (d ? dtf({ day: 'numeric', month: 'short' }).format(new Date(d)) : '—');
  AF.dt = (d) => (d ? dtf({ day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d)) : '—');
  AF.time = (d) => (d ? dtf({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d)) : '—');
  AF.ymd = (d = new Date()) => AFStats.dayKey(d, AF.tz());
  AF.plainDate = (s) => (s ? new Date(String(s).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
  // Local date + time (in the trader's time zone) -> ISO instant.
  AF.toInstant = (ymd, hm) => {
    if (!ymd) return null;
    const [y, m, d] = ymd.split('-').map(Number);
    const [h, mi] = (hm || '00:00').split(':').map(Number);
    const start = AFStats.startOfLocalDay(y, m, d, AF.tz());
    return new Date(start.getTime() + (h * 60 + mi) * 60000).toISOString();
  };
  AF.localParts = (iso) => { const p = AFStats.parts(new Date(iso), AF.tz()); const z = (n) => String(n).padStart(2, '0'); return { date: `${p.y}-${z(p.m)}-${z(p.d)}`, time: `${z(p.h)}:${z(p.mi)}` }; };
  AF.cap = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1).replace(/_/g, ' ') : '');
  AF.outcomeChip = (t) => (t.status === 'open' ? '<span class="chip open">Open</span>' : `<span class="chip ${t.outcome === 'win' ? 'win' : t.outcome === 'loss' ? 'loss' : 'be'}">${t.outcome === 'breakeven' ? 'Breakeven' : AF.cap(t.outcome)}</span>`);
  AF.initials = (name) => String(name || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  AF.avatar = (u, cls = '') => `<span class="avatar ${cls}">${u && u.photo ? `<img src="${AF.esc(u.photo)}" alt="">` : AF.esc(AF.initials(u && u.name))}</span>`;

  /* ---------- API ---------- */
  AF.api = async (method, path, body) => {
    const res = await fetch(path, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (res.status === 401 && !path.startsWith('/api/auth/')) { AF.state.user = null; AF.showAuth(); throw new Error('Please sign in.'); }
    if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status}).`);
    return data;
  };
  AF.get = (p) => AF.api('GET', p);
  AF.post = (p, b = {}) => AF.api('POST', p, b);
  AF.put = (p, b = {}) => AF.api('PUT', p, b);
  AF.del = (p) => AF.api('DELETE', p);

  /* ---------- feedback ---------- */
  let toastT;
  AF.toast = (msg, kind = '') => {
    const t = document.getElementById('toast');
    t.textContent = msg; t.className = 'show ' + kind;
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, kind === 'bad' ? 5200 : 3000);
  };
  AF.busy = async (btn, fn) => {
    if (btn && btn.disabled) return;
    const html = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; }
    try { return await fn(); } catch (e) { AF.toast(e.message || 'Something went wrong.', 'bad'); return undefined; } finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
  };
  AF.sheet = (html, { wide = false, onClose } = {}) => {
    const veil = document.getElementById('veil'), sh = document.getElementById('sheet');
    sh.className = 'sheet' + (wide ? ' wide' : '');
    sh.innerHTML = html; veil.classList.add('show'); document.body.style.overflow = 'hidden';
    AF._onSheetClose = onClose;
    const first = sh.querySelector('input:not([type=hidden]),select,textarea');
    if (first && window.innerWidth > 760) setTimeout(() => first.focus(), 40);
    return sh;
  };
  AF.closeSheet = () => {
    document.getElementById('veil').classList.remove('show'); document.body.style.overflow = '';
    const f = AF._onSheetClose; AF._onSheetClose = null; if (f) f();
  };
  AF.confirm = (title, text, { ok = 'Confirm', danger = false } = {}) => new Promise((resolve) => {
    let done = false;
    const sh = AF.sheet(`<header><div><h2>${AF.esc(title)}</h2></div></header><p class="muted">${AF.esc(text)}</p>
      <div class="actions"><button class="btn" data-x="no">Cancel</button><button class="btn ${danger ? 'danger' : 'pri'}" data-x="yes">${AF.esc(ok)}</button></div>`, { onClose: () => { if (!done) resolve(false); } });
    sh.querySelector('[data-x=no]').onclick = () => { done = true; AF.closeSheet(); resolve(false); };
    sh.querySelector('[data-x=yes]').onclick = () => { done = true; AF.closeSheet(); resolve(true); };
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.getElementById('veil').classList.contains('show')) AF.closeSheet(); });
  document.addEventListener('click', (e) => {
    if (e.target.id === 'veil') return AF.closeSheet();
    const c = e.target.closest('[data-close]'); if (c) return AF.closeSheet();
    const a = e.target.closest('[data-act]');
    if (a && AF.acts[a.dataset.act]) { e.preventDefault(); AF.acts[a.dataset.act](a, e); }
  });

  // Reads a form into an object. data-type="number|bool|list|int" controls conversion.
  AF.formValues = (form) => {
    const out = {};
    for (const el of form.elements) {
      if (!el.name || el.disabled) continue;
      const type = el.dataset.type;
      if (el.type === 'checkbox' && type === 'list') { if (!out[el.name]) out[el.name] = []; if (el.checked) out[el.name].push(el.value); continue; }
      if (el.type === 'checkbox') { out[el.name] = el.checked; continue; }
      if (el.type === 'radio') { if (el.checked) out[el.name] = type === 'bool' ? el.value === 'true' : el.value; else if (!(el.name in out)) out[el.name] = null; continue; }
      let v = el.value.trim();
      if (type === 'number') v = v === '' ? null : Number(v.replace(/,/g, ''));
      else if (v === '') v = null;
      out[el.name] = v;
    }
    return out;
  };
  AF.opts = (list, sel, { blank } = {}) => (blank !== undefined ? `<option value="">${AF.esc(blank)}</option>` : '') +
    list.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${AF.esc(v)}"${String(v) === String(sel ?? '') ? ' selected' : ''}>${AF.esc(l)}</option>`; }).join('');
  AF.empty = (icon, title, text, action = '') => `<div class="empty"><div class="ico">${AF.icon(icon)}</div><h3>${AF.esc(title)}</h3><p>${AF.esc(text)}</p>${action}</div>`;
  AF.notice = (kind, html, icon) => `<div class="notice ${kind}">${AF.icon(icon || (kind === 'warn' ? 'alert' : kind === 'bad' ? 'alert' : kind === 'good' ? 'check' : 'info'))}<div>${html}</div></div>`;
  AF.downloadUrl = (url) => { const a = document.createElement('a'); a.href = url; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };

  /* ---------- data ---------- */
  AF.invalidate = () => { AF.state.data = null; AF._notesAt = 0; };
  AF.load = async (force = false) => {
    if (AF.state.data && !force) return AF.state.data;
    const d = await AF.get('/api/overview');
    const names = Object.fromEntries(d.strategies.map((s) => [s.id, s.name]));
    d.trades = d.trades.map((t) => ({ ...AFStats.normTrade(t), strategy_name: names[t.strategy_id] || null }));
    d.strategyNames = names;
    d.instrumentBy = Object.fromEntries(d.instruments.map((i) => [i.symbol, i]));
    AF.state.data = d;
    const f = AF.state.filters;
    if (!f.account || (f.account !== 'all' && !d.accounts.some((a) => a.id === f.account))) f.account = AF.defaultAccountFilter(d);
    return d;
  };
  AF.defaultAccountFilter = (d) => {
    const live = d.accounts.filter((a) => !a.archived);
    const ccys = new Set(live.map((a) => a.currency));
    return ccys.size <= 1 ? 'all' : (live.find((a) => a.is_default) || live[0] || { id: 'all' }).id;
  };
  // Everything the overview pages need, for the current filters.
  AF.derive = () => {
    const d = AF.state.data, f = AF.state.filters, tz = AF.tz();
    const accounts = f.account === 'all' ? d.accounts.filter((a) => !a.archived) : d.accounts.filter((a) => a.id === f.account);
    const ids = new Set(accounts.map((a) => a.id));
    const ccy = accounts[0] ? accounts[0].currency : 'USD';
    AF.state.ccy = ccy;
    const all = d.trades.filter((t) => ids.has(t.account_id));
    const flows = d.flows.filter((x) => ids.has(x.account_id));
    const range = AFStats.periodRange(f.period, tz, new Date(), { from: f.from, to: f.to });
    const closed = all.filter((t) => t.status === 'closed' && AFStats.inRange(t.closed, range));
    const open = all.filter((t) => t.status === 'open');
    const opened = all.filter((t) => AFStats.inRange(t.opened, range));
    const curveAll = AFStats.balanceCurve(all, accounts, flows);
    const before = curveAll.filter((p) => range.from && p.t < range.from).pop();
    const curve = range.from ? [{ ...(before || curveAll[0]), kind: 'start', t: before ? range.from : curveAll[0].t }, ...curveAll.filter((p) => p.kind !== 'start' && AFStats.inRange(p.t, range))] : curveAll;
    const balance = accounts.reduce((s, a) => s + Number(a.balance), 0);
    const floating = open.reduce((s, t) => s + (t.floating_pnl || 0), 0);
    return { d, f, tz, accounts, ids, ccy, all, flows, range, closed, open, opened, curveAll, curve, summary: AFStats.summarize(closed), dd: AFStats.drawdown(curve), ddAll: AFStats.drawdown(curveAll), balance, floating, equity: balance + floating };
  };

  /* ---------- filters bar (period + account) ---------- */
  AF.state.filters = (() => { try { return JSON.parse(localStorage.getItem('afj.filters')) || null; } catch { return null; } })() || { period: 'month', account: null, from: '', to: '' };
  const saveFilters = () => { try { localStorage.setItem('afj.filters', JSON.stringify(AF.state.filters)); } catch { /* storage unavailable */ } };
  AF.filterBar = (onChange, { periods = ['today', 'week', 'month', '3m', '6m', '1y', 'all', 'custom'] } = {}) => {
    const f = AF.state.filters, d = AF.state.data;
    const accs = d.accounts.filter((a) => !a.archived);
    const html = `<div class="row" style="margin-bottom:18px" id="fbar">
      <div class="seg" role="group" aria-label="Period">${periods.map((p) => `<button data-p="${p}" class="${f.period === p ? 'on' : ''}">${AFStats.PERIODS[p]}</button>`).join('')}</div>
      <div class="row" id="fcustom" ${f.period === 'custom' ? '' : 'hidden'}><input type="date" id="ffrom" value="${AF.esc(f.from)}" style="width:150px"><span class="muted">to</span><input type="date" id="fto" value="${AF.esc(f.to)}" style="width:150px"></div>
      <span class="spacer"></span>
      ${accs.length > 1 ? `<select id="facc" style="width:auto;min-width:180px">${AF.opts([...(new Set(accs.map((a) => a.currency)).size === 1 ? [['all', 'All accounts']] : []), ...accs.map((a) => [a.id, `${a.name} · ${a.currency}`])], f.account)}</select>` : ''}
    </div>`;
    const bind = (root) => {
      const bar = root.querySelector('#fbar'); if (!bar) return;
      bar.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => {
        f.period = b.dataset.p;
        if (f.period === 'custom' && !f.from) { f.to = AF.ymd(); const x = new Date(); x.setDate(x.getDate() - 30); f.from = AF.ymd(x); }
        saveFilters(); onChange();
      }));
      const fr = bar.querySelector('#ffrom'), to = bar.querySelector('#fto');
      if (fr) fr.onchange = to.onchange = () => { f.from = fr.value; f.to = to.value; saveFilters(); onChange(); };
      const acc = bar.querySelector('#facc'); if (acc) acc.onchange = () => { f.account = acc.value; saveFilters(); onChange(); };
    };
    return { html, bind };
  };

  /* ---------- navigation ---------- */
  AF.NAV = [
    { grp: 'Overview' }, { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' }, { id: 'journal', label: 'Trading Journal', icon: 'journal' },
    { id: 'analytics', label: 'Analytics', icon: 'analytics' }, { id: 'performance', label: 'Performance', icon: 'performance' },
    { grp: 'Prepare' }, { id: 'analysis', label: 'Market Analysis', icon: 'analysis' }, { id: 'plan', label: 'Trading Plan', icon: 'plan' },
    { id: 'risk', label: 'Risk Management', icon: 'risk' }, { id: 'calendar', label: 'Economic Calendar', icon: 'calendar' },
    { grp: 'Grow' }, { id: 'academy', label: 'Trading Academy', icon: 'academy' }, { id: 'psychology', label: 'Trading Psychology', icon: 'psychology' },
    { id: 'reports', label: 'Reports', icon: 'reports' }, { id: 'resources', label: 'Resources', icon: 'resources' },
    { grp: 'Account' }, { id: 'settings', label: 'Settings', icon: 'settings' }, { id: 'profile', label: 'Profile', icon: 'profile' },
  ];
  AF.navLabel = (id) => (AF.NAV.find((n) => n.id === id) || {}).label || '';
  function renderShell() {
    document.getElementById('brand').innerHTML = `${AF.logo(44)}<div><b>AF Trading Journal</b><small>Journal • Academy • Analysis</small></div>`;
    document.getElementById('nav').innerHTML = AF.NAV.map((n) => (n.grp ? `<div class="grp" aria-hidden="true"></div>` : `<a href="#${n.id}" data-nav="${n.id}" title="${n.label}">${AF.icon(n.icon)}<span>${n.label}</span></a>`)).join('');
    renderPromo();
    const tb = document.getElementById('tabbar');
    tb.innerHTML = `<a href="#dashboard" data-tab="dashboard">${AF.icon('home')}Home</a><a href="#journal" data-tab="journal">${AF.icon('journal')}Journal</a>
      <a href="#academy" data-tab="academy">${AF.icon('academy')}Academy</a><button data-act="more" data-tab="tools">${AF.icon('tools')}Tools</button><a href="#profile" data-tab="profile">${AF.icon('profile')}Profile</a>`;
    tb.hidden = false;
  }
  // Sidebar academy card — shows real progress from the academy.
  AF.academySummary = null;
  AF.loadAcademySummary = async (force) => {
    if (AF.academySummary && !force) return AF.academySummary;
    const a = await AF.get('/api/academy');
    const done = new Set(a.progress.lessons.filter((x) => x.completed_at).map((x) => x.lesson_id));
    const flat = a.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, module: m })));
    AF.academySummary = { a, done, total: flat.length, next: flat.find((l) => !done.has(l.id)) || null, flat };
    return AF.academySummary;
  };
  async function renderPromo() {
    const el = document.getElementById('promo'); if (!el) return;
    let txt = 'Learn • Practice • Trade', btn = 'Start learning', href = '#academy';
    try {
      const s = await AF.loadAcademySummary();
      if (s.done.size) { txt = `${Math.round(s.done.size / s.total * 100)}% complete · ${s.done.size}/${s.total} lessons`; btn = s.next ? 'Continue learning' : 'View certificates'; }
      if (s.next) href = '#academy/lesson/' + s.next.id;
    } catch { /* academy summary is optional here */ }
    el.innerHTML = `<div class="promo"><div class="row nowrap"><span class="acad-ico" style="width:40px;height:40px;border-radius:12px;color:#D6AE55;border-color:rgba(214,174,85,.4);background:rgba(214,174,85,.1)">${AF.icon('academy')}</span><div><b>AF Trading Academy</b><small>${AF.esc(txt)}</small></div></div><a class="btn goldfill block" href="${href}">${btn} ${AF.icon('right')}</a></div>`;
  }
  AF.refreshPromo = () => { AF.academySummary = null; renderPromo(); };
  AF.acts.more = () => {
    const sh = AF.sheet(`<header><h2>All sections</h2><button class="btn icon ghost" data-close aria-label="Close">${AF.icon('x')}</button></header>
      <div class="grid g2" style="gap:8px">${AF.NAV.filter((n) => n.id).map((n) => `<a class="btn" style="justify-content:flex-start;height:46px" href="#${n.id}" data-close>${AF.icon(n.icon)}${n.label}</a>`).join('')}</div>
      <div class="sep"></div><button class="btn block ghost" data-act="logout">${AF.icon('logout')}Sign out</button>`);
    return sh;
  };
  AF.acts.logout = async () => { await AF.post('/api/auth/logout').catch(() => {}); AF.state.user = null; AF.state.data = null; AF.closeSheet(); location.hash = ''; AF.showAuth(); };

  /* ---------- top bar: title, actions, search, notifications, account ---------- */
  AF.setTop = ({ title, sub = '', actions = '', verified = false, mobileTitle = '' }) => {
    const u = AF.state.user || {};
    const notes = AF.state.notes || [];
    document.getElementById('topbar').innerHTML = `<a href="#dashboard" class="mbrand" aria-label="Dashboard">${AF.logo(34)}</a><div class="ttl"><h1>${mobileTitle ? `<span class="hide-m">${AF.esc(title)}</span><span class="show-m">${AF.esc(mobileTitle)}</span>` : AF.esc(title)}${verified && u.role === 'founder' ? AF.verified() : ''}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
      <div class="tb-right">${actions}<button class="icon-btn" data-act="search" aria-label="Search">${AF.icon('search')}</button>
      <button class="icon-btn" data-act="notifications" aria-label="Notifications">${AF.icon('bell')}${notes.length ? '<span class="dot"></span>' : ''}</button>
      <div class="relative"><button class="user-chip" data-act="userMenu">${AF.avatar(u, 'gold')}<div><b>${AF.esc(u.name || '')}</b><small>${u.role === 'founder' ? 'Founder' : 'Trader'}</small></div>${AF.icon('chevdown')}</button></div></div>`;
    document.title = `${title} · AF Trading Journal`;
  };
  AF.addTradeBtn = () => `<a class="btn pri" href="#journal/new">${AF.icon('plus')}<span class="act-label">Add trade</span></a>`;
  AF.acts.userMenu = (b) => {
    const wrap = b.parentElement;
    const old = wrap.querySelector('.menu'); if (old) { old.remove(); return; }
    wrap.insertAdjacentHTML('beforeend', `<div class="menu"><a href="#profile">${AF.icon('profile')}Profile</a><a href="#settings">${AF.icon('settings')}Settings</a><a href="#academy">${AF.icon('award')}Certificates & progress</a><button data-act="install">${AF.icon('install')}Install app</button><button data-act="logout">${AF.icon('logout')}Sign out</button></div>`);
    setTimeout(() => document.addEventListener('click', function close(e) { if (!wrap.contains(e.target)) { const m = wrap.querySelector('.menu'); if (m) m.remove(); document.removeEventListener('click', close); } }), 0);
  };

  // Notifications are worked out from your own records — nothing is invented.
  AF.computeNotifications = async () => {
    const d = AF.state.data; if (!d) return [];
    const out = [], tz = AF.tz();
    const today = AFStats.periodRange('today', tz);
    const open = d.trades.filter((t) => t.status === 'open');
    if (open.length) out.push({ icon: 'clock', tone: 'warn', text: `${open.length} open trade${open.length > 1 ? 's' : ''}: ${open.map((t) => t.symbol).join(', ')}. Record the result when ${open.length > 1 ? 'they close' : 'it closes'}.`, href: '#journal' });
    const p = d.plan;
    if (p) {
      const dayClosed = d.trades.filter((t) => t.status === 'closed' && AFStats.inRange(t.closed, today));
      const dayNet = dayClosed.reduce((s, t) => s + t.net_pnl, 0);
      const bal = d.accounts.reduce((s, a) => s + Number(a.balance), 0) - dayNet;
      if (p.max_daily_loss_pct && bal > 0 && dayNet < 0 && -dayNet / bal * 100 >= Number(p.max_daily_loss_pct)) out.push({ icon: 'alert', tone: 'bad', text: `Daily loss limit reached (${AF.n(-dayNet / bal * 100)}%). Your plan says stop for today.`, href: '#risk' });
      const nToday = d.trades.filter((t) => AFStats.inRange(t.opened, today)).length;
      if (p.max_trades_per_day && nToday >= Number(p.max_trades_per_day)) out.push({ icon: 'alert', tone: 'warn', text: `${nToday} trade(s) today — your plan's maximum is ${p.max_trades_per_day}.`, href: '#risk' });
      if (!p.reviewed_at || !AFStats.inRange(new Date(p.reviewed_at), today)) out.push({ icon: 'plan', tone: 'info', text: 'You have not reviewed your trading plan today.', href: '#plan' });
    } else if (d.accounts.length) out.push({ icon: 'plan', tone: 'info', text: 'Write your trading plan so the app can check your limits and show your checklist on every trade.', href: '#plan' });
    const review = d.trades.filter((t) => t.needs_review);
    if (review.length) out.push({ icon: 'edit', tone: 'warn', text: `${review.length} trade(s) imported from MT5 need your review: add emotions, reasons and screenshots.`, href: '#journal', act: 'review' });
    const week = Date.now() - 7 * 86400000;
    const unreviewed = d.trades.filter((t) => !t.needs_review && t.status === 'closed' && t.closed.getTime() > week && (!t.emotions_after || !t.emotions_after.length));
    if (unreviewed.length) out.push({ icon: 'psychology', tone: 'info', text: `${unreviewed.length} trade(s) from the last 7 days have no "after" emotions recorded. Complete the review.`, href: '#journal' });
    try {
      const to = new Date(Date.now() + 24 * 3600000);
      const r = await AF.get(`/api/calendar?from=${new Date().toISOString()}&to=${to.toISOString()}`);
      const ccys = (AF.sched && AF.sched.S && AF.sched.S.news.currencies) || ['USD'];
      const feed = ((AF.sched && AF.sched.news) || []).filter((e) => e.impact === 'high' && ccys.includes(e.currency) && new Date(e.at) > new Date() && new Date(e.at) < to).map((e) => ({ ...e, event_at: e.at }));
      for (const e of [...feed, ...r.events.filter((x) => x.impact === 'high')].slice(0, 4)) out.push({ icon: 'calendar', tone: 'warn', text: `High-impact ${e.currency}: ${e.title} at ${AF.time(e.event_at)}.`, href: '#calendar' });
    } catch { /* calendar optional */ }
    AF.state.notes = out;
    document.querySelectorAll('[data-act=notifications]').forEach((b) => { const dot = b.querySelector('.dot'); if (out.length && !dot) b.insertAdjacentHTML('beforeend', '<span class="dot"></span>'); if (!out.length && dot) dot.remove(); });
    return out;
  };
  AF.acts.notifications = async () => {
    const list = await AF.computeNotifications();
    AF.sheet(`<header><div><h2>Notifications</h2><div class="muted small">From your trades, plan and calendar</div></div><button class="btn icon ghost" data-close aria-label="Close">${AF.icon('x')}</button></header>
      ${list.length ? `<div class="list">${list.map((x) => `<a class="li click" href="${x.href}" data-close ${x.act === 'review' ? 'data-review="1"' : ''} style="color:inherit"><span class="${x.tone === 'bad' ? 'neg' : x.tone === 'warn' ? 'gold' : 'muted'}">${AF.icon(x.icon)}</span><div class="grow"><span style="white-space:normal">${AF.esc(x.text)}</span></div>${AF.icon('right')}</a>`).join('')}</div>` : AF.empty('bell', 'All clear', 'Nothing needs your attention right now.')}`);
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-review]')) AF.journalFilters = { review: '1' }; });
  AF.acts.search = () => {
    const sh = AF.sheet(`<header><h2>Search</h2><button class="btn icon ghost" data-close aria-label="Close">${AF.icon('x')}</button></header>
      <input id="gsq" placeholder="Search trades, lessons and pages…" autocomplete="off"><div id="gsr" style="margin-top:14px"></div>`, { wide: true });
    const inp = sh.querySelector('#gsq'), out = sh.querySelector('#gsr'); setTimeout(() => inp.focus(), 50);
    let t;
    const run = async () => {
      const q = inp.value.trim().toLowerCase();
      if (q.length < 2) { out.innerHTML = '<p class="muted small">Type at least two letters. Searches your trade notes, symbols, strategies, academy lessons and app sections.</p>'; return; }
      const pages = AF.NAV.filter((n) => n.id && n.label.toLowerCase().includes(q));
      let lessons = [];
      try { const s = await AF.loadAcademySummary(); lessons = s.flat.filter((l) => l.title.toLowerCase().includes(q) || (l.objectives || []).some((o) => o.toLowerCase().includes(q))).slice(0, 8); } catch { /* ignore */ }
      let trades = [];
      try { trades = (await AF.get('/api/trades?limit=8&q=' + encodeURIComponent(q))).trades.map(AFStats.normTrade); } catch { /* ignore */ }
      if (inp.value.trim().toLowerCase() !== q) return;
      const sec = (h, body) => `<h4 style="margin:12px 0 6px" class="muted">${h}</h4><div class="list">${body}</div>`;
      out.innerHTML = (pages.length ? sec('Sections', pages.map((n) => `<a class="li click" href="#${n.id}" data-close style="color:inherit">${AF.icon(n.icon)}<div class="grow"><b>${n.label}</b></div></a>`).join('')) : '') +
        (trades.length ? sec('Trades', trades.map((x) => `<a class="li click" href="#journal/${x.id}" data-close style="color:inherit">${AF.symIcon(x.symbol)}<div class="grow"><b>${AF.esc(x.symbol)} ${x.direction}</b><small>${AF.dt(x.closed || x.opened)}</small></div>${x.status === 'closed' ? `<b class="${AF.tone(x.net_pnl)}">${AF.money(x.net_pnl, x.account_currency, { sign: true })}</b>` : '<span class="chip open">Open</span>'}</a>`).join('')) : '') +
        (lessons.length ? sec('Academy lessons', lessons.map((l) => `<a class="li click" href="#academy/lesson/${l.id}" data-close style="color:inherit">${AF.icon('academy')}<div class="grow"><b>${AF.esc(l.title)}</b><small>Module ${l.module.number}: ${AF.esc(l.module.title)}</small></div></a>`).join('')) : '') ||
        '<p class="muted small">No matches.</p>';
    };
    inp.oninput = () => { clearTimeout(t); t = setTimeout(run, 250); }; run();
  };

  let renderToken = 0;
  AF.route = async () => {
    if (!AF.state.user) return;
    for (const fn of AF.cleanup.splice(0)) try { fn(); } catch { /* ignore */ }
    const hash = decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'dashboard';
    const [name, ...args] = hash.split('/');
    const page = AF.pages[name] || AF.pages.dashboard;
    const key = AF.pages[name] ? name : 'dashboard';
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === key));
    document.querySelectorAll('[data-tab]').forEach((a) => a.classList.toggle('on', a.dataset.tab === key || (a.dataset.tab === 'tools' && !['dashboard', 'journal', 'academy', 'profile'].includes(key))));
    const view = document.getElementById('view');
    const token = ++renderToken;
    if (document.getElementById('veil').classList.contains('show')) AF.closeSheet();
    AF.setTop({ title: page.title || AF.navLabel(key), sub: page.sub || '' });
    view.innerHTML = '<div class="grid g4"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div><div class="skeleton" style="height:300px;margin-top:16px"></div>';
    window.scrollTo(0, 0);
    try {
      if (page.needsData !== false) await AF.load();
      if (token !== renderToken) return;
      await page.render(view, args);
      if (AF.state.data && !AF._notesAt) { AF._notesAt = 1; AF.computeNotifications().catch(() => {}); }
    } catch (e) {
      if (token !== renderToken) return;
      view.innerHTML = AF.notice('bad', `${AF.esc(e.message || 'This page could not be loaded.')} <a href="#" data-act="reload">Try again</a>`);
    }
  };
  AF.acts.reload = () => { AF.invalidate(); AF.route(); };
  AF.go = (hash) => { if (location.hash === '#' + hash) AF.route(); else location.hash = hash; };
  window.addEventListener('hashchange', () => AF.route());
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => window.AFCharts && AFCharts.redraw(), 150); });

  /* ---------- sign in / create account ---------- */
  AF.showAuth = async (mode = 'login') => {
    document.getElementById('app').hidden = true; document.getElementById('tabbar').hidden = true;
    const el = document.getElementById('auth'); el.hidden = false;
    let cfg = { signups: true };
    try { cfg = await AF.get('/api/config'); } catch { /* offline */ }
    const reg = mode === 'register';
    el.innerHTML = `<div class="auth">
      <section class="art"><div class="grid-bg"></div>
        <div class="row nowrap" style="gap:12px">${AF.logo(44)}<div><b style="font-size:17px;font-weight:800">AF Trading Journal</b><div class="tiny gold" style="letter-spacing:.14em;text-transform:uppercase;font-weight:600">by Adonle Fameye</div></div></div>
        <div style="margin:44px 0 20px"><div class="tag">Journal. Analyse. Learn. Improve.</div>
          <h1 style="margin-top:14px">A professional record of <em>every trade you take.</em></h1>
          <p>Document your trades, measure what actually works, manage risk and build discipline — with a structured trading academy alongside your journal.</p>
          <ul>${['Every statistic calculated from your own recorded trades', 'Separate analytics for EURUSD, XAUUSD and BTCUSD', 'H1 → M15 → M5 strategy documentation and screenshots', '12-module trading academy with quizzes and certificates'].map((x) => `<li>${AF.icon('check')}${x}</li>`).join('')}</ul></div>
        <div class="foot faint small">One strategy. Three markets. One goal. · Trading involves risk of loss.</div>
      </section>
      <section class="panel"><form id="authForm" novalidate>
        <h2>${reg ? 'Create your account' : 'Welcome back'}</h2>
        <p class="muted" style="margin-bottom:22px">${reg ? 'Your journal is private to you.' : 'Sign in to your trading journal.'}</p>
        <div class="stack">
          ${reg ? '<label class="f"><span>Your name</span><input name="name" autocomplete="name" required maxlength="60"></label>' : ''}
          <label class="f"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
          <label class="f"><span>Password</span><input name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="8">${reg ? '<div class="hint">At least 8 characters, with a letter and a number.</div>' : ''}</label>
          <div class="err" id="authErr" role="alert"></div>
          <button class="btn pri block" style="height:44px">${reg ? 'Create account' : 'Sign in'}</button>
          ${reg ? '<p class="muted small" style="text-align:center">Already have an account? <a href="#" data-mode="login">Sign in</a></p>' : cfg.signups ? '<p class="muted small" style="text-align:center">New here? <a href="#" data-mode="register">Create an account</a></p>' : ''}
        </div></form></section></div>`;
    el.querySelectorAll('[data-mode]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); AF.showAuth(a.dataset.mode); }));
    const form = el.querySelector('#authForm');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const v = AF.formValues(form);
      const btn = form.querySelector('button');
      el.querySelector('#authErr').textContent = '';
      btn.disabled = true;
      try {
        const r = reg ? await AF.post('/api/auth/register', { ...v, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }) : await AF.post('/api/auth/login', v);
        AF.state.user = r.user; AF.state.data = null;
        AF.start();
      } catch (err) { el.querySelector('#authErr').textContent = err.message; } finally { btn.disabled = false; }
    };
  };
  AF.start = () => {
    document.getElementById('auth').hidden = true; document.getElementById('auth').innerHTML = '';
    document.getElementById('app').hidden = false;
    renderShell();
    if (!location.hash) location.hash = 'dashboard';
    AF.route();
    if (AF.alarms) AF.alarms.start();
  };
  AF.refreshShell = () => renderShell();
})();
