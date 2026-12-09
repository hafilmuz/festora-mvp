/* =====================================================================
   Green Room Panel — frontend MVP (HTML + CSS + vanilla JS)
   Sections:
     1. AdminData      mock data that the Admin Panel will provide (read-only)
     2. Repo / State   localStorage persistence, one key per programme (swap for an API later)
     3. Letters/Random code-letter helpers
     4. Reporting, CodeAllocation, Swap, Completion, Reopen (business logic)
     5. UI helpers     Modal, Toast
     6. Views          Dashboard + Programme details rendering
     7. Scratch        scratch-to-reveal popup
     8. App            router + event handling
   v1.1: auto code allocation on Finish, shared judging evaluation status, reopen blocked once judging is closed
   (rules live in Completion / Backend / Judging so they can move to a server unchanged)
   ===================================================================== */
'use strict';

/* ---------- Small utilities ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fmtTime = ts => new Date(ts).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const delay = ms => new Promise(r => setTimeout(r, ms));

/* =====================================================================
   1. ADMIN DATA (mock) — in the real system this comes from the Admin Panel
   ===================================================================== */
const AdminData = (() => {
  const ALL = 'all';
  const categories = [{ id: 'c1', name: 'Senior' }, { id: 'c2', name: 'Junior' }, { id: 'c3', name: 'Sub Junior' }];
  const teams = [{ id: 't1', name: 'Team A' }, { id: 't2', name: 'Team B' }, { id: 't3', name: 'Team C' }];
  // [chest number, name, category, team]
  const rows = [
    [101, 'Ahmed Ali', 'c1', 't1'], [102, 'Abdul Rahman', 'c1', 't3'], [103, 'Muhammad Rizwan', 'c1', 't2'], [104, 'Suhail Ameen', 'c1', 't1'],
    [105, 'Rashid Ibrahim', 'c1', 't2'], [106, 'Faizal Hameed', 'c1', 't3'], [107, 'Shahid Mon', 'c1', 't1'], [108, 'Unais Kareem', 'c1', 't2'],
    [109, 'Jaleel Pocker', 'c1', 't3'], [110, 'Nabeel Ashraf', 'c1', 't1'], [111, 'Sinan Basheer', 'c1', 't2'], [112, 'Midlaj Rahman', 'c1', 't3'],
    [201, 'Mohammed Shamil', 'c2', 't2'], [202, 'Fayis Kareem', 'c2', 't1'], [203, 'Adil Hassan', 'c2', 't3'], [204, 'Irfan Salam', 'c2', 't1'],
    [205, 'Hisham Yusuf', 'c2', 't3'], [206, 'Ameen Zakir', 'c2', 't2'], [207, 'Rinshad Ali', 'c2', 't1'], [208, 'Shanid Majeed', 'c2', 't3'],
    [209, 'Favas Nazar', 'c2', 't2'], [210, 'Anshif Latheef', 'c2', 't1'],
    [301, 'Safwan', 'c3', 't1'], [302, 'Nihal Basheer', 'c3', 't2'], [303, 'Jasim Noushad', 'c3', 't3'], [304, 'Anas Rahim', 'c3', 't2'],
    [305, 'Yaseen Salim', 'c3', 't1'], [306, 'Danish Faisal', 'c3', 't3'], [307, 'Ihsan Rafi', 'c3', 't2'], [308, 'Mishal Aziz', 'c3', 't1']
  ];
  const students = rows.map(([chest, name, catId, teamId]) => ({ id: 's' + chest, chest, name, catId, teamId }));
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const programmes = [
    { id: 'p1', name: 'Light Music', catId: 'c1', stage: 'on', type: 'individual' },
    { id: 'p2', name: 'Mappila Pattu', catId: 'c2', stage: 'on', type: 'individual' },
    { id: 'p3', name: 'Qirath', catId: 'c3', stage: 'on', type: 'individual' },
    { id: 'p4', name: 'Speech (Malayalam)', catId: 'c1', stage: 'on', type: 'individual' },
    { id: 'p5', name: 'Group Song', catId: ALL, stage: 'on', type: 'group' },
    { id: 'p6', name: 'Essay Writing', catId: 'c2', stage: 'off', type: 'individual' },
    { id: 'p7', name: 'Calligraphy', catId: 'c1', stage: 'off', type: 'individual' },
    { id: 'p8', name: 'Quiz', catId: ALL, stage: 'off', type: 'group' },
    { id: 'p9', name: 'Poster Design', catId: 'c3', stage: 'off', type: 'individual' },
    { id: 'p10', name: 'Duff Muttu', catId: 'c2', stage: 'on', type: 'group' }
  ];
  // Admin "Program Assignment" output. Group programmes hold ONLY the group leader.
  const assignmentMap = {
    p1: range(101, 108), p2: range(201, 208), p3: range(301, 308),
    p4: [103, 105, 109, 110, 111], p5: [202], p6: [201, 203, 205, 209, 210],
    p7: [101, 104, 108, 112], p8: [107], p9: [302, 304, 306], p10: [207]
  };
  const byId = new Map(students.map(s => [s.id, s]));
  return {
    programmes: () => programmes,
    programme: id => programmes.find(p => p.id === id) || null,
    student: id => byId.get(id) || null,
    assignedStudentIds: pid => (assignmentMap[pid] || []).map(n => 's' + n),
    catName: id => id === ALL ? 'All' : (categories.find(c => c.id === id)?.name ?? '—'),
    teamName: id => teams.find(t => t.id === id)?.name ?? '—',
    typeLabel: t => t === 'group' ? 'Group' : 'Individual',
    stageLabel: s => s === 'on' ? 'On-stage' : 'Off-stage'
  };
})();

