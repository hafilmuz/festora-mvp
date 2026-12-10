/* =====================================================================
   Judging Panel — frontend MVP (HTML + CSS + vanilla JS)
   Sections:
     1. Utilities
     2. Store            localStorage wrapper
     3. AdminData        mock programme list from the Admin Panel (NO student data)
     4. GreenRoom        READ-ONLY adapter over the Green Room's records (status + code letters only)
        Shared           the shared `evaluation` status stored in the Green Room programme record
        Judge            the judge's own data (marks, timestamps, history)
     5. Seed             demo data (only fills gaps; never overwrites Green Room records)
     6. MarkRules + Backend (simulated server: every rule is validated here, not just in the UI)
     7. Model            dashboard view-models + statistics
     8. UI helpers, Views, Marking page, App (router + events)

   Shared records (same keys the Green Room Panel uses):
     fest.greenroom.v1.programme.<pid>  → { status, students{…}, evaluation: 'not_started'|'open'|'closed', … }
   Judging-only records:
     fest.judging.v1.eval.<pid>         → { marks{code:number}, openedAt, closedAt, needsReclose, history[] }
   Privacy: this file only ever extracts code letters from the Green Room record. Student ids, names,
   chest numbers and teams are never read into the UI.
   ===================================================================== */
'use strict';

/* ---------- 1. Utilities ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fmtDateTime = ts => ts ? new Date(ts).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const delay = ms => new Promise(r => setTimeout(r, ms));
const codeOrder = (a, b) => a.length - b.length || a.localeCompare(b); // A…Z, AA, AB…

/* ---------- 2. Store ---------- */
const GR_PREFIX = 'fest.greenroom.v1.', JD_PREFIX = 'fest.judging.v1.';
const Store = (() => {
  const mem = {}; // fallback when localStorage is blocked
  return {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return mem[k] ? JSON.parse(mem[k]) : null; } },
    set(k, v) { const j = JSON.stringify(v); try { localStorage.setItem(k, j); } catch { mem[k] = j; } },
    clear(prefix) {
      try { Object.keys(localStorage).filter(k => k.startsWith(prefix)).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ }
      Object.keys(mem).filter(k => k.startsWith(prefix)).forEach(k => delete mem[k]);
    }
  };
})();

/* ---------- 3. Admin Panel data (mock) ----------
   Programmes only. `assigned` is a head-count; no names or chest numbers exist in this panel. */
const AdminData = (() => {
  const ALL = 'all';
  const categories = [{ id: 'c1', name: 'Senior' }, { id: 'c2', name: 'Junior' }, { id: 'c3', name: 'Sub Junior' }];
  const programmes = [
    { id: 'p1', name: 'Light Music', catId: 'c1', stage: 'on', type: 'individual', assigned: 8 },
    { id: 'p2', name: 'Mappila Pattu', catId: 'c2', stage: 'on', type: 'individual', assigned: 8 },
    { id: 'p3', name: 'Qirath', catId: 'c3', stage: 'on', type: 'individual', assigned: 8 },
    { id: 'p4', name: 'Speech (Malayalam)', catId: 'c1', stage: 'on', type: 'individual', assigned: 5 },
    { id: 'p5', name: 'Group Song', catId: ALL, stage: 'on', type: 'group', assigned: 1 },
    { id: 'p6', name: 'Essay Writing', catId: 'c2', stage: 'off', type: 'individual', assigned: 5 },
    { id: 'p7', name: 'Calligraphy', catId: 'c1', stage: 'off', type: 'individual', assigned: 4 },
    { id: 'p8', name: 'Quiz', catId: ALL, stage: 'off', type: 'group', assigned: 1 },
    { id: 'p9', name: 'Poster Design', catId: 'c3', stage: 'off', type: 'individual', assigned: 3 },
    { id: 'p10', name: 'Duff Muttu', catId: 'c2', stage: 'on', type: 'group', assigned: 1 }
  ];
  return {
    programmes: () => programmes,
    programme: id => programmes.find(p => p.id === id) || null,
    catName: id => id === ALL ? 'All' : (categories.find(c => c.id === id)?.name ?? '—'),
    categoryIds: () => [...categories.map(c => c.id), ALL],
    typeLabel: t => t === 'group' ? 'Group' : 'Individual',
    stageLabel: s => s === 'on' ? 'On-stage' : 'Off-stage'
  };
})();

