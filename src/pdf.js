'use strict';
// Small, dependency-free PDF writer: text (Helvetica, WinAnsi), lines, rectangles, multi-page, page numbers.
// Coordinates are in points from the TOP-LEFT of the page.
const HELV = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const HELVB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
const WIN = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e,
  '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };
const SUBST = { '−': '-', '→': '->', '←': '<-', '≥': '>=', '≤': '<=', '∞': 'inf', '✓': 'yes', '✗': 'no', '≈': '~', '₵': 'GHS ', '·': '·', ' ': ' ', ' ': ' ', ' ': ' ' };

function encode(str) {
  const out = [];
  for (const ch of String(str)) {
    const s = SUBST[ch];
    if (s !== undefined) { for (const c of s) out.push(c.charCodeAt(0) <= 0xff ? c.charCodeAt(0) : 63); continue; }
    const code = ch.codePointAt(0);
    if (code >= 32 && code <= 126) out.push(code);
    else if (WIN[ch]) out.push(WIN[ch]);
    else if (code >= 0xa0 && code <= 0xff) out.push(code);
    else if (code === 10 || code === 9) out.push(32);
    else out.push(63);
  }
  return out;
}
const charW = (b, bold) => (b >= 32 && b <= 126 ? (bold ? HELVB : HELV)[b - 32] : 556);
const hex = (bytes) => '<' + bytes.map((b) => b.toString(16).padStart(2, '0')).join('') + '>';
const rgb = (c) => (c || [0, 0, 0]).map((v) => (v / 255).toFixed(3)).join(' ');