/* =====================================================================
   2. PERSISTENCE — one localStorage key per programme.
   Replace the Repo methods with API calls when a backend exists.
   (localStorage is per-browser; it does NOT sync between devices.)
   ===================================================================== */
const Repo = (() => {
  const PREFIX = 'fest.greenroom.v1.';
  const mem = {}; // fallback if localStorage is blocked
  const read = k => { try { const v = localStorage.getItem(PREFIX + k); return v ? JSON.parse(v) : null; } catch { return mem[k] ? JSON.parse(mem[k]) : null; } };
  const write = (k, v) => { const j = JSON.stringify(v); try { localStorage.setItem(PREFIX + k, j); } catch { mem[k] = j; } };
  return {
    getProgramme: id => read('programme.' + id),
    saveProgramme: (id, data) => write('programme.' + id, data),
    isSeeded: () => !!read('seeded'),
    markSeeded: () => write('seeded', true),
    clearAll() {
      try { Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ }
      Object.keys(mem).forEach(k => delete mem[k]);
    }
  };
})();

/* Programme state: { status, students:{[id]:{reported,code,pending}}, swaps:[], completedAt, reopenCount } */
const State = {
  get(pid) {
    const saved = Repo.getProgramme(pid) || {};
    const st = {
      status: saved.status || 'not_started', students: saved.students || {}, swaps: saved.swaps || [],
      completedAt: saved.completedAt || null, reopenCount: saved.reopenCount || 0,
      evaluation: saved.evaluation || 'not_started' // 'not_started' | 'open' | 'closed' — shared with the Judging Panel
    };
    AdminData.assignedStudentIds(pid).forEach(sid => {
      if (!st.students[sid]) st.students[sid] = { reported: false, code: null, pending: null };
    });
    return st;
  },
  save: (pid, st) => Repo.saveProgramme(pid, st)
};

/* Derived numbers — always calculated from stored data */
const Stats = {
  programme(pid) {
    const st = State.get(pid), ids = AdminData.assignedStudentIds(pid);
    let reported = 0, codes = 0, toAllocate = 0;
    ids.forEach(id => { const r = st.students[id]; if (r.reported) reported++; if (r.code) codes++; if (r.reported && !r.code) toAllocate++; });
    const total = ids.length;
    return { st, ids, total, reported, codes, remaining: total - reported, notReported: total - reported, withoutCodes: total - codes, toAllocate, evaluation: st.evaluation, status: st.status };
  },
  overall() {
    const o = { programmes: 0, not_started: 0, in_progress: 0, completed: 0, students: 0, reported: 0, codes: 0 };
    AdminData.programmes().forEach(p => {
      const s = Stats.programme(p.id);
      o.programmes++; o[s.status]++; o.students += s.total; o.reported += s.reported; o.codes += s.codes;
    });
    return o;
  }
};

/* =====================================================================
   3. CODE-LETTER HELPERS
   ===================================================================== */