/* ---------- 4. Shared records ---------- */
const GR_KEY = pid => GR_PREFIX + 'programme.' + pid;
const JD_KEY = pid => JD_PREFIX + 'eval.' + pid;

/* Green Room (read-only). Returns programme status and code letters — nothing about students. */
const GreenRoom = {
  record: pid => Store.get(GR_KEY(pid)),
  status(pid) { return this.record(pid)?.status || 'not_started'; }, // not_started | in_progress | completed
  codes(pid) {
    const r = this.record(pid);
    if (!r || !r.students) return [];
    return Object.values(r.students).map(s => s && s.code).filter(Boolean).sort(codeOrder);
  }
};
/* Evaluation status — one value, stored in the Green Room programme record so both panels agree. */
const Shared = {
  status: pid => GreenRoom.record(pid)?.evaluation || 'not_started', // not_started | open | closed
  set(pid, value) {
    const r = GreenRoom.record(pid); if (!r) return false;
    r.evaluation = value; Store.set(GR_KEY(pid), r); return true; // only this field changes
  }
};
/* The judge's own data */
const Judge = {
  get(pid) {
    const s = Store.get(JD_KEY(pid)) || {};
    return { marks: s.marks || {}, openedAt: s.openedAt || null, closedAt: s.closedAt || null, savedAt: s.savedAt || null, needsReclose: !!s.needsReclose, history: s.history || [] };
  },
  save: (pid, d) => Store.set(JD_KEY(pid), d)
};

/* ---------- 5. Demo seed ---------- */
const Seed = {
  run() {
    if (Store.get(JD_PREFIX + 'seeded')) return;
    const now = Date.now(), H = 3600e3;
    // entries: [studentId, code|null, reported=true]. Records are written ONLY where the Green Room has none.
    const gr = (status, ev, entries, completedAt = null) => ({
      status, swaps: [], completedAt, reopenCount: 0, evaluation: ev,
      students: Object.fromEntries(entries.map(([sid, code, rep = true]) => [sid, { reported: rep, code: code || null, pending: null }]))
    });
    const demo = [
      { id: 'p1', rec: gr('in_progress', 'not_started', [['s101', 'C'], ['s103', 'A'], ['s102'], ['s104'], ['s105', null, false]]) },
      { id: 'p2', rec: gr('completed', 'not_started', [['s201', 'D'], ['s202', 'A'], ['s203', 'F'], ['s204', 'B'], ['s205', 'C'], ['s206', 'E'], ['s207', null, false], ['s208', null, false]], now - 5 * H) },
      { id: 'p3', rec: gr('completed', 'closed', [['s301', 'B'], ['s302', 'A'], ['s303', 'C'], ['s304', 'D'], ['s305', 'E'], ['s306', null, false]], now - 9 * H),
        jd: { marks: { A: 88, B: 76.5, C: 91, D: 69, E: 82 }, openedAt: now - 7 * H, closedAt: now - 1.5 * H, history: [{ type: 'closed', ts: now - 1.5 * H }] } },
      { id: 'p4', rec: gr('completed', 'open', [['s103', 'C'], ['s105', 'A'], ['s109', 'D'], ['s110', 'B'], ['s111', 'E']], now - 4 * H),
        jd: { marks: { A: 84, B: 72, C: 90 }, openedAt: now - 2 * H, savedAt: now - 0.5 * H, history: [] } },
      { id: 'p5', rec: gr('completed', 'not_started', [['s202', 'A']], now - 3 * H) },
      { id: 'p7', rec: gr('completed', 'not_started', [['s101', 'B'], ['s104', 'A'], ['s108', 'C'], ['s112', null, false]], now - 3 * H) },
      { id: 'p8', rec: gr('in_progress', 'not_started', [['s107']]) },
      { id: 'p9', rec: gr('completed', 'closed', [['s302', 'A'], ['s304', 'C'], ['s306', 'B']], now - 12 * H),
        jd: { marks: { A: 74, B: 81, C: 79.5 }, openedAt: now - 10 * H, closedAt: now - 3 * H, history: [{ type: 'closed', ts: now - 9 * H }, { type: 'reopened', ts: now - 5 * H }, { type: 'closed', ts: now - 3 * H }] } }
    ];
    demo.forEach(d => {
      if (Store.get(GR_KEY(d.id))) return;
      Store.set(GR_KEY(d.id), d.rec);
      if (d.jd) Judge.save(d.id, { needsReclose: false, savedAt: null, ...d.jd });
    });
    Store.set(JD_PREFIX + 'seeded', true);
  }
};