class PDF {
  constructor({ landscape = false, title = 'Report', author = 'AF Trading Journal' } = {}) {
    this.W = landscape ? 842 : 595; this.H = landscape ? 595 : 842;
    this.pages = []; this.title = title; this.author = author;
  }
  addPage() { this.cur = []; this.pages.push(this.cur); return this; }
  width(str, size = 10, bold = false) { return encode(str).reduce((s, b) => s + charW(b, bold), 0) * size / 1000; }
  wrap(str, maxW, size = 10, bold = false) {
    const lines = [];
    for (const para of String(str == null ? '' : str).split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/)) {
        if (!word) continue;
        const next = line ? line + ' ' + word : word;
        if (this.width(next, size, bold) <= maxW) { line = next; continue; }
        if (line) lines.push(line);
        if (this.width(word, size, bold) <= maxW) { line = word; continue; }
        let part = '';
        for (const ch of word) { if (this.width(part + ch, size, bold) > maxW) { lines.push(part); part = ch; } else part += ch; }
        line = part;
      }
      lines.push(line);
    }
    return lines;
  }
  text(x, y, str, { size = 10, bold = false, color = [17, 24, 39], align = 'left', width = 0 } = {}) {
    let tx = x;
    if (align !== 'left' && width) { const w = this.width(str, size, bold); tx = align === 'right' ? x + width - w : x + (width - w) / 2; }
    this.cur.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${tx.toFixed(2)} ${(this.H - y - size * 0.8).toFixed(2)} Td ${hex(encode(str))} Tj ET`);
    return this;
  }
  rect(x, y, w, h, { fill = null, stroke = null, lw = 0.6 } = {}) {
    const ops = [];
    if (fill) ops.push(`${rgb(fill)} rg`);
    if (stroke) ops.push(`${rgb(stroke)} RG ${lw} w`);
    ops.push(`${x.toFixed(2)} ${(this.H - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fill && stroke ? 'B' : fill ? 'f' : 'S'}`);
    this.cur.push(ops.join(' '));
    return this;
  }
  line(x1, y1, x2, y2, { color = [209, 213, 219], lw = 0.6 } = {}) {
    this.cur.push(`${rgb(color)} RG ${lw} w ${x1.toFixed(2)} ${(this.H - y1).toFixed(2)} m ${x2.toFixed(2)} ${(this.H - y2).toFixed(2)} l S`);
    return this;
  }
  toBuffer(footer) {
    const objs = [];
    const add = (s) => { objs.push(s); return objs.length; };
    const catalog = add(null); const pagesObj = add(null);
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const kids = [];
    this.pages.forEach((ops, i) => {
      this.cur = ops;
      if (footer) footer(this, i + 1, this.pages.length);
      const stream = Buffer.from(ops.join('\n'), 'latin1');
      const c = add(`<< /Length ${stream.length} >>\nstream\n${stream.toString('latin1')}\nendstream`);
      kids.push(add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`));
    });
    objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
    objs[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
    const info = add(`<< /Title ${hex(encode(this.title))} /Author ${hex(encode(this.author))} /Producer (AF Trading Journal) /CreationDate (D:${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)}Z) >>`);
    let out = '%PDF-1.4\n%âãÏÓ\n';
    const offsets = [];
    objs.forEach((o, i) => { offsets.push(Buffer.byteLength(out, 'latin1')); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = Buffer.byteLength(out, 'latin1');
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return Buffer.from(out, 'latin1');
  }
}

/*
 * Renders a structured report: { title, subtitle, meta: [[k, v]], sections: [{ heading, text?, kv?: [[k, v, tone?]], table?: { head, rows, align } }] }
 */
const PURPLE = [109, 40, 217], INK = [17, 24, 39], MUTED = [100, 116, 139], LINE = [226, 232, 240], GOLD = [184, 134, 11], GREEN = [5, 150, 105], RED = [220, 38, 38];
function renderReport(rep) {
  const pdf = new PDF({ title: rep.title });
  const M = 40, W = pdf.W - 2 * M;
  let y = 0;
  const newPage = (first) => {
    pdf.addPage();
    if (first) {
      pdf.rect(0, 0, pdf.W, 96, { fill: [19, 16, 38] });
      pdf.rect(0, 96, pdf.W, 3, { fill: GOLD });
      pdf.text(M, 22, 'AF TRADING JOURNAL', { size: 9, bold: true, color: [214, 174, 85] });
      pdf.text(M, 38, rep.title, { size: 20, bold: true, color: [255, 255, 255] });
      if (rep.subtitle) pdf.text(M, 66, rep.subtitle, { size: 10, color: [203, 213, 225] });
      y = 118;
    } else {
      pdf.text(M, 24, `AF Trading Journal · ${rep.title}`, { size: 8, color: MUTED });
      pdf.line(M, 40, pdf.W - M, 40, { color: LINE });
      y = 54;
    }
  };
  const need = (h) => { if (y + h > pdf.H - 56) newPage(false); };
  newPage(true);
  if (rep.meta && rep.meta.length) {
    const colW = W / 2;
    rep.meta.forEach(([k, v], i) => {
      const x = M + (i % 2) * colW;
      if (i % 2 === 0) need(16);
      pdf.text(x, y, k, { size: 8.5, color: MUTED });
      pdf.text(x + 110, y, String(v), { size: 8.5, bold: true, color: INK });
      if (i % 2 === 1 || i === rep.meta.length - 1) y += 15;
    });
    y += 8;
  }
  const toneColor = (t) => (t === 'pos' ? GREEN : t === 'neg' ? RED : INK);
  for (const sec of rep.sections || []) {
    need(40);
    y += 6;
    pdf.rect(M, y + 2, 3, 13, { fill: PURPLE });
    pdf.text(M + 10, y, sec.heading, { size: 13, bold: true, color: INK });
    y += 24;
    if (sec.text) {
      for (const ln of pdf.wrap(sec.text, W, 9.5)) { need(14); pdf.text(M, y, ln, { size: 9.5, color: [51, 65, 85] }); y += 13.5; }
      y += 6;
    }
    if (sec.kv && sec.kv.length) {
      const cols = 2, colW = W / cols;
      sec.kv.forEach(([k, v, tone], i) => {
        if (i % cols === 0) { need(20); pdf.rect(M, y - 4, W, 19, { fill: i % 4 === 0 ? [248, 250, 252] : [255, 255, 255] }); }
        const x = M + (i % cols) * colW + 6;
        pdf.text(x, y, k, { size: 8.5, color: MUTED });
        pdf.text(x, y, String(v), { size: 9, bold: true, color: toneColor(tone), align: 'right', width: colW - 16 });
        if (i % cols === cols - 1 || i === sec.kv.length - 1) y += 19;
      });
      y += 8;
    }
    if (sec.table && sec.table.rows) {
      const { head, rows, align = [] } = sec.table;
      const n = head.length;
      const weights = sec.table.widths || head.map((_, i) => (i === 0 ? 2 : 1));
      const total = weights.reduce((a, b) => a + b, 0);
      const ws = weights.map((w) => (w / total) * W);
      const drawHead = () => {
        need(22);
        pdf.rect(M, y - 4, W, 18, { fill: [237, 233, 254] });
        let x = M;
        head.forEach((h, i) => { pdf.text(x + 4, y, h, { size: 8, bold: true, color: [76, 29, 149], align: align[i] || (i ? 'right' : 'left'), width: ws[i] - 8 }); x += ws[i]; });
        y += 18;
      };
      drawHead();
      if (!rows.length) { pdf.text(M + 4, y, 'No data for this period.', { size: 9, color: MUTED }); y += 16; }
      rows.forEach((r, ri) => {
        const cells = r.map((c, i) => pdf.wrap(c && typeof c === 'object' ? c.v : c == null ? '—' : String(c), ws[i] - 8, 8.5));
        const h = Math.max(...cells.map((l) => l.length)) * 11 + 6;
        if (y + h > pdf.H - 56) { newPage(false); drawHead(); }
        if (ri % 2) pdf.rect(M, y - 3, W, h, { fill: [250, 250, 252] });
        let x = M;
        cells.forEach((lines, i) => {
          const tone = r[i] && typeof r[i] === 'object' ? r[i].tone : null;
          lines.forEach((ln, li) => pdf.text(x + 4, y + li * 11, ln, { size: 8.5, color: toneColor(tone), align: align[i] || (i ? 'right' : 'left'), width: ws[i] - 8 }));
          x += ws[i];
        });
        y += h;
      });
      pdf.line(M, y, M + W, y, { color: LINE });
      y += 12;
    }
  }
  if (rep.note) { need(30); for (const ln of pdf.wrap(rep.note, W, 8)) { need(12); pdf.text(M, y, ln, { size: 8, color: MUTED }); y += 11; } }
  return pdf.toBuffer((p, i, n) => {
    p.line(M, p.H - 36, p.W - M, p.H - 36, { color: LINE });
    p.text(M, p.H - 28, `Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · Figures calculated from recorded trades only`, { size: 7.5, color: MUTED });
    p.text(p.W - M - 80, p.H - 28, `Page ${i} of ${n}`, { size: 7.5, color: MUTED, align: 'right', width: 80 });
  });
}

function renderCertificate({ name, title, subtitle, date, code, score }) {
  const pdf = new PDF({ landscape: true, title: `Certificate — ${title}` });
  pdf.addPage();
  const W = pdf.W, H = pdf.H;
  pdf.rect(0, 0, W, H, { fill: [12, 14, 28] });
  pdf.rect(22, 22, W - 44, H - 44, { stroke: [214, 174, 85], lw: 1.6 });
  pdf.rect(30, 30, W - 60, H - 60, { stroke: [139, 92, 246], lw: 0.6 });
  pdf.text(0, 70, 'AF TRADING ACADEMY', { size: 12, bold: true, color: [214, 174, 85], align: 'center', width: W });
  pdf.text(0, 104, 'Certificate of Completion', { size: 32, bold: true, color: [255, 255, 255], align: 'center', width: W });
  pdf.text(0, 158, 'This certifies that', { size: 12, color: [148, 163, 184], align: 'center', width: W });
  pdf.text(0, 184, name, { size: 28, bold: true, color: [216, 180, 254], align: 'center', width: W });
  pdf.line(W / 2 - 180, 226, W / 2 + 180, 226, { color: [214, 174, 85], lw: 0.8 });
  pdf.text(0, 244, 'has successfully completed', { size: 12, color: [148, 163, 184], align: 'center', width: W });
  let y = 270;
  for (const ln of pdf.wrap(title, W - 200, 20, true)) { pdf.text(0, y, ln, { size: 20, bold: true, color: [255, 255, 255], align: 'center', width: W }); y += 26; }
  if (subtitle) { for (const ln of pdf.wrap(subtitle, W - 220, 10.5)) { pdf.text(0, y + 4, ln, { size: 10.5, color: [148, 163, 184], align: 'center', width: W }); y += 15; } }
  pdf.text(90, H - 118, 'Date issued', { size: 9, color: [148, 163, 184] });
  pdf.text(90, H - 102, date, { size: 12, bold: true, color: [255, 255, 255] });
  if (score !== null && score !== undefined) {
    pdf.text(0, H - 118, 'Assessment score', { size: 9, color: [148, 163, 184], align: 'center', width: W });
    pdf.text(0, H - 102, `${score}%`, { size: 12, bold: true, color: [255, 255, 255], align: 'center', width: W });
  }
  pdf.text(W - 290, H - 118, 'Certificate ID', { size: 9, color: [148, 163, 184], align: 'right', width: 200 });
  pdf.text(W - 290, H - 102, code, { size: 12, bold: true, color: [214, 174, 85], align: 'right', width: 200 });
  pdf.text(0, H - 66, 'Issued by AF Trading Journal · Founder: Adonle Fameye · Educational certificate, not a professional licence or a promise of trading results.', { size: 8, color: [100, 116, 139], align: 'center', width: W });
  return pdf.toBuffer();
}

module.exports = { PDF, renderReport, renderCertificate, encode };
