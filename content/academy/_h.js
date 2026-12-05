'use strict';
// Small helpers for writing lesson content. Text supports **bold**.
module.exports = {
  p: (text) => ({ type: 'p', text }),
  h: (text) => ({ type: 'h', text }),
  list: (...items) => ({ type: 'list', items }),
  steps: (...items) => ({ type: 'steps', items }),
  note: (text, tone) => ({ type: 'note', text, tone }),
  key: (text) => ({ type: 'note', text, tone: 'key' }),
  warn: (text) => ({ type: 'note', text, tone: 'warn' }),
  ex: (title, text) => ({ type: 'example', title, text }),
  f: (text, explain) => ({ type: 'formula', text, explain }),
  table: (head, ...rows) => ({ type: 'table', head, rows }),
  fig: (name, caption, opts) => ({ type: 'diagram', name, caption, opts }),
  task: (text, answer, title) => ({ type: 'exercise', text, answer, title }),
  q: (q, options, answer, explain) => ({ q, options, answer, explain }),
  strategy: (s) => ({ type: 'strategy', ...s }),
};