/* ---------- 6. Mark rules + simulated backend ---------- */
const MarkRules = {
  min: 0, max: 100,
  // → { blank:true } | { value:Number } | { error:String }
  parse(raw) {
    const t = String(raw ?? '').trim().replace(',', '.');
    if (t === '') return { blank: true };
    if (/^-\d/.test(t)) return { error: 'Marks must be between 0 and 100.' };
    if (!/^\d+(\.\d+)?$/.test(t)) return { error: 'Enter a number, for example 85 or 72.5.' };
    const n = Number(t);
    if (n < this.min || n > this.max) return { error: 'Marks must be between 0 and 100.' };
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return { error: 'Use at most two decimal places.' };
    return { value: n };
  },
  format: n => n === undefined || n === null ? '' : String(n)
};

/* !! PLACEHOLDER ONLY — NOT SECURE !!
   The real password lives on the server. This stand-in compares a hash so the plain text is not written
   in the source, but anything in frontend code can be read and defeated. Replace with an API call. */
const PasswordCheck = {
  hash(str, seed = 0) { // cyrb53
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  },
  verify(pw) { return this.hash(String(pw)) === 6910875583375828; }
};

/* Simulated server. The UI only calls these; each re-checks everything itself. */
const Backend = {
  context(pid) {
    const p = AdminData.programme(pid);
    if (!p) return { error: 'Programme not found.' };
    if (GreenRoom.status(pid) !== 'completed') return { error: 'The Green Room has not finished this programme yet.' };
    return { p, codes: GreenRoom.codes(pid), ev: Shared.status(pid) };
  },
  startEvaluation(pid) {
    const c = this.context(pid); if (c.error) return c;
    if (c.ev === 'not_started') { Shared.set(pid, 'open'); const d = Judge.get(pid); d.openedAt = Date.now(); Judge.save(pid, d); }
    return { ok: true };
  },
  validate(codes, raw) {
    const marks = {}, errors = {};
    codes.forEach(code => { const r = MarkRules.parse(raw?.[code]); if (r.error) errors[code] = r.error; else if (!r.blank) marks[code] = r.value; });
    return { marks, errors };
  },
  saveMarks(pid, raw) {
    const c = this.context(pid); if (c.error) return c;
    if (c.ev !== 'open') return { error: 'Marks are locked. Use Edit Marks and the authorised password to change them.' };
    const v = this.validate(c.codes, raw);
    if (Object.keys(v.errors).length) return { error: 'Some marks are not valid.', errors: v.errors };
    const d = Judge.get(pid); d.marks = v.marks; d.savedAt = Date.now(); Judge.save(pid, d);
    return { ok: true, entered: Object.keys(v.marks).length, total: c.codes.length };
  },
  closeEvaluation(pid, raw) {
    const c = this.context(pid); if (c.error) return c;
    if (c.ev !== 'open') return { error: 'This evaluation is not open.' };
    if (!c.codes.length) return { error: 'No code letters were allocated, so there is nothing to evaluate.' };
    const v = this.validate(c.codes, raw);
    const missing = c.codes.filter(code => v.marks[code] === undefined && !v.errors[code]);
    if (Object.keys(v.errors).length || missing.length) return { error: 'Every code letter needs a valid mark before the evaluation can be closed.', errors: v.errors, missing };
    const d = Judge.get(pid), ts = Date.now();
    d.marks = v.marks; d.savedAt = ts; d.closedAt = ts; d.needsReclose = false; d.history.push({ type: 'closed', ts });
    Judge.save(pid, d);
    Shared.set(pid, 'closed'); // from here the Green Room refuses to reopen this programme
    return { ok: true };
  },
  async reopenEvaluation(pid, password) {
    await delay(300);
    if (Shared.status(pid) !== 'closed') return { error: 'Only a closed evaluation can be reopened for editing.' };
    if (!PasswordCheck.verify(password)) return { error: 'Incorrect password. The evaluation was not reopened.', code: 'BAD_PASSWORD' };
    const d = Judge.get(pid); d.needsReclose = true; d.history.push({ type: 'reopened', ts: Date.now() });
    Judge.save(pid, d); Shared.set(pid, 'open');
    return { ok: true };
  }
};

