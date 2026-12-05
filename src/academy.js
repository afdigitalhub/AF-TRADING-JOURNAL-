'use strict';
// Trading Academy: content lives in content/academy and is synced into the database at start-up.
// Quizzes and final assessments are graded on the server; answers are never sent to the browser before submission.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { renderCertificate } = require('./pdf');

const DIR = path.join(__dirname, '..', 'content', 'academy');
const COURSE = { id: 'af-academy', title: 'AF Trading Academy', description: 'A structured forex course from foundations to a professional trading routine.' };
const LESSON_PASS = 0.7;
const EXAM_PASS = 0.8;
const EXAM_SIZE = 12;

function loadContent() {
  const files = fs.readdirSync(DIR).filter((f) => /^m\d{2}\.js$/.test(f)).sort();
  return files.map((f) => {
    delete require.cache[require.resolve(path.join(DIR, f))];
    return require(path.join(DIR, f));
  });
}

module.exports = function academy({ route, db, json, download, readJson, HttpError, bad, limit, requireUser, F }) {
  let modules = [];
  let lessonIndex = new Map();

  async function sync() {
    modules = loadContent();
    lessonIndex = new Map();
    modules.forEach((m) => m.lessons.forEach((l, i) => lessonIndex.set(l.id, { module: m, lesson: l, index: i })));
    const hash = crypto.createHash('sha256').update(JSON.stringify(modules)).digest('hex');
    const cur = await db.q(`SELECT value FROM academy_meta WHERE key = 'hash'`);
    if (cur.rowCount && cur.rows[0].value === hash) return;
    await db.tx(async (c) => {
      await c.query('DELETE FROM quiz_questions'); await c.query('DELETE FROM academy_lessons'); await c.query('DELETE FROM academy_modules'); await c.query('DELETE FROM academy_courses');
      await c.query('INSERT INTO academy_courses (id, title, description, sort_order) VALUES ($1,$2,$3,1)', [COURSE.id, COURSE.title, COURSE.description]);
      for (const m of modules) {
        await c.query('INSERT INTO academy_modules (id, course_id, number, title, summary, sort_order) VALUES ($1,$2,$3,$4,$5,$3)', [m.id, COURSE.id, m.number, m.title, m.summary]);
        for (const [i, l] of m.lessons.entries()) {
          await c.query('INSERT INTO academy_lessons (id, module_id, title, objectives, content, minutes, sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7)',
            [l.id, m.id, l.title, JSON.stringify(l.objectives || []), JSON.stringify({ blocks: l.blocks, path: l.path || null }), l.minutes || 10, i + 1]);
          for (const [k, q] of (l.quiz || []).entries()) {
            await c.query('INSERT INTO quiz_questions (id, lesson_id, module_id, question, options, answer, explanation, sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
              [`${l.id}-q${k + 1}`, l.id, m.id, q.q, JSON.stringify(q.options), q.answer, q.explain, k + 1]);
          }
        }
        for (const [k, q] of (m.exam || []).entries()) {
          await c.query('INSERT INTO quiz_questions (id, lesson_id, module_id, question, options, answer, explanation, sort_order) VALUES ($1,NULL,$2,$3,$4,$5,$6,$7)',
            [`${m.id}-x${k + 1}`, m.id, q.q, JSON.stringify(q.options), q.answer, q.explain, 1000 + k]);
        }
      }
      await c.query(`INSERT INTO academy_meta (key, value) VALUES ('hash', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [hash]);
    });
    console.log(`Academy synced: ${modules.length} modules, ${lessonIndex.size} lessons`);
  }

  async function progressOf(userId) {
    const [p, qa, certs] = await Promise.all([
      db.q('SELECT lesson_id, completed_at, bookmarked, (notes IS NOT NULL AND notes <> \'\') AS has_notes FROM lesson_progress WHERE user_id = $1', [userId]),
      db.q(`SELECT scope, ref_id, MAX(score::float / NULLIF(total, 0)) AS best, BOOL_OR(passed) AS passed, COUNT(*)::int AS attempts FROM quiz_attempts WHERE user_id = $1 GROUP BY scope, ref_id`, [userId]),
      db.q('SELECT id, scope, ref_id, title, code, score_pct, issued_at FROM certificates WHERE user_id = $1 ORDER BY issued_at', [userId]),
    ]);
    return { lessons: p.rows, attempts: qa.rows, certificates: certs.rows };
  }

  route('GET', /^\/api\/academy$/, async (req, res) => {
    const u = await requireUser(req);
    const prog = await progressOf(u.id);
    json(res, 200, {
      course: COURSE,
      modules: modules.map((m) => ({ id: m.id, number: m.number, title: m.title, summary: m.summary, examQuestions: (m.exam || []).length + m.lessons.reduce((s, l) => s + (l.quiz || []).length, 0),
        lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes || 10, path: l.path || null, objectives: l.objectives || [], quiz: (l.quiz || []).length })) })),
      progress: prog, pass: { lesson: LESSON_PASS, exam: EXAM_PASS },
    });
  });

  const publicQuestion = (q, id) => ({ id, q: q.q, options: q.options });
  route('GET', /^\/api\/academy\/lessons\/([a-z0-9-]{3,40})$/, async (req, res, m) => {
    const u = await requireUser(req);
    const hit = lessonIndex.get(m[1]);
    if (!hit) throw new HttpError(404, 'Lesson not found.');
    const { module: mod, lesson: l, index } = hit;
    const p = await db.q('SELECT completed_at, bookmarked, notes FROM lesson_progress WHERE user_id = $1 AND lesson_id = $2', [u.id, l.id]);
    const best = await db.q(`SELECT score, total, passed, answers, created_at FROM quiz_attempts WHERE user_id = $1 AND scope = 'lesson' AND ref_id = $2 ORDER BY score DESC, created_at DESC LIMIT 1`, [u.id, l.id]);
    const flat = modules.flatMap((mm) => mm.lessons.map((x) => ({ id: x.id, title: x.title, module: mm.number })));
    const pos = flat.findIndex((x) => x.id === l.id);
    json(res, 200, {
      module: { id: mod.id, number: mod.number, title: mod.title, lessons: mod.lessons.length }, index,
      lesson: { id: l.id, title: l.title, minutes: l.minutes || 10, path: l.path || null, objectives: l.objectives || [], blocks: l.blocks },
      quiz: (l.quiz || []).map((q, k) => publicQuestion(q, `${l.id}-q${k + 1}`)),
      progress: p.rows[0] || { completed_at: null, bookmarked: false, notes: '' },
      bestQuiz: best.rows[0] ? { score: best.rows[0].score, total: best.rows[0].total, passed: best.rows[0].passed } : null,
      prev: pos > 0 ? flat[pos - 1] : null, next: pos < flat.length - 1 ? flat[pos + 1] : null,
    });
  });

  async function upsertProgress(userId, lessonId, sets) {
    const keys = Object.keys(sets);
    await db.q(`INSERT INTO lesson_progress (user_id, lesson_id, ${keys.join(',')}, updated_at) VALUES ($1, $2, ${keys.map((_, i) => '$' + (i + 3)).join(',')}, now())
      ON CONFLICT (user_id, lesson_id) DO UPDATE SET ${keys.map((k) => `${k} = EXCLUDED.${k}`).join(', ')}, updated_at = now()`, [userId, lessonId, ...keys.map((k) => sets[k])]);
  }
  const lessonOr404 = (id) => { const h = lessonIndex.get(id); if (!h) throw new HttpError(404, 'Lesson not found.'); return h; };
  route('POST', /^\/api\/academy\/lessons\/([a-z0-9-]{3,40})\/complete$/, async (req, res, m) => {
    const u = await requireUser(req); lessonOr404(m[1]);
    const b = await readJson(req);
    await upsertProgress(u.id, m[1], { completed_at: b.done === false ? null : new Date().toISOString() });
    json(res, 200, { ok: true });
  });
  route('PUT', /^\/api\/academy\/lessons\/([a-z0-9-]{3,40})\/bookmark$/, async (req, res, m) => {
    const u = await requireUser(req); lessonOr404(m[1]);
    const b = await readJson(req);
    await upsertProgress(u.id, m[1], { bookmarked: b.bookmarked === true });
    json(res, 200, { ok: true });
  });
  route('PUT', /^\/api\/academy\/lessons\/([a-z0-9-]{3,40})\/notes$/, async (req, res, m) => {
    const u = await requireUser(req); lessonOr404(m[1]);
    limit('lnote:' + u.id, 300, 60 * 60 * 1000);
    const b = await readJson(req);
    await upsertProgress(u.id, m[1], { notes: F.str(b.notes, 10000, { label: 'Notes' }) });
    json(res, 200, { ok: true });
  });
  route('GET', /^\/api\/academy\/notes$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q(`SELECT lesson_id, notes, bookmarked, completed_at, updated_at FROM lesson_progress WHERE user_id = $1 AND ((notes IS NOT NULL AND notes <> '') OR bookmarked) ORDER BY updated_at DESC`, [u.id]);
    json(res, 200, { items: r.rows.map((x) => { const h = lessonIndex.get(x.lesson_id); return h ? { ...x, title: h.lesson.title, module: h.module.number, moduleTitle: h.module.title } : null; }).filter(Boolean) });
  });

  async function grade(userId, scope, refId, questions, answers, passMark) {
    if (!answers || typeof answers !== 'object') throw bad('Answer the questions first.');
    const results = questions.map(({ id, q }) => {
      const given = Number.isInteger(answers[id]) ? answers[id] : null;
      return { id, given, correct: q.answer, ok: given === q.answer, explanation: q.explain };
    });
    const score = results.filter((r) => r.ok).length;
    const passed = score / questions.length >= passMark - 1e-9;
    await db.q('INSERT INTO quiz_attempts (user_id, scope, ref_id, score, total, passed, answers) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [userId, scope, refId, score, questions.length, passed, JSON.stringify(Object.fromEntries(results.map((r) => [r.id, r.given])))]);
    return { score, total: questions.length, passed, results };
  }

  route('POST', /^\/api\/academy\/lessons\/([a-z0-9-]{3,40})\/quiz$/, async (req, res, m) => {
    const u = await requireUser(req);
    limit('quiz:' + u.id, 200, 60 * 60 * 1000);
    const { lesson: l } = lessonOr404(m[1]);
    if (!(l.quiz || []).length) throw bad('This lesson has no quiz.');
    const b = await readJson(req);
    const qs = l.quiz.map((q, k) => ({ id: `${l.id}-q${k + 1}`, q }));
    if (qs.some((x) => !Number.isInteger(b.answers && b.answers[x.id]))) throw bad('Please answer every question.');
    const out = await grade(u.id, 'lesson', l.id, qs, b.answers, LESSON_PASS);
    if (out.passed) await upsertProgress(u.id, l.id, { completed_at: new Date().toISOString() });
    json(res, 200, out);
  });

  // Final assessment: all of the module's own exam questions plus a random selection from its lessons.
  function examPool(mod) {
    const own = (mod.exam || []).map((q, k) => ({ id: `${mod.id}-x${k + 1}`, q }));
    const lessonQs = mod.lessons.flatMap((l) => (l.quiz || []).map((q, k) => ({ id: `${l.id}-q${k + 1}`, q })));
    return { own, lessonQs, all: [...own, ...lessonQs] };
  }
  const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const modOr404 = (id) => { const mm = modules.find((x) => x.id === id); if (!mm) throw new HttpError(404, 'Module not found.'); return mm; };
  route('GET', /^\/api\/academy\/modules\/(m\d{2})\/exam$/, async (req, res, m) => {
    await requireUser(req);
    const mod = modOr404(m[1]);
    const { own, lessonQs } = examPool(mod);
    const picked = shuffle([...own.slice(0, EXAM_SIZE), ...shuffle(lessonQs).slice(0, Math.max(0, EXAM_SIZE - own.length))]);
    json(res, 200, { module: { id: mod.id, number: mod.number, title: mod.title }, questions: picked.map((x) => publicQuestion(x.q, x.id)), passMark: EXAM_PASS });
  });
  route('POST', /^\/api\/academy\/modules\/(m\d{2})\/exam$/, async (req, res, m) => {
    const u = await requireUser(req);
    limit('exam:' + u.id, 60, 60 * 60 * 1000);
    const mod = modOr404(m[1]);
    const b = await readJson(req);
    const pool = new Map(examPool(mod).all.map((x) => [x.id, x]));
    const ids = Object.keys(b.answers || {});
    const need = Math.min(EXAM_SIZE, pool.size);
    if (ids.length < need || ids.length > EXAM_SIZE + 5 || ids.some((id) => !pool.has(id))) throw bad('Please answer every question in the assessment.');
    const out = await grade(u.id, 'module', mod.id, ids.map((id) => pool.get(id)), b.answers, EXAM_PASS);
    let certificate = null;
    if (out.passed) {
      certificate = await issue(u.id, 'module', mod.id, `Module ${mod.number}: ${mod.title}`, Math.round(out.score / out.total * 100));
      const passedAll = await db.q(`SELECT COUNT(*)::int AS n FROM certificates WHERE user_id = $1 AND scope = 'module'`, [u.id]);
      if (passedAll.rows[0].n >= modules.length) await issue(u.id, 'academy', COURSE.id, `${COURSE.title} — all ${modules.length} modules`, null);
    }
    json(res, 200, { ...out, certificate });
  });

  async function issue(userId, scope, refId, title, score) {
    const code = 'AFJ-' + crypto.randomBytes(5).toString('hex').toUpperCase();
    const r = await db.q(`INSERT INTO certificates (user_id, scope, ref_id, title, code, score_pct) VALUES ($1,$2,$3,$4,$5,$6)
      ON CONFLICT (user_id, scope, ref_id) DO UPDATE SET score_pct = GREATEST(certificates.score_pct, EXCLUDED.score_pct) RETURNING id, code, title, issued_at, score_pct`, [userId, scope, refId, title, code, score]);
    return r.rows[0];
  }
  route('GET', /^\/api\/academy\/certificates$/, async (req, res) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT id, scope, ref_id, title, code, score_pct, issued_at FROM certificates WHERE user_id = $1 ORDER BY issued_at', [u.id]);
    json(res, 200, { certificates: r.rows });
  });
  route('GET', /^\/api\/academy\/certificates\/([0-9a-f-]{36})\.pdf$/, async (req, res, m) => {
    const u = await requireUser(req);
    const r = await db.q('SELECT * FROM certificates WHERE id = $1 AND user_id = $2', [m[1], u.id]);
    if (!r.rowCount) throw new HttpError(404, 'Certificate not found.');
    const c = r.rows[0];
    const mod = modules.find((x) => x.id === c.ref_id);
    const pdf = renderCertificate({ name: u.name, title: c.title, subtitle: c.scope === 'academy' ? 'Completed every module and passed every final assessment of the AF Trading Academy.' : mod ? mod.summary : '',
      date: new Date(c.issued_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), code: c.code, score: c.score_pct });
    download(res, `AF-Academy-Certificate-${c.code}.pdf`, 'application/pdf', pdf);
  });
  // Anyone holding a certificate ID can check that it is genuine.
  route('GET', /^\/api\/certificates\/verify\/(AFJ-[0-9A-F]{10})$/, async (req, res, m) => {
    limit('verify:' + req.socket.remoteAddress, 60, 60 * 60 * 1000);
    const r = await db.q('SELECT c.title, c.issued_at, c.score_pct, u.name FROM certificates c JOIN users u ON u.id = c.user_id WHERE c.code = $1', [m[1]]);
    json(res, 200, r.rowCount ? { valid: true, ...r.rows[0] } : { valid: false });
  });

  return { sync, modules: () => modules };
};