const Letters = {
  // 0→A … 25→Z, 26→AA, 27→AB …
  fromIndex(i) {
    let n = i + 1, s = '';
    while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
};
const Random = {
  int(n) {
    if (window.crypto && crypto.getRandomValues) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
    return Math.floor(Math.random() * n);
  },
  shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Random.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
};

/* =====================================================================
   4. BUSINESS LOGIC
   ===================================================================== */
const isOpen = st => st.status === 'in_progress';

/* ---- Programme lifecycle ---- */
const Programmes = {
  start(pid) {
    const st = State.get(pid);
    if (st.status === 'not_started') { st.status = 'in_progress'; State.save(pid, st); }
  }
};

/* ---- Reporting ---- */
const Reporting = {
  toggle(pid, sid) {
    const st = State.get(pid), rec = st.students[sid];
    if (!rec || !isOpen(st)) return { error: 'This programme is not open for changes.' };
    if (rec.code) return { error: 'Reporting is locked because a code letter has been assigned.' };
    rec.reported = !rec.reported;
    if (!rec.reported) rec.pending = null; // release any reserved (unrevealed) letter
    State.save(pid, st);
    return { reported: rec.reported };
  }
};

/* ---- Code allocation ----
   Pool = the smallest unused letters, as many as there are reported students still waiting for a code.
   Used letters (saved + reserved-but-unrevealed) are never offered again, existing codes never change,
   and the pool is shuffled so letters never follow the student-list order. */
const CodeAllocation = {
  usedLetters(st, ids) {
    const used = new Set();
    ids.forEach(id => { const r = st.students[id]; if (r.code) used.add(r.code); if (r.pending) used.add(r.pending); });
    return used;
  },
  // Returns the letter reserved for this student (created if needed). It is NOT saved as the code until revealed.
  prepare(pid, sid) {
    const st = State.get(pid), ids = AdminData.assignedStudentIds(pid), rec = st.students[sid];
    if (!rec || !isOpen(st)) return { error: 'This programme is not open for changes.' };
    if (!rec.reported) return { error: 'Only reported students can receive a code letter.' };
    if (rec.code) return { error: 'This student already has a code letter.' };
    if (!rec.pending) {
      const needing = ids.filter(id => { const r = st.students[id]; return r.reported && !r.code && !r.pending; }).length;
      const used = this.usedLetters(st, ids), pool = [];
      for (let i = 0; pool.length < needing; i++) { const l = Letters.fromIndex(i); if (!used.has(l)) pool.push(l); }
      rec.pending = Random.shuffle(pool)[0];
      State.save(pid, st);
    }
    return { letter: rec.pending };
  },
  // Called after the scratch card has been revealed.
  commit(pid, sid) {
    const st = State.get(pid), ids = AdminData.assignedStudentIds(pid), rec = st.students[sid];
    if (!rec || !rec.pending) return { error: 'No reserved code letter found.' };
    const clash = ids.some(id => id !== sid && st.students[id].code === rec.pending);
    if (clash) { rec.pending = null; State.save(pid, st); return { error: 'That letter is already taken. Please try again.' }; }
    rec.code = rec.pending; rec.pending = null; rec.reported = true;
    State.save(pid, st);
    return { code: rec.code };
  }
};

/* ---- Swapping ---- */
const Swap = {
  perform(pid, aId, bId) {
    const st = State.get(pid);
    if (!isOpen(st)) return { error: 'Code swapping is only available while the programme is in progress.' };
    const a = st.students[aId], b = st.students[bId];
    if (!a || !b || aId === bId) return { error: 'Select two different students.' };
    if (!a.code || !b.code) return { error: 'Both students must already have a code letter.' };
    const oldA = a.code, oldB = b.code;
    a.code = oldB; b.code = oldA; // exchange → still unique
    st.swaps.unshift({
      ts: Date.now(),
      aName: AdminData.student(aId).name, aOld: oldA, aNew: a.code,
      bName: AdminData.student(bId).name, bOld: oldB, bNew: b.code
    });
    State.save(pid, st);
    return { ok: true };
  }
};

/* ---- Completion / reopen ----
   Finish: Reported students missing a code are auto-allocated unique random letters (never to Not Reported
   students). Everything is computed first and saved once, so a programme is never half-finished.
   Reopen: refused whenever the judging evaluation is Closed (enforced here, not only in the UI). */
const EVAL_TEXT = { not_started: 'Not Started', open: 'Open', closed: 'Closed' };
const EVAL_CLOSED_MSG = 'The judging evaluation for this programme has already been closed, so it cannot be reopened. Code letters can no longer be changed.';
const Completion = {
  finish(pid) {
    const st = State.get(pid), ids = AdminData.assignedStudentIds(pid);
    if (!isOpen(st)) return { error: 'This programme is not open.' };
    ids.forEach(id => { st.students[id].pending = null; }); // drop unrevealed reservations
    const need = ids.filter(id => { const r = st.students[id]; return r.reported && !r.code; });
    if (need.length) {
      const used = new Set(ids.map(id => st.students[id].code).filter(Boolean)), pool = [];
      for (let i = 0; pool.length < need.length; i++) { const l = Letters.fromIndex(i); if (!used.has(l)) pool.push(l); }
      const letters = Random.shuffle(pool);
      need.forEach((id, i) => { st.students[id].code = letters[i]; st.students[id].autoAllocated = true; });
    }
    const codes = ids.map(id => st.students[id].code).filter(Boolean);
    const ok = ids.every(id => !st.students[id].reported || st.students[id].code) && new Set(codes).size === codes.length;
    if (!ok) return { error: 'Code allocation failed. The programme was not finished.' };
    st.status = 'completed'; st.completedAt = Date.now();
    State.save(pid, st);
    return { ok: true, allocated: need.length };
  },
  reopen(pid) {
    const st = State.get(pid);
    if (st.status !== 'completed') return { error: 'Only a completed programme can be reopened.' };
    if (st.evaluation === 'closed') return { error: EVAL_CLOSED_MSG, code: 'EVALUATION_CLOSED' };
    st.status = 'in_progress'; st.reopenCount += 1; // reporting, codes and history stay untouched
    State.save(pid, st);
    return { ok: true };
  }
};

/* ---- Admin password check ----
   !! PLACEHOLDER ONLY — NOT SECURE AUTHENTICATION !!
   Anything in frontend code can be read by anyone. In production, send the password to the backend
   and let the server validate it against the single admin password. */
const DEMO_ADMIN_PASSWORD = 'admin123';
const AdminAuth = {
  async verify(password) { await delay(250); return password === DEMO_ADMIN_PASSWORD; }
};

/* ---- Backend facade (simulated API) ----
   The UI only talks to these methods. Each one validates on its own, so a disabled button is never the
   only protection. Swap the bodies for fetch() calls when a server exists. */
const Backend = {
  finishProgramme: pid => Completion.finish(pid),
  async reopenProgramme(pid, password) {
    const st = State.get(pid);
    if (st.status !== 'completed') return { error: 'Only a completed programme can be reopened.' };
    if (st.evaluation === 'closed') return { error: EVAL_CLOSED_MSG, code: 'EVALUATION_CLOSED' }; // checked before the password
    if (!(await AdminAuth.verify(password))) return { error: 'Incorrect password. The programme was not reopened.', code: 'BAD_PASSWORD' };
    return Completion.reopen(pid);
  }
};

/* ---- Judging Panel integration ----
   The Judging Panel reads the SAME programme record (status + codes). It keeps no copy of the codes;
   it only owns the `evaluation` field. Demo buttons in the Green Room drive these two methods. */
const Judging = {
  codes(pid) { // read-only view of the Green Room allocation
    const st = State.get(pid);
    return AdminData.assignedStudentIds(pid).filter(id => st.students[id].code).map(id => ({ studentId: id, code: st.students[id].code }));
  },
  startEvaluation(pid) {
    const st = State.get(pid);
    if (st.status !== 'completed') return { error: 'The Green Room must finish this programme before judging can begin.' };
    if (st.evaluation === 'closed') return { error: 'The evaluation is already closed.' };
    st.evaluation = 'open'; State.save(pid, st); return { ok: true };
  },
  closeEvaluation(pid) {
    const st = State.get(pid);
    if (st.status !== 'completed') return { error: 'The programme is not completed.' };
    if (st.evaluation !== 'open') return { error: 'Only an open evaluation can be closed.' };
    st.evaluation = 'closed'; State.save(pid, st); return { ok: true };
  }
};

/* ---- Demo seed data (first run only) ---- */
const Seed = {
  run() {
    this.runV11();
    if (Repo.isSeeded()) return;
    const rec = (reported, code) => ({ reported, code: code || null, pending: null });
    // Light Music — in progress: 5 reported, 2 already have codes
    Repo.saveProgramme('p1', { status: 'in_progress', swaps: [], completedAt: null, reopenCount: 0, students: {
      s101: rec(true, 'C'), s102: rec(true), s103: rec(true, 'A'), s104: rec(true), s105: rec(true) } });
    // Calligraphy — completed: 3 of 4 reported & coded, one swap done
    Repo.saveProgramme('p7', { status: 'completed', completedAt: Date.now() - 3600e3, reopenCount: 0,
      students: { s101: rec(true, 'B'), s104: rec(true, 'A'), s108: rec(true, 'C'), s112: rec(false) },
      swaps: [{ ts: Date.now() - 4000e3, aName: 'Ahmed Ali', aOld: 'A', aNew: 'B', bName: 'Suhail Ameen', bOld: 'B', bNew: 'A' }] });
    Repo.markSeeded();
  },
  runV11() { // Qirath: completed + evaluation closed → Reopen is disabled
    if (Repo.getProgramme('p3') || Repo.getProgramme('seeded.v11')) return;
    const rec = (reported, code) => ({ reported, code: code || null, pending: null });
    Repo.saveProgramme('p3', { status: 'completed', completedAt: Date.now() - 7200e3, reopenCount: 0, evaluation: 'closed', swaps: [],
      students: { s301: rec(true, 'B'), s302: rec(true, 'A'), s303: rec(true, 'C'), s304: rec(false), s305: rec(false) } });
    Repo.saveProgramme('seeded.v11', true);
  }
};

/* =====================================================================
   5. UI HELPERS
   ===================================================================== */
const Toast = {
  show(msg, type = 'ok') {
    const el = document.createElement('div');
    el.className = 'toast ' + (type === 'error' ? 'error' : '');
    el.textContent = msg;
    $('#toast-root').appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }
};
const Modal = {
  onClose: null,
  open(title, body, { footer = '', wide = false, onClose = null } = {}) {
    this.onClose = onClose;
    $('#modal-root').innerHTML = `
      <div class="overlay" data-overlay>
        <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <div class="m-head"><h3>${esc(title)}</h3><button class="x" data-action="close-modal" aria-label="Close">×</button></div>
          <div class="m-body" id="m-body">${body}</div>
          ${footer ? `<div class="m-foot" id="m-foot">${footer}</div>` : ''}
        </div>
      </div>`;
  },
  close() {
    $('#modal-root').innerHTML = '';
    const cb = this.onClose; this.onClose = null;
    if (cb) cb();
  }
};
const confirmModal = (title, message, confirmLabel, onConfirm, danger = false) => {
  Modal.open(title, `<p>${message}</p>`, { footer: `<button class="btn" data-action="close-modal">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" id="confirm-ok">${esc(confirmLabel)}</button>` });
  $('#confirm-ok').addEventListener('click', () => { Modal.close(); onConfirm(); });
};

/* =====================================================================
   6. VIEWS
   ===================================================================== */
const ui = { query: '', status: '', cat: '', studentQuery: '' };
const STATUS_TEXT = { not_started: 'Not Started', in_progress: 'In Progress', completed: 'Completed' };
const statusPill = s => `<span class="status ${s}">${STATUS_TEXT[s]}</span>`;
const progBadges = p => `<div class="badges"><span class="badge">${esc(AdminData.catName(p.catId))}</span><span class="badge ${p.type === 'group' ? 'violet' : ''}">${AdminData.typeLabel(p.type)}</span><span class="badge ${p.stage === 'on' ? 'green' : 'blue'}">${AdminData.stageLabel(p.stage)}</span></div>`;

/* ---- Dashboard ---- */
const DashboardView = {
  stats() {
    const o = Stats.overall();
    const t = (l, v) => `<div class="stat"><div class="label">${l}</div><div class="value">${v}</div></div>`;
    return t('Total programmes', o.programmes) + t('Not started', o.not_started) + t('In progress', o.in_progress) + t('Completed', o.completed) +
      t('Assigned students', o.students) + t('Reported students', o.reported) + t('Code letters allocated', o.codes);
  },
  card(p) {
    const s = Stats.programme(p.id);
    const pct = s.total ? Math.round(s.reported / s.total * 100) : 0;
    const actions = s.status === 'not_started' ? `<button class="btn primary" data-action="open" data-id="${p.id}">Start Program</button>`
      : s.status === 'in_progress' ? `<button class="btn primary" data-action="open" data-id="${p.id}">Continue Program</button>`
      : `<button class="btn" data-action="open" data-id="${p.id}">View</button><button class="btn" data-action="reopen" data-id="${p.id}" ${s.evaluation === 'closed' ? 'disabled title="Judging evaluation is closed"' : ''}>Reopen Program</button>`;
    return `<article class="p-card">
      <div class="p-top"><div><div class="p-name">${esc(p.name)}</div>${progBadges(p)}</div>${statusPill(s.status)}</div>
      <div class="p-nums">
        <div class="p-num"><b>${s.total}</b><span>Assigned</span></div>
        <div class="p-num"><b>${s.reported}</b><span>Reported</span></div>
        <div class="p-num"><b>${s.codes}</b><span>Codes given</span></div>
      </div>
      <div class="bar" title="${pct}% reported"><i style="width:${pct}%"></i></div>
      ${s.status === 'completed' ? `<div class="lock-note">${s.evaluation === 'closed' ? '🔒 Judging closed — cannot be reopened' : 'Judging: ' + EVAL_TEXT[s.evaluation]}</div>` : ''}
      <div class="p-actions">${actions}</div>
    </article>`;
  },
  list() {
    const q = ui.query.trim().toLowerCase();
    const list = AdminData.programmes().filter(p =>
      (!q || p.name.toLowerCase().includes(q)) && (!ui.cat || p.catId === ui.cat) && (!ui.status || State.get(p.id).status === ui.status));
    return list.length ? `<div class="grid">${list.map(p => this.card(p)).join('')}</div>`
      : `<div class="empty"><b>No programmes match</b><p>Try a different search or filter.</p></div>`;
  },
  render() {
    const cats = ['c1', 'c2', 'c3', 'all'];
    const chip = (v, l) => `<button class="chip-btn ${ui.status === v ? 'active' : ''}" data-action="filter-status" data-v="${v}">${l}</button>`;
    return `
      <div class="page-head"><div><h1>Programmes</h1><p class="muted">Report students and allocate code letters.</p></div></div>
      <div class="stats" id="stats">${this.stats()}</div>
      <div class="toolbar">
        <input class="input" type="search" placeholder="Search programmes…" data-input="query" value="${esc(ui.query)}">
        <select class="select" data-select="cat"><option value="">All categories</option>${cats.map(c => `<option value="${c}" ${ui.cat === c ? 'selected' : ''}>${esc(AdminData.catName(c))}</option>`).join('')}</select>
      </div>
      <div class="chips" style="margin-bottom:16px">${chip('', 'All')}${chip('not_started', 'Not Started')}${chip('in_progress', 'In Progress')}${chip('completed', 'Completed')}</div>
      <div id="p-list">${this.list()}</div>`;
  }
};

/* ---- Programme details ---- */
const DetailsView = {
  studentCard(pid, sid, st, p) {
    const s = AdminData.student(sid), rec = st.students[sid], open = isOpen(st);
    const group = p.type === 'group';
    const state = rec.code ? 'coded' : rec.reported ? 'reported' : '';
    const pill = rec.code ? `<span class="pill cd">Code Assigned</span>` : rec.reported ? `<span class="pill rp">Reported</span>` : `<span class="pill nr">Not Reported</span>`;
    let middle = '', actions = '';
    if (rec.code) {
      middle = `<div class="code-show"><div><small>Code letter</small></div><div class="letter">${esc(rec.code)}</div></div>`;
      actions = `<div class="lock-note">🔒 Reporting locked for this programme</div>`;
    } else {
      actions = `<button class="btn ${rec.reported ? '' : 'primary'}" data-action="report" data-sid="${sid}" ${open ? '' : 'disabled'}>${rec.reported ? 'Mark Not Reported' : 'Report'}</button>
        <button class="btn ${rec.reported ? 'primary' : ''}" data-action="assign" data-sid="${sid}" ${open && rec.reported ? '' : 'disabled'}>Assign Code Letter</button>`;
    }
    return `<article class="s-card ${state}">
      <div class="s-top"><div><div class="s-name">${esc(s.name)}</div>
        <span class="chest">Chest no. <b>${esc(s.chest)}</b> · ${esc(AdminData.teamName(s.teamId))}${group ? ' · <span class="badge violet">Group leader</span>' : ''}</span></div>${pill}</div>
      ${middle}<div class="s-actions">${actions}</div></article>`;
  },
  grid(pid) {
    const p = AdminData.programme(pid), st = State.get(pid), q = ui.studentQuery.trim().toLowerCase();
    const ids = AdminData.assignedStudentIds(pid).sort((a, b) => AdminData.student(a).chest - AdminData.student(b).chest)
      .filter(id => { const s = AdminData.student(id); return !q || s.name.toLowerCase().includes(q) || String(s.chest).includes(q); });
    if (!AdminData.assignedStudentIds(pid).length) return `<div class="empty"><b>No students assigned</b><p>Assign students to this programme in the Admin Panel.</p></div>`;
    if (!ids.length) return `<div class="empty"><b>No matching students</b></div>`;
    return `<div class="s-grid">${ids.map(id => this.studentCard(pid, id, st, p)).join('')}</div>`;
  },
  history(st) {
    const rows = st.swaps.map(w => `<div class="h-row"><b>${esc(w.aName)}</b> <span class="code">${esc(w.aOld)}</span> → <span class="code">${esc(w.aNew)}</span> &nbsp;·&nbsp; <b>${esc(w.bName)}</b> <span class="code">${esc(w.bOld)}</span> → <span class="code">${esc(w.bNew)}</span><div class="muted small">${fmtTime(w.ts)}</div></div>`).join('');
    return `<details class="history" ${st.swaps.length ? 'open' : ''}><summary>Swap history (${st.swaps.length})</summary>${rows || '<p class="muted small" style="margin-top:8px">No swaps yet.</p>'}</details>`;
  },
  head(pid) {
    const p = AdminData.programme(pid), s = Stats.programme(pid), open = s.status === 'in_progress';
    const tile = (l, v) => `<div class="stat"><div class="label">${l}</div><div class="value">${v}</div></div>`;
    return `
      <button class="btn ghost sm back" data-action="home">← All programmes</button>
      <div class="d-head">
        <div class="d-title"><div><h1>${esc(p.name)}</h1>${progBadges(p)}</div>${statusPill(s.status)}</div>
        <div class="stats" style="margin:14px 0 0">${tile('Total assigned', s.total)}${tile('Reported', s.reported)}${tile('Remaining', s.remaining)}${tile('Codes assigned', s.codes)}</div>
        ${open ? `<div class="d-actions"><button class="btn" data-action="swap" ${s.codes >= 2 ? '' : 'disabled'}>⇄ Swap Code Letters</button><button class="btn primary" data-action="finish">Finish Program</button></div>` : ''}
      </div>
      ${s.status === 'completed' ? `<div class="banner done"><span><b>Completed ${s.st.completedAt ? fmtTime(s.st.completedAt) : ''}.</b> Reporting, code allocation and swapping are locked.${s.evaluation === 'closed' ? '<br>🔒 The judging evaluation is closed, so this programme can no longer be reopened.' : ''}</span><button class="btn" data-action="reopen" data-id="${pid}" ${s.evaluation === 'closed' ? 'disabled title="Judging evaluation is closed"' : ''}>Reopen Program</button></div>
      <div class="banner info" style="display:flex;gap:12px;justify-content:space-between;align-items:center;flex-wrap:wrap"><span><b>Judging Panel</b> (demo controls) · Evaluation: <b>${EVAL_TEXT[s.evaluation]}</b></span><span>${s.evaluation === 'not_started' ? '<button class="btn sm" data-action="judge-start">Judge: start entering marks</button>' : s.evaluation === 'open' ? '<button class="btn sm" data-action="judge-close">Judge: close evaluation</button>' : ''}</span></div>` : ''}
      ${p.type === 'group' ? `<div class="banner info">Group programme — only the assigned group leader is listed. The leader represents the whole group.</div>` : ''}`;
  },
  render(pid) {
    const p = AdminData.programme(pid);
    if (!p) return `<div class="empty"><b>Programme not found</b><p><a href="#/">Back to programmes</a></p></div>`;
    const st = State.get(pid);
    return `<div id="d-head">${this.head(pid)}</div>
      <div class="toolbar"><input class="input" type="search" placeholder="Search by name or chest number…" data-input="studentQuery" value="${esc(ui.studentQuery)}"></div>
      <div id="s-grid">${this.grid(pid)}</div>
      <div id="d-history">${this.history(st)}</div>`;
  },
  refresh(pid) {
    $('#d-head').innerHTML = this.head(pid);
    $('#s-grid').innerHTML = this.grid(pid);
    $('#d-history').innerHTML = this.history(State.get(pid));
  }
};

/* =====================================================================
   7. SCRATCH-TO-REVEAL POPUP
   ===================================================================== */
const Scratch = {
  open(pid, sid, letter) {
    const s = AdminData.student(sid);
    Modal.open('Assign code letter', `
      <div class="scratch-wrap">
        <p class="sc-who"><b>${esc(s.name)}</b><br><span class="muted small">Chest no. ${esc(s.chest)}</span></p>
        <div class="scratch-card" id="sc-card">
          <div class="sc-letter" id="sc-letter" aria-hidden="true">${esc(letter)}</div>
          <canvas id="sc-canvas" aria-label="Scratch surface"></canvas>
        </div>
        <p class="sc-hint" id="sc-hint">Scratch the silver area to reveal the code letter</p>
        <button class="link" id="sc-skip">Can’t scratch? Reveal instead</button>
      </div>`, { footer: `<button class="btn" data-action="close-modal" id="sc-close">Close</button>`, onClose: () => { if (App.pid) DetailsView.refresh(App.pid); } });
    this.init(pid, sid);
  },
  init(pid, sid) {
    const canvas = $('#sc-canvas'), card = $('#sc-card'), ctx = canvas.getContext('2d', { willReadFrequently: true });
    const dpr = window.devicePixelRatio || 1, W = card.clientWidth, H = card.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.scale(dpr, dpr);
    // silver coating
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#c9d0cd'); g.addColorStop(.35, '#eef1f0'); g.addColorStop(.6, '#b9c2be'); g.addColorStop(1, '#dfe4e2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 160; i++) ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    ctx.fillStyle = '#6b7872'; ctx.font = '700 17px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH HERE', W / 2, H / 2);

    let drawing = false, last = null, moves = 0, done = false;
    const pos = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }; };
    const scratch = (a, b) => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 38; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    };
    const cleared = () => {
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data; let n = 0, total = 0;
      for (let i = 3; i < d.length; i += 16) { total++; if (d[i] === 0) n++; }
      return n / total;
    };
    const reveal = () => {
      if (done) return; done = true;
      const res = CodeAllocation.commit(pid, sid);
      if (res.error) { Toast.show(res.error, 'error'); Modal.close(); return; }
      canvas.classList.add('gone');
      const l = $('#sc-letter'); l.removeAttribute('aria-hidden'); l.classList.add('pop');
      $('#sc-hint').innerHTML = `Code letter <b>${esc(res.code)}</b> saved for ${esc(AdminData.student(sid).name)} ✔`;
      $('#sc-skip').remove();
      const close = $('#sc-close'); close.textContent = 'Done'; close.classList.add('primary');
      Toast.show(`Code letter ${res.code} assigned`);
    };
    canvas.addEventListener('pointerdown', e => { if (done) return; drawing = true; last = pos(e); canvas.setPointerCapture(e.pointerId); scratch(last, last); e.preventDefault(); });
    canvas.addEventListener('pointermove', e => {
      if (!drawing || done) return;
      const p = pos(e); scratch(last, p); last = p; e.preventDefault();
      if (++moves % 6 === 0 && cleared() > 0.5) reveal();
    });
    const end = () => { if (!drawing) return; drawing = false; if (!done && cleared() > 0.5) reveal(); };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    $('#sc-skip').addEventListener('click', reveal);
  }
};