/* ---------- 7. Model ---------- */
const EVAL_TEXT = { awaiting: 'Awaiting Green Room Completion', ready: 'Ready for Evaluation', progress: 'Evaluation In Progress', closed: 'Evaluation Closed' };
const GR_TEXT = { not_started: 'Not Started', in_progress: 'In Progress', completed: 'Completed' };
const Model = {
  view(p) {
    const gr = GreenRoom.status(p.id), ev = Shared.status(p.id), codes = GreenRoom.codes(p.id);
    const key = ev === 'closed' ? 'closed' : gr !== 'completed' ? 'awaiting' : ev === 'open' ? 'progress' : 'ready';
    const marks = ev === 'not_started' ? {} : Judge.get(p.id).marks;
    const marked = codes.filter(c => marks[c] !== undefined).length;
    return { p, gr, ev, codes, key, marks, marked };
  },
  all: () => AdminData.programmes().map(p => Model.view(p)),
  stats() {
    const v = this.all(), n = k => v.filter(x => x.key === k).length;
    return { total: v.length, awaiting: n('awaiting'), ready: n('ready'), progress: n('progress'), closed: n('closed'),
      evaluated: v.filter(x => x.key === 'closed').reduce((s, x) => s + x.marked, 0) };
  }
};

/* ---------- 8. UI helpers ---------- */
const Toast = {
  show(msg, type = 'ok') {
    const el = document.createElement('div');
    el.className = 'toast ' + (type === 'error' ? 'error' : ''); el.textContent = msg;
    $('#toast-root').appendChild(el); setTimeout(() => el.remove(), 3800);
  }
};
const Modal = {
  open(title, body, { footer = '' } = {}) {
    $('#modal-root').innerHTML = `<div class="overlay" data-overlay><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="m-head"><h3>${esc(title)}</h3><button class="x" data-action="close-modal" aria-label="Close">×</button></div>
      <div class="m-body">${body}</div>${footer ? `<div class="m-foot">${footer}</div>` : ''}</div></div>`;
  },
  close() { $('#modal-root').innerHTML = ''; }
};
const confirmModal = (title, message, label, onOk, danger = false) => {
  Modal.open(title, `<p>${message}</p>`, { footer: `<button class="btn" data-action="close-modal">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" id="confirm-ok">${esc(label)}</button>` });
  $('#confirm-ok').addEventListener('click', () => { Modal.close(); onOk(); });
};
const statusPill = k => `<span class="status ${k}">${EVAL_TEXT[k]}</span>`;
const progBadges = p => `<div class="badges"><span class="badge">${esc(AdminData.catName(p.catId))}</span><span class="badge ${p.type === 'group' ? 'violet' : ''}">${AdminData.typeLabel(p.type)}</span><span class="badge ${p.stage === 'on' ? 'green' : 'blue'}">${AdminData.stageLabel(p.stage)}</span></div>`;
const tile = (l, v, id = '', cls = '') => `<div class="stat"><div class="label">${l}</div><div class="value ${cls}" ${id ? `id="${id}"` : ''}>${v}</div></div>`;
const notFound = () => `<div class="empty"><b>Programme not found</b><p><a href="#/">Back to programmes</a></p></div>`;

