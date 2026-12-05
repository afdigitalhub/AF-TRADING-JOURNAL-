/* Trading Academy: progress dashboard, modules, lessons, quizzes, final assessments, certificates, notes. */
'use strict';
(function () {
  const { esc, icon, pct } = AF;
  let cache = null;
  const loadAcademy = async (force) => { if (!cache || force) cache = await AF.get('/api/academy'); return cache; };
  const md = (s) => AF.md(s);
  const progressOf = (a) => {
    const done = new Set(a.progress.lessons.filter((x) => x.completed_at).map((x) => x.lesson_id));
    const marks = new Set(a.progress.lessons.filter((x) => x.bookmarked).map((x) => x.lesson_id));
    const att = Object.fromEntries(a.progress.attempts.map((x) => [`${x.scope}:${x.ref_id}`, x]));
    const certs = Object.fromEntries(a.progress.certificates.map((c) => [`${c.scope}:${c.ref_id}`, c]));
    return { done, marks, att, certs };
  };

  function block(b) {
    switch (b.type) {
      case 'h': return `<h3>${esc(b.text)}</h3>`;
      case 'p': return `<p>${md(b.text)}</p>`;
      case 'list': return `<ul>${b.items.map((x) => `<li>${md(x)}</li>`).join('')}</ul>`;
      case 'steps': return `<ol>${b.items.map((x) => `<li>${md(x)}</li>`).join('')}</ol>`;
      case 'note': return `<div class="block note ${b.tone || ''}">${md(b.text)}</div>`;
      case 'example': return `<div class="block example"><b>${esc(b.title || 'Example')}</b>${md(b.text)}</div>`;
      case 'formula': return `<div class="block"><div class="formula">${esc(b.text)}</div>${b.explain ? `<p class="small muted" style="margin-top:8px">${md(b.explain)}</p>` : ''}</div>`;
      case 'table': return `<div class="block tbl-wrap"><table><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${md(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      case 'diagram': return `<figure>${window.AFDiagrams.render(b.name, b.opts)}${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>`;
      case 'exercise': return `<div class="block exercise"><b>${esc(b.title || 'Practice exercise')}</b>${md(b.text)}${b.answer ? `<details><summary>Show a worked answer</summary><p style="margin-top:8px">${md(b.answer)}</p></details>` : ''}</div>`;
      case 'strategy': {
        const ul = (a) => `<ul>${a.map((x) => `<li>${md(x)}</li>`).join('')}</ul>`;
        return `<div class="block"><p>${md(b.explanation)}</p>${b.diagram ? `<figure>${window.AFDiagrams.render(b.diagram, b.opts)}<figcaption>Example chart (illustration, not real price data)</figcaption></figure>` : ''}
          <div class="strat-grid"><div><h4>Conditions required</h4>${ul(b.conditions)}</div><div><h4>Entry rules</h4>${ul(b.entry)}</div><div><h4>Stop-loss logic</h4>${ul(b.stop)}</div><div><h4>Take-profit logic</h4>${ul(b.target)}</div>
          <div><h4>Invalidations</h4>${ul(b.invalidation)}</div><div><h4>Common mistakes</h4>${ul(b.mistakes)}</div></div>
          <div class="block exercise"><b>Practice exercise</b>${md(b.exercise)}</div>
          <div class="block note warn">No strategy guarantees profits. Test this on a demo account and record every trade before using real money.</div></div>`;
      }
      case 'calc': return `<div class="block card" data-calc="${b.kind}" style="font-size:14px"></div>`;
      default: return '';
    }
  }
  // Interactive calculators inside lessons. Uses the trader's own instrument settings when loaded.
  const DEF = [{ symbol: 'EURUSD', contract_size: 100000, tick_size: 0.00001, pip_size: 0.0001, digits: 5, quote_currency: 'USD', base_currency: 'EUR', min_lot: 0.01, lot_step: 0.01, max_lot: 200 },
    { symbol: 'XAUUSD', contract_size: 100, tick_size: 0.01, pip_size: 0.1, digits: 2, quote_currency: 'USD', base_currency: 'XAU', min_lot: 0.01, lot_step: 0.01, max_lot: 100 },
    { symbol: 'BTCUSD', contract_size: 1, tick_size: 0.01, pip_size: 1, digits: 2, quote_currency: 'USD', base_currency: 'BTC', min_lot: 0.01, lot_step: 0.01, max_lot: 50 }];
  function bindCalcs(root) {
    const insts = (AF.state.data && AF.state.data.instruments.filter((i) => ['EURUSD', 'XAUUSD', 'BTCUSD'].includes(i.symbol))) || [];
    const list = insts.length === 3 ? insts : DEF;
    const ex = { EURUSD: [1.1, 1.098, 1.104], XAUUSD: [2650, 2645, 2660], BTCUSD: [90000, 89500, 91000] };
    root.querySelectorAll('[data-calc]').forEach((box) => {
      const kind = box.dataset.calc;
      const num = (n, l, v) => `<label class="f"><span>${l}</span><input name="${n}" data-type="number" inputmode="decimal" value="${v}"></label>`;
      box.innerHTML = `<h4 style="margin-bottom:10px;color:var(--gold);letter-spacing:.08em;text-transform:uppercase;font-size:11.5px">Try it: ${kind === 'position' ? 'position-size calculator' : 'risk-to-reward calculator'}</h4>
        <form class="fgrid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))"><label class="f"><span>Instrument</span><select name="sym">${list.map((i) => `<option>${esc(i.symbol)}</option>`).join('')}</select></label>
        ${kind === 'position' ? num('balance', 'Balance (USD)', 10000) + num('risk', 'Risk %', 1) + num('entry', 'Entry', 1.1) + num('stop', 'Stop-loss', 1.098)
          : `<label class="f"><span>Direction</span><select name="direction"><option value="buy">Buy</option><option value="sell">Sell</option></select></label>` + num('entry', 'Entry', 1.1) + num('stop', 'Stop-loss', 1.098) + num('target', 'Take-profit', 1.104)}</form>
        <div class="calc-out" style="margin-top:12px"></div>`;
      const form = box.querySelector('form'), out = box.querySelector('.calc-out');
      const run = () => {
        const v = AF.formValues(form); const inst = list.find((i) => i.symbol === v.sym);
        if (kind === 'position') {
          const r = AFCalc.positionSize({ inst, balance: v.balance, riskPct: v.risk, entry: v.entry, stop: v.stop });
          out.innerHTML = r.error ? esc(r.error) : `Trade <b>${r.lots} lots</b> · money at risk <b>$${r.actualRisk.toFixed(2)}</b> · stop ${r.pips} pips (${esc(inst.symbol)} pip = ${Number(inst.pip_size)})<br><span class="tiny">${esc(r.formula)}</span>${r.warnings.map((w) => `<br><span class="neg tiny">${esc(w)}</span>`).join('')}`;
        } else {
          const r = AFCalc.riskReward(v);
          out.innerHTML = r.error ? esc(r.error) : `Reward-to-risk <b>1 : ${r.ratio.toFixed(2)}</b> · break-even win rate <b>${(r.breakevenWinRate * 100).toFixed(1)}%</b>${r.sideOk ? '' : '<br><span class="neg">Stop or target is on the wrong side for this direction.</span>'}<br><span class="tiny">${esc(r.formula)}</span>`;
        }
      };
      form.querySelector('[name=sym]').onchange = () => { const e = ex[form.elements.sym.value]; form.elements.entry.value = e[0]; form.elements.stop.value = e[1]; if (form.elements.target) form.elements.target.value = e[2]; run(); };
      form.oninput = run; form.onsubmit = (e) => e.preventDefault(); run();
    });
  }

  AF.pages.academy = {
    title: 'Trading Academy',
    needsData: false,
    async render(view, args) {
      const [kind, id] = args;
      if (kind === 'lesson') return lesson(view, id);
      if (kind === 'module') return moduleView(view, id);
      if (kind === 'exam') return exam(view, id);
      if (kind === 'notes') return notesView(view);
      const a = await loadAcademy(true);
      const pr = progressOf(a);
      const total = a.modules.reduce((s, m) => s + m.lessons.length, 0);
      const certified = a.modules.filter((m) => pr.certs[`module:${m.id}`]).length;
      const next = a.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, m }))).find((l) => !pr.done.has(l.id));
      const finalCert = pr.certs['academy:af-academy'];
      AF.setTop({ title: 'Trading Academy', sub: `${a.modules.length} modules · ${total} lessons · original course material`, actions: `<a class="btn" href="#academy/notes">${icon('bookmark')}<span class="act-label">Bookmarks & notes</span></a>` });
      view.innerHTML = `<div class="grid g-wide"><div class="card hl"><div class="row between"><div><div class="tiny gold" style="letter-spacing:.14em;text-transform:uppercase;font-weight:600">Your progress</div><h2 style="margin-top:6px">${pr.done.size ? `${Math.round(pr.done.size / total * 100)}% of the academy complete` : 'Start your learning path'}</h2></div>${finalCert ? `<a class="btn gold" href="/api/academy/certificates/${finalCert.id}.pdf">${icon('award')}Academy certificate</a>` : ''}</div>
          <div class="progress" style="margin:14px 0 10px"><i style="width:${pr.done.size / total * 100}%"></i></div>
          <div class="kpis" style="margin-top:14px">${AF.kpi('Lessons completed', `${pr.done.size} / ${total}`)}${AF.kpi('Modules certified', `${certified} / ${a.modules.length}`)}${AF.kpi('Quizzes passed', String(a.progress.attempts.filter((x) => x.scope === 'lesson' && x.passed).length))}${AF.kpi('Bookmarks', String(pr.marks.size))}</div>
          ${next ? `<div class="row" style="margin-top:16px"><a class="btn pri" style="white-space:normal;height:auto;min-height:38px;padding:9px 15px;text-align:left" href="#academy/lesson/${next.id}">${icon('play')}${pr.done.size ? 'Continue' : 'Start'}: ${esc(next.title)}</a><span class="muted small">Module ${next.m.number} · ${next.minutes} min</span></div>` : `<div style="margin-top:14px">${AF.notice('good', 'You have completed every lesson. Pass each final assessment to earn all certificates.')}</div>`}</div>
        <div class="card"><h3 style="margin-bottom:10px">How the academy works</h3><ul class="objectives">
          <li>${icon('check')}<span>Each lesson has objectives, teaching material, diagrams, examples and an exercise.</span></li><li>${icon('check')}<span>A short quiz closes each lesson. Pass it (70%) and the lesson is marked complete.</span></li>
          <li>${icon('check')}<span>Every module ends with a final assessment. Score 80% to earn the module certificate.</span></li><li>${icon('check')}<span>All 12 certificates earn the AF Trading Academy certificate.</span></li></ul>
          <p class="tiny faint" style="margin:12px 0 0">Educational content only — not financial advice. Smart-money concepts are taught as frameworks for reading charts, not as proven explanations of what institutions do.</p></div></div>
        <div class="section-title"><h2>Modules</h2></div>
        <div class="grid g3">${a.modules.map((m) => { const dn = m.lessons.filter((l) => pr.done.has(l.id)).length; const cert = pr.certs[`module:${m.id}`]; const ex = pr.att[`module:${m.id}`];
          return `<a class="card module-card ${cert ? 'done' : ''}" href="#academy/module/${m.id}" style="color:inherit"><div class="row nowrap" style="gap:12px"><div class="no">${cert ? icon('award') : String(m.number).padStart(2, '0')}</div><div style="min-width:0"><h3>${esc(m.title)}</h3><div class="muted small">${m.lessons.length} lessons · ${m.lessons.reduce((s, l) => s + l.minutes, 0)} min</div></div></div>
            <p class="muted small" style="margin:0">${esc(m.summary)}</p><div style="margin-top:auto"><div class="meter"><span>${dn} / ${m.lessons.length} lessons</span><b>${cert ? '<span class="gold">Certified</span>' : ex ? `Best exam ${Math.round(ex.best * 100)}%` : ''}</b></div><div class="progress ${cert ? 'gold' : ''}"><i style="width:${dn / m.lessons.length * 100}%"></i></div></div></a>`; }).join('')}</div>`;
    },
  };

  async function moduleView(view, id) {
    const a = await loadAcademy(true);
    const m = a.modules.find((x) => x.id === id); if (!m) throw new Error('Module not found.');
    const pr = progressOf(a);
    const cert = pr.certs[`module:${m.id}`], ex = pr.att[`module:${m.id}`];
    const paths = [...new Set(m.lessons.map((l) => l.path).filter(Boolean))];
    const lessonLi = (l, i) => { const q = pr.att[`lesson:${l.id}`]; return `<a class="li click" href="#academy/lesson/${l.id}" style="color:inherit"><span class="${pr.done.has(l.id) ? 'gold' : 'faint'}">${pr.done.has(l.id) ? icon('check') : `<b style="display:inline-block;width:18px;text-align:center">${i + 1}</b>`}</span><div class="grow"><b>${esc(l.title)}</b><small>${l.minutes} min${l.quiz ? ` · quiz${q ? ` best ${Math.round(q.best * 100)}%` : ''}` : ''}</small></div>${pr.marks.has(l.id) ? `<span class="gold">${icon('bookmark')}</span>` : ''}${icon('right')}</a>`; };
    AF.setTop({ title: `Module ${m.number}: ${m.title}`, sub: `${m.lessons.length} lessons`, actions: `<a class="btn ghost" href="#academy">${icon('left')}<span class="act-label">Academy</span></a>` });
    view.innerHTML = `<div class="grid g-wide"><div class="card"><p class="muted">${esc(m.summary)}</p>
        ${paths.length ? paths.map((p) => `<h3 style="margin:18px 0 6px">${esc(p)}</h3><div class="list">${m.lessons.map((l, i) => (l.path === p ? lessonLi(l, i) : '')).join('')}</div>`).join('') + (m.lessons.some((l) => !l.path) ? `<div class="list">${m.lessons.map((l, i) => (!l.path ? lessonLi(l, i) : '')).join('')}</div>` : '') : `<div class="list">${m.lessons.map(lessonLi).join('')}</div>`}</div>
      <div class="stack"><div class="card ${cert ? 'cert' : ''}"><h3 style="margin-bottom:8px">Final assessment</h3><p class="muted small">${Math.min(12, m.examQuestions)} questions drawn from the whole module. Score ${Math.round(a.pass.exam * 100)}% or more to earn the certificate. Explanations are shown after you submit.</p>
          ${ex ? `<div class="meter"><span>Best score</span><b>${Math.round(ex.best * 100)}% · ${ex.attempts} attempt${ex.attempts > 1 ? 's' : ''}</b></div>` : ''}
          <div class="row" style="margin-top:12px"><a class="btn ${cert ? '' : 'pri'}" href="#academy/exam/${m.id}">${icon('award')}${ex ? 'Retake assessment' : 'Take the assessment'}</a>${cert ? `<a class="btn gold" href="/api/academy/certificates/${cert.id}.pdf">${icon('download')}Certificate</a>` : ''}</div>
          ${m.lessons.some((l) => !pr.done.has(l.id)) && !cert ? '<p class="tiny faint" style="margin:10px 0 0">Tip: finish the lessons first — the assessment covers all of them.</p>' : ''}</div></div></div>`;
  }

  async function lesson(view, id) {
    const r = await AF.get('/api/academy/lessons/' + id);
    const l = r.lesson, p = r.progress;
    AF.setTop({ title: l.title, sub: `Module ${r.module.number}: ${esc(r.module.title)} · lesson ${r.index + 1} of ${r.module.lessons} · ${l.minutes} min`, actions: `<button class="btn icon ${p.bookmarked ? 'gold' : ''}" id="bm" aria-label="Bookmark" title="Bookmark">${icon('bookmark')}</button>` });
    view.innerHTML = `<div class="row" style="margin-bottom:14px"><a class="btn sm ghost" href="#academy/module/${r.module.id}">${icon('left')}Module ${r.module.number}</a>${l.path ? `<span class="chip pur">${esc(l.path)}</span>` : ''}${p.completed_at ? '<span class="chip gold">Completed</span>' : ''}</div>
      <div class="grid g-wide"><article class="lesson-body">
        ${l.objectives.length ? `<div class="card" style="margin-bottom:22px"><h4 style="margin-bottom:10px;color:var(--gold);letter-spacing:.08em;text-transform:uppercase;font-size:11.5px">Learning objectives</h4><ul class="objectives">${l.objectives.map((o) => `<li>${icon('target')}<span>${md(o)}</span></li>`).join('')}</ul></div>` : ''}
        ${l.blocks.map(block).join('')}
        ${r.quiz.length ? `<h3 id="quiz">Knowledge check</h3><form class="quiz" id="qz">${r.quiz.map((q, i) => `<div class="q" data-q="${q.id}"><b>${i + 1}. ${esc(q.q)}</b>${q.options.map((o, k) => `<label class="opt"><input type="radio" name="${q.id}" value="${k}"><span>${esc(o)}</span></label>`).join('')}</div>`).join('')}
          <div class="row"><button class="btn pri">${icon('check')}Check my answers</button>${r.bestQuiz ? `<span class="muted small">Best so far: ${r.bestQuiz.score}/${r.bestQuiz.total}</span>` : ''}</div><div id="qres" style="margin-top:12px"></div></form>` : ''}
        <div class="row between" style="margin-top:28px;border-top:1px solid var(--line2);padding-top:18px">
          ${r.prev ? `<a class="btn" href="#academy/lesson/${r.prev.id}">${icon('left')}<span class="act-label">Previous</span></a>` : '<span></span>'}
          <button class="btn ${p.completed_at ? '' : 'gold'}" id="done">${icon('check')}${p.completed_at ? 'Mark as not complete' : 'Mark lesson complete'}</button>
          ${r.next ? `<a class="btn pri" href="#academy/lesson/${r.next.id}"><span class="act-label">Next</span>${icon('right')}</a>` : '<span></span>'}</div>
      </article>
      <aside><div class="card sticky-side"><h3 style="margin-bottom:8px">My notes</h3><textarea id="notes" rows="10" placeholder="Write what you want to remember from this lesson…">${esc(p.notes || '')}</textarea><div class="tiny faint" id="nst" style="margin-top:6px">Saved automatically</div></div></aside></div>`;
    document.getElementById('bm').onclick = async (e) => { const b = e.currentTarget; p.bookmarked = !p.bookmarked; await AF.put(`/api/academy/lessons/${l.id}/bookmark`, { bookmarked: p.bookmarked }); b.classList.toggle('gold', p.bookmarked); AF.toast(p.bookmarked ? 'Bookmarked' : 'Bookmark removed'); };
    view.querySelector('#done').onclick = (e) => AF.busy(e.currentTarget, async () => { await AF.post(`/api/academy/lessons/${l.id}/complete`, { done: !p.completed_at }); AF.toast(p.completed_at ? 'Marked not complete' : 'Lesson complete', 'good'); AF.refreshPromo(); if (!p.completed_at && r.next) location.hash = 'academy/lesson/' + r.next.id; else lesson(view, id); });
    let nt; const ta = view.querySelector('#notes'), st = view.querySelector('#nst');
    ta.oninput = () => { st.textContent = 'Saving…'; clearTimeout(nt); nt = setTimeout(async () => { try { await AF.put(`/api/academy/lessons/${l.id}/notes`, { notes: ta.value }); st.textContent = 'Saved'; } catch (er) { st.textContent = er.message; } }, 700); };
    AF.cleanup.push(() => clearTimeout(nt));
    bindCalcs(view);
    const qz = view.querySelector('#qz');
    if (qz) qz.onsubmit = (e) => { e.preventDefault(); grade(qz, `/api/academy/lessons/${l.id}/quiz`, r.quiz, view.querySelector('#qres'), (res) => res.passed ? AF.notice('good', `<b>${res.score} / ${res.total} — passed.</b> This lesson is now marked complete.${r.next ? ` <a href="#academy/lesson/${r.next.id}">Next lesson →</a>` : ''}`) : AF.notice('warn', `<b>${res.score} / ${res.total}.</b> Read the explanations, review the lesson and try again.`)); };
  }

  async function grade(form, url, qs, out, msg) {
    const answers = {};
    for (const q of qs) { const c = form.querySelector(`input[name="${q.id}"]:checked`); if (c) answers[q.id] = Number(c.value); }
    if (Object.keys(answers).length < qs.length) return AF.toast('Please answer every question.', 'bad');
    const btn = form.querySelector('button.pri');
    await AF.busy(btn, async () => {
      const res = await AF.post(url, { answers });
      for (const x of res.results) {
        const box = form.querySelector(`[data-q="${x.id}"]`); if (!box) continue;
        box.querySelectorAll('.opt').forEach((o, k) => { o.classList.remove('right', 'wrong'); if (k === x.correct) o.classList.add('right'); else if (k === x.given) o.classList.add('wrong'); });
        let why = box.querySelector('.why'); if (!why) { why = document.createElement('div'); why.className = 'why'; box.appendChild(why); }
        why.innerHTML = `${x.ok ? '<b class="pos">Correct.</b>' : '<b class="neg">Not quite.</b>'} ${md(x.explanation)}`;
      }
      out.innerHTML = msg(res);
      cache = null; AF.refreshPromo();
      return res;
    });
  }

  async function exam(view, id) {
    const r = await AF.get(`/api/academy/modules/${id}/exam`);
    AF.setTop({ title: `Final assessment · Module ${r.module.number}`, sub: `${esc(r.module.title)} · ${r.questions.length} questions · pass mark ${Math.round(r.passMark * 100)}%`, actions: `<a class="btn ghost" href="#academy/module/${id}">${icon('left')}<span class="act-label">Module</span></a>` });
    view.innerHTML = `<div class="lesson-body" style="max-width:820px">${AF.notice('info', 'Answer every question, then submit. You will see your score and an explanation for each answer. You can retake the assessment as often as you like — each attempt draws a fresh set of questions.')}
      <form class="quiz" id="ex" style="margin-top:18px">${r.questions.map((q, i) => `<div class="q" data-q="${q.id}"><b>${i + 1}. ${esc(q.q)}</b>${q.options.map((o, k) => `<label class="opt"><input type="radio" name="${q.id}" value="${k}"><span>${esc(o)}</span></label>`).join('')}</div>`).join('')}
      <div class="row"><button class="btn pri">${icon('award')}Submit assessment</button></div><div id="xres" style="margin-top:14px"></div></form></div>`;
    const f = view.querySelector('#ex');
    f.onsubmit = (e) => { e.preventDefault(); grade(f, `/api/academy/modules/${id}/exam`, r.questions, view.querySelector('#xres'), (res) => (res.passed ? `<div class="cert"><h3 class="gold">${icon('award')} Passed — ${Math.round(res.score / res.total * 100)}%</h3><p class="muted" style="margin:8px 0 12px">Your certificate for Module ${r.module.number} is ready. ID ${esc(res.certificate.code)}.</p><a class="btn gold" href="/api/academy/certificates/${res.certificate.id}.pdf">${icon('download')}Download certificate</a> <a class="btn" href="#academy">Back to academy</a></div>`
      : AF.notice('warn', `<b>${res.score} / ${res.total} (${Math.round(res.score / res.total * 100)}%).</b> You need ${Math.round(r.passMark * 100)}%. Review the explanations below and the lessons, then try again. <a href="#academy/exam/${id}" data-act="reload">New attempt</a>`))); };
  }

  async function notesView(view) {
    const r = await AF.get('/api/academy/notes');
    AF.setTop({ title: 'Bookmarks & notes', sub: 'Lessons you saved and what you wrote', actions: `<a class="btn ghost" href="#academy">${icon('left')}<span class="act-label">Academy</span></a>` });
    view.innerHTML = r.items.length ? `<div class="stack">${r.items.map((x) => `<a class="card" href="#academy/lesson/${x.lesson_id}" style="display:block;color:inherit"><div class="row between"><div><b>${esc(x.title)}</b><div class="muted small">Module ${x.module}: ${esc(x.moduleTitle)}</div></div><div class="row nowrap">${x.bookmarked ? `<span class="gold">${icon('bookmark')}</span>` : ''}${x.completed_at ? '<span class="chip gold">Completed</span>' : ''}</div></div>${x.notes ? `<div class="prose small" style="margin-top:10px">${esc(x.notes)}</div>` : ''}</a>`).join('')}</div>`
      : `<div class="card">${AF.empty('bookmark', 'Nothing saved yet', 'Bookmark lessons and write notes as you study — they will be collected here.', '<a class="btn pri" href="#academy">Go to the academy</a>')}</div>`;
  }
})();