/* =====================================================================
   8. SWAP, FINISH, REOPEN POPUPS
   ===================================================================== */
const Popups = {
  swapSel: [],
  openSwap(pid) {
    this.swapSel = [];
    Modal.open('Swap code letters', '', { wide: true, footer: `<button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" id="swap-ok" disabled>Confirm Swap</button>`, onClose: () => { if (App.pid) DetailsView.refresh(App.pid); } });
    $('#swap-ok').addEventListener('click', () => this.confirmSwap(pid));
    this.renderSwap(pid);
  },
  renderSwap(pid) {
    const st = State.get(pid);
    const coded = AdminData.assignedStudentIds(pid).filter(id => st.students[id].code)
      .sort((a, b) => AdminData.student(a).chest - AdminData.student(b).chest);
    const sel = this.swapSel;
    const list = coded.map(id => { const s = AdminData.student(id); return `<button class="pick ${sel.includes(id) ? 'sel' : ''}" data-action="swap-pick" data-sid="${id}"><span><b>${esc(s.name)}</b><br><span class="muted small">Chest no. ${esc(s.chest)}</span></span><span class="cd">${esc(st.students[id].code)}</span></button>`; }).join('');
    let preview = `<p class="muted small" style="margin-top:12px">Select two students (${sel.length}/2).</p>`;
    if (sel.length === 2) {
      const [a, b] = sel.map(id => ({ s: AdminData.student(id), c: st.students[id].code }));
      preview = `<div class="swap-preview"><span>${esc(a.s.name)} <span class="cd">${esc(a.c)}</span></span><span>⇄</span><span>${esc(b.s.name)} <span class="cd">${esc(b.c)}</span></span></div>
        <p class="muted small" style="text-align:center;margin-top:8px">After swap: ${esc(a.s.name)} → <b>${esc(b.c)}</b>, ${esc(b.s.name)} → <b>${esc(a.c)}</b></p>`;
    }
    $('#m-body').innerHTML = `<p class="muted small" style="margin-bottom:10px">Only students who already have a code letter are listed. Reporting status is not changed.</p><div class="pick-list">${list}</div>${preview}`;
    $('#swap-ok').disabled = sel.length !== 2;
  },
  pickSwap(pid, sid) {
    const i = this.swapSel.indexOf(sid);
    if (i >= 0) this.swapSel.splice(i, 1);
    else { if (this.swapSel.length === 2) this.swapSel.shift(); this.swapSel.push(sid); }
    this.renderSwap(pid);
  },
  confirmSwap(pid) {
    const [a, b] = this.swapSel;
    const res = Swap.perform(pid, a, b);
    if (res.error) return Toast.show(res.error, 'error');
    Modal.close();
    Toast.show('Code letters swapped');
  },
  openFinish(pid) {
    const s = Stats.programme(pid);
    const row = (l, v, warn) => `<div>${l}</div><div class="v ${warn && v > 0 ? 'warnv' : ''}">${v}</div>`;
    Modal.open('Finish programme?', `
      <div class="sum">${row('Total assigned students', s.total)}${row('Reported students', s.reported)}${row('Not reported students (no code needed)', s.notReported)}${row('Reported with a code letter', s.reported - s.toAllocate)}${row('Reported without a code (auto-allocated on finish)', s.toAllocate, true)}</div>
      <p class="muted small" style="margin-top:12px">${s.toAllocate ? `Unique random code letters will be allocated automatically to the ${plural(s.toAllocate, 'reported student')} without one — no scratching needed. ` : ''}Not Reported students stay absent and get no code. Finishing locks reporting, code allocation and swapping; a programme can be reopened later with the admin password, unless judging has been closed.</p>`,
      { footer: `<button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" id="fin-ok">Finish Program</button>` });
    $('#fin-ok').addEventListener('click', () => {
      const res = Backend.finishProgramme(pid);
      Modal.close();
      if (res.error) return Toast.show(res.error, 'error');
      Toast.show(res.allocated ? `Programme completed · ${plural(res.allocated, 'code letter')} allocated automatically` : 'Programme completed');
      location.hash = '#/';
      if (App.pid === null) App.render();
    });
  },
  openReopen(pid) {
    const p = AdminData.programme(pid);
    if (State.get(pid).evaluation === 'closed') return Toast.show(EVAL_CLOSED_MSG, 'error');
    Modal.open('Reopen programme', `
      <p>Enter the admin password to reopen <b>${esc(p.name)}</b>. Existing reports and code letters are kept.</p>
      <form id="pw-form" class="field" style="margin-top:12px" autocomplete="off">
        <label for="pw">Admin password</label>
        <input class="input" id="pw" type="password" autocomplete="off">
        <div class="err" id="pw-err" hidden></div>
        <p class="muted small" style="margin-top:10px">Demo build: the password is checked by a placeholder function, <b>not</b> real authentication. Demo password: <code>admin123</code>. A backend will validate it in production.</p>
      </form>`,
      { footer: `<button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" id="pw-ok">Reopen Program</button>` });
    const submit = async () => {
      const btn = $('#pw-ok'), err = $('#pw-err'); err.hidden = true; btn.disabled = true;
      const res = await Backend.reopenProgramme(pid, $('#pw').value);
      btn.disabled = false;
      if (res.error) {
        if (res.code === 'EVALUATION_CLOSED') { Modal.close(); Toast.show(res.error, 'error'); App.refresh(); return; }
        err.textContent = res.error; err.hidden = false; $('#pw').select(); return;
      }
      Modal.close(); Toast.show('Programme reopened');
      if (location.hash === '#/programme/' + pid) App.render(); else location.hash = '#/programme/' + pid;
    };
    $('#pw-ok').addEventListener('click', submit);
    $('#pw-form').addEventListener('submit', e => { e.preventDefault(); submit(); });
    $('#pw').focus();
  }
};