/* ---------- Dashboard ---------- */
const ui = { query: '', cat: '', status: '' };
const Dashboard = {
  stats() {
    const s = Model.stats();
    return tile('Total programmes', s.total) + tile('Awaiting Green Room', s.awaiting) + tile('Ready for evaluation', s.ready) +
      tile('Evaluations in progress', s.progress) + tile('Evaluations closed', s.closed) + tile('Code letters evaluated', s.evaluated);
  },
  actions(v) {
    const id = v.p.id;
    if (v.key === 'awaiting') return `<button class="btn primary" disabled title="Available after the Green Room finishes this programme">Enter Marks</button>`;
    if (v.key === 'ready') return `<button class="btn primary" data-action="evaluate" data-id="${id}">Enter Marks</button>`;
    if (v.key === 'progress') return `<button class="btn primary" data-action="evaluate" data-id="${id}">Continue Evaluation</button>`;
    return `<button class="btn" data-action="results" data-id="${id}">View Results</button><button class="btn" data-action="edit-marks" data-id="${id}">Edit Marks</button>`;
  },
  card(v) {
    const { p } = v;
    const judging = v.ev === 'closed' ? 'Closed' : v.ev === 'open' ? (v.gr === 'completed' ? 'In progress' : 'Paused') : 'Not started';
    return `<article class="p-card">
      <div class="p-top"><div><div class="p-name">${esc(p.name)}</div>${progBadges(p)}</div>${statusPill(v.key)}</div>
      <div class="p-nums">
        <div class="p-num"><b>${p.assigned}</b><span>Assigned students</span></div>
        <div class="p-num"><b>${v.codes.length}</b><span>Code letters</span></div>
        <div class="p-num"><b>${v.marked}/${v.codes.length}</b><span>Marks entered</span></div>
      </div>
      <div class="p-lines"><div><span>Green Room</span><span>${GR_TEXT[v.gr]}</span></div><div><span>Judging evaluation</span><span>${judging}</span></div></div>
      ${v.key === 'awaiting' ? `<p class="note">${v.ev === 'open' ? 'The Green Room has reopened this programme. Marks are kept and resume once it is finished again.' : 'Marking opens once the Green Room finishes this programme.'}</p>` : ''}
      <div class="p-actions">${this.actions(v)}</div></article>`;
  },
  list() {
    const q = ui.query.trim().toLowerCase();
    const list = Model.all().filter(v => (!q || v.p.name.toLowerCase().includes(q)) && (!ui.cat || v.p.catId === ui.cat) && (!ui.status || v.key === ui.status));
    return list.length ? `<div class="grid">${list.map(v => this.card(v)).join('')}</div>` : `<div class="empty"><b>No programmes match</b><p>Try a different search or filter.</p></div>`;
  },
  render() {
    const chip = (v, l) => `<button class="chip-btn ${ui.status === v ? 'active' : ''}" data-action="filter-status" data-v="${v}">${l}</button>`;
    return `<div class="page-head"><h1>Programmes</h1><p class="muted">Enter marks using the code letters from the Green Room. Student names are never shown here.</p></div>
      <div class="stats" id="stats">${this.stats()}</div>
      <div class="toolbar"><input class="input" type="search" placeholder="Search programmes…" data-input="query" value="${esc(ui.query)}" aria-label="Search programmes">
        <select class="select" data-select="cat" aria-label="Filter by category"><option value="">All categories</option>${AdminData.categoryIds().map(c => `<option value="${c}" ${ui.cat === c ? 'selected' : ''}>${esc(AdminData.catName(c))}</option>`).join('')}</select></div>
      <div class="chips">${chip('', 'All')}${chip('awaiting', 'Awaiting Green Room')}${chip('ready', 'Ready')}${chip('progress', 'In progress')}${chip('closed', 'Closed')}</div>
      <div id="p-list">${this.list()}</div>`;
  }
};

