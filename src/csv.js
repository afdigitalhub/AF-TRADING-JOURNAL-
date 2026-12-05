'use strict';
// CSV writer (RFC 4180). Text that a spreadsheet could run as a formula is prefixed with an apostrophe.
function cell(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) v = v.toISOString();
  let s = String(v);
  const numeric = /^-?\d+(\.\d+)?(e-?\d+)?$/i.test(s);
  if (!numeric && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function toCsv(headers, rows) {
  return '﻿' + [headers, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
module.exports = { toCsv, cell };