/* =====================================================================
   9. APP — routing and events
   ===================================================================== */
const App = {
  pid: null,
  route() {
    const m = location.hash.match(/^#\/programme\/(.+)$/);
    return m ? m[1] : null;
  },
  render() {
    this.pid = this.route();
    $('#app').innerHTML = this.pid ? DetailsView.render(this.pid) : DashboardView.render();
    document.title = this.pid ? `${AdminData.programme(this.pid)?.name || 'Programme'} · Green Room` : 'Green Room · Fest Management';
  },
  refresh() { // re-render the visible view without losing input focus
    if (this.pid) DetailsView.refresh(this.pid);
    else { $('#stats').innerHTML = DashboardView.stats(); $('#p-list').innerHTML = DashboardView.list(); }
  },
  open(pid) { Programmes.start(pid); location.hash = '#/programme/' + pid; },
  actions: {
    'close-modal'() { Modal.close(); },
    home() { location.hash = '#/'; },
    open(el) { App.open(el.dataset.id); },
    reopen(el) { Popups.openReopen(el.dataset.id); },
    'filter-status'(el) { ui.status = el.dataset.v; App.render(); },
    report(el) {
      const res = Reporting.toggle(App.pid, el.dataset.sid);
      if (res.error) Toast.show(res.error, 'error');
      DetailsView.refresh(App.pid);
    },
    assign(el) {
      const res = CodeAllocation.prepare(App.pid, el.dataset.sid);
      if (res.error) { Toast.show(res.error, 'error'); DetailsView.refresh(App.pid); return; }
      Scratch.open(App.pid, el.dataset.sid, res.letter);
    },
    'judge-start'() {
      const res = Judging.startEvaluation(App.pid);
      Toast.show(res.error || 'Judging evaluation opened', res.error ? 'error' : 'ok'); App.refresh();
    },
    'judge-close'() {
      const pid = App.pid;
      confirmModal('Close evaluation?', 'Closing the judging evaluation permanently disables Reopen Program for this programme.', 'Close evaluation', () => {
        const res = Judging.closeEvaluation(pid);
        Toast.show(res.error || 'Judging evaluation closed', res.error ? 'error' : 'ok'); App.refresh();
      }, true);
    },
    swap() { Popups.openSwap(App.pid); },
    'swap-pick'(el) { Popups.pickSwap(App.pid, el.dataset.sid); },
    finish() { Popups.openFinish(App.pid); },
    'reset-demo'() {
      confirmModal('Reset demo data', 'This clears all saved reports, codes and statuses in this browser and restores the sample data.', 'Reset', () => {
        Repo.clearAll(); Seed.run(); location.hash = '#/'; App.render(); Toast.show('Demo data reset');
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
      const k = e.target.dataset.input; if (!k) return;
      ui[k] = e.target.value;
      if (k === 'query') $('#p-list').innerHTML = DashboardView.list();
      else $('#s-grid').innerHTML = DetailsView.grid(App.pid);
    });
    document.addEventListener('change', e => {
      if (e.target.dataset.select === 'cat') { ui.cat = e.target.value; $('#p-list').innerHTML = DashboardView.list(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal-root').firstChild) Modal.close(); });
    window.addEventListener('hashchange', () => { Modal.close(); App.render(); });
    this.render();
  }
};
App.init();