/* ---------- Marking page ---------- */
const Eval = {
  current: null, // { pid, dirty, saved:{code:rawString} }
  raw() { return $$('.mark-input').reduce((o, i) => (o[i.dataset.code] = i.value, o), {}); },
  render(pid) {
    const v = Model.view(AdminData.programme(pid)), d = Judge.get(pid);
    const saved = {}; v.codes.forEach(c => { if (v.marks[c] !== undefined) saved[c] = MarkRules.format(v.marks[c]); });
    this.current = { pid, dirty: false, saved };
    const rows = v.codes.map(c => `<tr class="row ${saved[c] !== undefined ? 'valid' : ''}" data-row="${esc(c)}">
        <th scope="row"><span class="code-tile">${esc(c)}</span></th>
        <td><div class="mark-field"><input class="mark-input" id="m-${esc(c)}" data-code="${esc(c)}" type="text" inputmode="decimal" autocomplete="off" value="${esc(saved[c] ?? '')}" aria-label="Mark for code letter ${esc(c)}, out of 100" aria-describedby="e-${esc(c)}"><span class="suffix">/ 100</span></div>
        <div class="row-err" id="e-${esc(c)}" role="alert"></div></td></tr>`).join('');
    const body = v.codes.length
      ? `<form class="sheet" id="sheet" novalidate><table class="sheet-table"><thead><tr><th scope="col">Code letter</th><th scope="col">Mark (out of 100)</th></tr></thead><tbody>${rows}</tbody></table></form>
         <div class="action-bar"><span class="save-state" id="save-state">${d.savedAt ? 'Last saved ' + fmtDateTime(d.savedAt) : 'Nothing saved yet'}</span>
           <button class="btn" data-action="save-marks">Save Marks</button><button class="btn primary" data-action="close-eval">Close Evaluation</button></div>`
      : `<div class="empty"><b>No code letters were allocated</b><p>The Green Room finished this programme without any reported students, so there is nothing to mark.</p></div>`;
    return `<button class="btn ghost sm back" data-action="back">← All programmes</button>
      <section class="d-head"><div class="d-title"><div><h1>${esc(v.p.name)}</h1>${progBadges(v.p)}</div>${statusPill(v.key)}</div>
        <div class="stats">${tile('Code letters', v.codes.length)}${tile('Marks entered', v.marked, 'c-entered')}${tile('Marks remaining', v.codes.length - v.marked, 'c-remaining')}</div></section>
      ${d.needsReclose ? `<div class="banner warn"><b>Reopened for editing.</b> Correct the marks, save, then close the evaluation again.</div>` : ''}
      ${body}`;
  },
  mount() { // after render
    const first = $('.mark-input'); if (first && !first.value) first.focus();
    this.update();
  },
  update() { // live feedback on every keystroke
    if (!this.current) return;
    let entered = 0, dirty = false;
    $$('.mark-input').forEach(i => {
      const code = i.dataset.code, r = MarkRules.parse(i.value), row = i.closest('.row'), err = $('#e-' + code);
      row.classList.remove('missing');
      row.classList.toggle('valid', r.value !== undefined); row.classList.toggle('invalid', !!r.error);
      err.textContent = r.error || ''; i.setAttribute('aria-invalid', r.error ? 'true' : 'false');
      if (r.value !== undefined) entered++;
      if (i.value.trim() !== (this.current.saved[code] ?? '')) dirty = true;
    });
    this.current.dirty = dirty;
    const total = $$('.mark-input').length;
    if ($('#c-entered')) { $('#c-entered').textContent = entered; $('#c-remaining').textContent = total - entered; }
    const s = $('#save-state'); if (s) { s.classList.toggle('dirty', dirty); if (dirty) s.textContent = 'Unsaved changes'; }
  },
  showErrors(errors = {}, missing = []) {
    Object.entries(errors).forEach(([c, m]) => { const r = $(`[data-row="${c}"]`); if (r) { r.classList.add('invalid'); $('#e-' + c).textContent = m; } });
    missing.forEach(c => { const r = $(`[data-row="${c}"]`); if (r) { r.classList.add('missing'); $('#e-' + c).textContent = 'Enter a mark for this code letter.'; } });
    const first = $$('.row.invalid .mark-input, .row.missing .mark-input')[0]; if (first) first.focus();
  },
  afterSave(pid, res) {
    const v = Model.view(AdminData.programme(pid)), saved = {};
    v.codes.forEach(c => { if (v.marks[c] !== undefined) saved[c] = MarkRules.format(v.marks[c]); });
    this.current.saved = saved; this.update();
    const s = $('#save-state'); if (s) s.textContent = 'Saved ' + fmtDateTime(Date.now());
  },
  save(pid) {
    const res = Backend.saveMarks(pid, this.raw());
    if (res.errors) { this.showErrors(res.errors); return Toast.show('Fix the marks highlighted in red, then save again.', 'error'); }
    if (res.error) return Toast.show(res.error, 'error');
    this.afterSave(pid, res);
    Toast.show(`Marks saved · ${res.entered} of ${res.total} entered`);
  },
  flush() { // leaving the page: keep whatever is valid so nothing typed is lost
    const e = this.current; if (!e || !e.dirty || !$('.mark-input')) return;
    const clean = {}; Object.entries(this.raw()).forEach(([c, v]) => { if (!MarkRules.parse(v).error) clean[c] = v; });
    Backend.saveMarks(e.pid, clean); e.dirty = false;
  },
  openClose(pid) {
    const v = Model.view(AdminData.programme(pid)), raw = this.raw(), chk = Backend.validate(v.codes, raw);
    const missing = v.codes.filter(c => chk.marks[c] === undefined && !chk.errors[c]), invalid = Object.keys(chk.errors);
    const entered = Object.keys(chk.marks).length, remaining = v.codes.length - entered, ok = !remaining;
    const problems = ok ? '' : `<div class="err">${missing.length ? `No mark yet for: <b>${missing.map(esc).join(', ')}</b>. ` : ''}${invalid.length ? `Not a valid mark: <b>${invalid.map(esc).join(', ')}</b>.` : ''} Every code letter needs a mark from 0 to 100 before the evaluation can be closed.</div>`;
    Modal.open('Close evaluation?', `<div class="sum"><div>Programme</div><div class="v">${esc(v.p.name)}</div><div>Total code letters</div><div class="v">${v.codes.length}</div><div>Marks entered</div><div class="v">${entered}</div><div>Marks remaining</div><div class="v ${remaining ? 'warnv' : ''}">${remaining}</div></div>${problems}
      <p class="muted small" style="margin-top:12px">${ok ? 'Closing saves these marks and locks them. The Green Room can then no longer reopen this programme. Changing a mark later needs the authorised password.' : 'Go back and complete the marks to continue.'}</p>`,
      { footer: ok ? `<button class="btn" data-action="close-modal">Keep editing</button><button class="btn primary" id="close-ok">Close Evaluation</button>` : `<button class="btn primary" data-action="close-modal">Back to marking</button>` });
    if (!ok) { this.showErrors(chk.errors, missing); return; }
    $('#close-ok').addEventListener('click', () => {
      const res = Backend.closeEvaluation(pid, raw);
      if (res.error) { Modal.close(); this.showErrors(res.errors, res.missing); return Toast.show(res.error, 'error'); }
      this.current.dirty = false; Modal.close(); Toast.show('Evaluation closed. Marks are locked.'); location.hash = '#/results/' + pid;
    });
  }
};

/* ---------- Results page (read-only) ---------- */
const Results = {
  render(pid) {
    const v = Model.view(AdminData.programme(pid)), d = Judge.get(pid);
    const rows = v.codes.map(c => `<tr class="row"><th scope="row"><span class="code-tile">${esc(c)}</span></th><td><span class="final-mark">${v.marks[c] !== undefined ? esc(MarkRules.format(v.marks[c])) : '—'}</span> <span class="muted small">/ 100</span></td></tr>`).join('');
    const hist = d.history.slice().reverse().map(h => `<div class="h-row"><b>${h.type === 'closed' ? 'Closed' : 'Reopened for editing'}</b> · ${fmtDateTime(h.ts)}</div>`).join('');
    return `<button class="btn ghost sm back" data-action="back">← All programmes</button>
      <section class="d-head"><div class="d-title"><div><h1>${esc(v.p.name)}</h1>${progBadges(v.p)}</div>${statusPill(v.key)}</div>
        <div class="stats">${tile('Code letters', v.codes.length)}${tile('Evaluation', 'Closed', '', 'sm')}${tile('Closed on', fmtDateTime(d.closedAt), '', 'sm')}</div></section>
      <div class="banner done">Read-only. To correct a mark, use Edit Marks and enter the authorised password.</div>
      <div class="sheet"><table class="sheet-table"><thead><tr><th scope="col">Code letter</th><th scope="col">Final mark</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="action-bar"><button class="btn primary" data-action="edit-marks" data-id="${pid}">Edit Marks</button></div>
      <details class="history"><summary>Closure history (${d.history.length})</summary>${hist || '<p class="muted small" style="margin-top:8px">No history recorded.</p>'}</details>`;
  }
};

/* ---------- Edit Marks (password) ---------- */
const openPassword = pid => {
  const p = AdminData.programme(pid);
  Modal.open('Edit marks', `<p>Enter the authorised password to reopen <b>${esc(p.name)}</b> for editing. You will need to close the evaluation again afterwards.</p>
    <form id="pw-form" class="field" style="margin-top:12px" autocomplete="off"><label for="pw">Authorised password</label><input class="input" id="pw" type="password" autocomplete="off">
    <div class="err" id="pw-err" hidden></div>
    <p class="muted small" style="margin-top:10px">Demo build: the password is checked by a placeholder function, not real authentication. A backend will validate it in production.</p></form>`,
    { footer: `<button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" id="pw-ok">Edit Marks</button>` });
  const submit = async () => {
    const btn = $('#pw-ok'), err = $('#pw-err'); err.hidden = true; btn.disabled = true;
    const res = await Backend.reopenEvaluation(pid, $('#pw').value);
    btn.disabled = false;
    if (res.error) { err.textContent = res.error; err.hidden = false; $('#pw').select(); return; }
    Modal.close(); Toast.show('Evaluation reopened for editing'); location.hash = '#/evaluate/' + pid;
    if (location.hash === '#/evaluate/' + pid) App.render();
  };
  $('#pw-ok').addEventListener('click', submit);
  $('#pw-form').addEventListener('submit', e => { e.preventDefault(); submit(); });
  $('#pw').focus();
};

/* ---------- App: routing + events ---------- */
const App = {
  route() {
    const h = location.hash; let m;
    if ((m = h.match(/^#\/evaluate\/(.+)$/))) return { name: 'evaluate', pid: m[1] };
    if ((m = h.match(/^#\/results\/(.+)$/))) return { name: 'results', pid: m[1] };
    return { name: 'home' };
  },
  render() {
    Eval.current = null;
    const r = this.route(), app = $('#app');
    document.title = 'Judging Panel · Fest Management';
    if (r.name === 'home') { app.innerHTML = Dashboard.render(); return; }
    const p = AdminData.programme(r.pid);
    if (!p) { app.innerHTML = notFound(); return; }
    const ev = Shared.status(r.pid);
    if (r.name === 'evaluate') {
      if (ev === 'closed') { location.replace('#/results/' + r.pid); return; }
      const s = Backend.startEvaluation(r.pid);
      if (s.error) { Toast.show(s.error, 'error'); location.replace('#/'); return; }
      app.innerHTML = Eval.render(r.pid); Eval.mount(); document.title = p.name + ' · Marking';
    } else {
      if (ev !== 'closed') { Toast.show('Results are available once the evaluation is closed.', 'error'); location.replace(GreenRoom.status(r.pid) === 'completed' ? '#/evaluate/' + r.pid : '#/'); return; }
      app.innerHTML = Results.render(r.pid); document.title = p.name + ' · Results';
    }
    window.scrollTo(0, 0);
  },
  refreshHome() { $('#stats').innerHTML = Dashboard.stats(); $('#p-list').innerHTML = Dashboard.list(); },
  actions: {
    'close-modal'() { Modal.close(); },
    back() {
      if (Eval.current?.dirty) return confirmModal('Leave this page?', 'You have unsaved marks. Valid marks will be saved automatically; anything invalid will be dropped.', 'Leave', () => { location.hash = '#/'; });
      location.hash = '#/';
    },
    evaluate(el) { location.hash = '#/evaluate/' + el.dataset.id; },
    results(el) { location.hash = '#/results/' + el.dataset.id; },
    'edit-marks'(el) { openPassword(el.dataset.id); },
    'filter-status'(el) { ui.status = el.dataset.v; App.render(); },
    'save-marks'() { Eval.save(Eval.current.pid); },
    'close-eval'() { Eval.openClose(Eval.current.pid); },
    'reset-demo'() {
      confirmModal('Reset demo data', 'This clears all marks and evaluations here and the Green Room records stored in this browser, then restores the sample data.', 'Reset', () => {
        Eval.current = null; Store.clear(JD_PREFIX); Store.clear(GR_PREFIX); Seed.run(); location.hash = '#/'; App.render(); Toast.show('Demo data reset');
      }, true);
    }
  },
  init() {
    Seed.run();
    document.addEventListener('click', e => {
      if (e.target.matches('[data-overlay]')) return Modal.close();
      const el = e.target.closest('[data-action]');
      if (el && App.actions[el.dataset.action] && !el.disabled) App.actions[el.dataset.action](el);
    });
    document.addEventListener('input', e => {
      if (e.target.matches('.mark-input')) return Eval.update();
      const k = e.target.dataset.input; if (!k) return;
      ui[k] = e.target.value; $('#p-list').innerHTML = Dashboard.list();
    });
    document.addEventListener('change', e => { if (e.target.dataset.select === 'cat') { ui.cat = e.target.value; $('#p-list').innerHTML = Dashboard.list(); } });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && $('#modal-root').firstChild) return Modal.close();
      if (e.key === 'Enter' && e.target.matches?.('.mark-input')) { // Enter jumps to the next code letter
        e.preventDefault(); const all = $$('.mark-input'), i = all.indexOf(e.target);
        if (all[i + 1]) all[i + 1].focus(); else e.target.blur();
      }
    });
    window.addEventListener('hashchange', () => { Eval.flush(); Modal.close(); App.render(); });
    window.addEventListener('beforeunload', e => { if (Eval.current?.dirty) { e.preventDefault(); e.returnValue = ''; } });
    // Keep the dashboard in step when the Green Room (another tab) changes shared records.
    window.addEventListener('storage', () => { if (App.route().name === 'home' && $('#stats')) App.refreshHome(); });
    window.addEventListener('focus', () => { if (App.route().name === 'home' && $('#stats')) App.refreshHome(); });
    this.render();
  }
};
App.init();
