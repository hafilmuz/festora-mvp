/* Fest Management · Admin Panel (static prototype, in-memory state) */
(function () {
  'use strict';

  /* ---------- Utilities ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = p => p + Math.random().toString(36).slice(2, 8);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const RULE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20];
  const ALL_ID = 'all'; // built-in general category, never stored in state.categories

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
    category: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1"/>',
    team: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    students: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    programs: '<path d="M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    userplus: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M16 11h6"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    assignment: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M16 11l2 2 4-4"/>'
  };
  const icon = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /* ---------- State (sample data) ---------- */
  const state = {
    categories: [
      { id: 'c1', name: 'Senior' },
      { id: 'c2', name: 'Junior' },
      { id: 'c3', name: 'Sub Junior' }
    ],
    teams: [
      { id: 't1', name: 'Team A' },
      { id: 't2', name: 'Team B' },
      { id: 't3', name: 'Team C' }
    ],
    students: [
      { id: 's1', name: 'Ahmed Ali', catId: 'c1', teamId: 't1' },
      { id: 's2', name: 'Mohammed Shamil', catId: 'c2', teamId: 't2' },
      { id: 's3', name: 'Abdul Rahman', catId: 'c1', teamId: 't3' },
      { id: 's4', name: 'Safwan', catId: 'c3', teamId: 't1' },
      { id: 's5', name: 'Muhammad Rizwan', catId: 'c1', teamId: 't2' },
      { id: 's6', name: 'Fayis Kareem', catId: 'c2', teamId: 't1' },
      { id: 's7', name: 'Nihal Basheer', catId: 'c3', teamId: 't2' },
      { id: 's8', name: 'Adil Hassan', catId: 'c2', teamId: 't3' },
      { id: 's9', name: 'Irfan Salam', catId: 'c2', teamId: 't1' },
      { id: 's10', name: 'Jasim Noushad', catId: 'c3', teamId: 't3' },
      { id: 's11', name: 'Suhail Ameen', catId: 'c1', teamId: 't1' },
      { id: 's12', name: 'Anas Rahim', catId: 'c3', teamId: 't2' },
      { id: 's13', name: 'Hisham Yusuf', catId: 'c2', teamId: 't3' },
      { id: 's14', name: 'Rashid Ibrahim', catId: 'c1', teamId: 't2' }
    ],
    programs: [
      { id: 'p1', name: 'Light Music', catId: 'c1', stage: 'on', type: 'individual', rule: 1 },
      { id: 'p2', name: 'Mappila Pattu', catId: 'c2', stage: 'on', type: 'individual', rule: 1 },
      { id: 'p3', name: 'Qirath', catId: 'c3', stage: 'on', type: 'individual', rule: 2 },
      { id: 'p4', name: 'Speech (Malayalam)', catId: 'c1', stage: 'on', type: 'individual', rule: 2 },
      { id: 'p5', name: 'Group Song', catId: ALL_ID, stage: 'on', type: 'group', rule: 1 },
      { id: 'p6', name: 'Essay Writing', catId: 'c2', stage: 'off', type: 'individual', rule: 2 },
      { id: 'p7', name: 'Calligraphy', catId: 'c1', stage: 'off', type: 'individual', rule: 1 },
      { id: 'p8', name: 'Quiz', catId: ALL_ID, stage: 'off', type: 'group', rule: 2 },
      { id: 'p9', name: 'Poster Design', catId: 'c3', stage: 'off', type: 'individual', rule: 2 },
      { id: 'p10', name: 'Duff Muttu', catId: 'c2', stage: 'on', type: 'group', rule: 1 }
    ],
    // null = unlimited
    limits: {
      c1: { mode: 'split', on: 5, off: 4, all: null },
      c2: { mode: 'split', on: 3, off: 4, all: null },
      c3: { mode: 'overall', on: null, off: null, all: 4 }
    },
    rules: [
      { number: 1, grades: [{ grade: 'A+', min: 90, point: 5 }, { grade: 'A', min: 80, point: 4 }, { grade: 'B', min: 70, point: 3 }, { grade: 'C', min: 60, point: 2 }] },
      { number: 2, grades: [{ grade: 'A+', min: 85, point: 5 }, { grade: 'A', min: 75, point: 4 }, { grade: 'B', min: 65, point: 3 }, { grade: 'C', min: 55, point: 2 }] }
    ],
    // Program assignments: one record per student per programme (group programmes hold the leader only)
    assignments: [
      { programId: 'p1', studentId: 's5' }, { programId: 'p1', studentId: 's3' },
      { programId: 'p2', studentId: 's13' }, { programId: 'p2', studentId: 's2' },
      { programId: 'p10', studentId: 's8' },
      { programId: 'p5', studentId: 's4' },
      { programId: 'p6', studentId: 's13' }
    ],
    // Sample participation counts from other panels (added to assignments when checking limits)
    activity: {
      s1: { on: 6, off: 2 }, s2: { on: 2, off: 3 }, s3: { on: 4, off: 7 }, s4: { on: 1, off: 2 },
      s5: { on: 3, off: 9 }, s6: { on: 3, off: 4 }, s7: { on: 1, off: 4 }, s8: { on: 2, off: 1 },
      s9: { on: 4, off: 2 }, s10: { on: 2, off: 3 }, s11: { on: 3, off: 1 }, s12: { on: 3, off: 1 },
      s13: { on: 0, off: 2 }, s14: { on: 2, off: 0 }
    }
  };

  const ui = {
    sSearch: '', sCat: '', sTeam: '',
    pSearch: '', pCat: '', pStage: '', pType: '',
    aSearch: '', aStatus: '', aTeam: '', aCat: '',
    settingsTab: 'limits',
    asCat: '', asProg: '', asSearch: '', asSel: []
  };

  /* ---------- Lookups ---------- */
  const catName = id => id === ALL_ID ? 'All' : (state.categories.find(c => c.id === id)?.name ?? '—');
  const teamName = id => state.teams.find(t => t.id === id)?.name ?? '—';
  const getRule = n => state.rules.find(r => r.number === Number(n));
  // mode 'split' = separate on-stage / off-stage limits; mode 'overall' = one combined limit.
  // limitRaw = what is stored; limitFor = what is enforced (the unused limits are null = no restriction).
  const limitRaw = id => ({ mode: 'split', on: null, off: null, all: null, ...(state.limits[id] || {}) });
  const limitFor = id => { const r = limitRaw(id); return r.mode === 'overall' ? { ...r, on: null, off: null } : { ...r, all: null }; };
  const fmtLimit = v => v == null ? '∞' : v;
  const stageWord = s => s === 'on' ? 'On-stage' : 'Off-stage';
  const limWord = v => v == null ? 'Unlimited' : v;
  const progById = id => state.programs.find(p => p.id === id);
  const progAssigned = pid => state.assignments.filter(a => a.programId === pid);
  const studentAssignments = sid => state.assignments.filter(a => a.studentId === sid);
  // participation = sample counts from other panels + assignments made here
  function studentCounts(sid) {
    const base = state.activity[sid] || { on: 0, off: 0 };
    let on = base.on, off = base.off;
    studentAssignments(sid).forEach(a => { const pr = progById(a.programId); if (pr) { if (pr.stage === 'on') on++; else off++; } });
    return { on, off };
  }

  function alertRows() {
    return state.students.map(s => {
      const c = studentCounts(s.id);
      const a = { on: c.on, off: c.off, all: c.on + c.off };
      const lim = limitFor(s.catId);
      const onEx = lim.on != null && a.on > lim.on;
      const offEx = lim.off != null && a.off > lim.off;
      const allEx = lim.all != null && a.all > lim.all;
      const reasons = [], msgs = [];
      if (onEx) { reasons.push(`On-stage ${a.on}/${lim.on}`); msgs.push('On-stage limit exceeded'); }
      if (offEx) { reasons.push(`Off-stage ${a.off}/${lim.off}`); msgs.push('Off-stage limit exceeded'); }
      if (allEx) { reasons.push(`Overall ${a.all}/${lim.all}`); msgs.push('Overall limit exceeded'); }
      return { s, a, lim, onEx, offEx, allEx, exceeded: onEx || offEx || allEx, reasons, msgs };
    });
  }
  const exceededCount = () => alertRows().filter(r => r.exceeded).length;

  /* ---------- Small view helpers ---------- */
  function opts(items, selected, placeholder, extra) {
    let h = placeholder != null ? `<option value="">${esc(placeholder)}</option>` : '';
    if (extra) h += extra.map(e => `<option value="${esc(e.id)}"${e.id === selected ? ' selected' : ''}>${esc(e.name)}</option>`).join('');
    h += items.map(i => `<option value="${esc(i.id)}"${i.id === selected ? ' selected' : ''}>${esc(i.name)}</option>`).join('');
    return h;
  }
  const pageHead = (title, sub, actions = '') =>
    `<div class="page-head"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div><div class="actions">${actions}</div></div>`;
  const empty = (title, text, btn = '') => `<div class="empty"><h3>${esc(title)}</h3><p>${esc(text)}</p>${btn}</div>`;
  const field = (label, inner, hint = '') => `<div class="field"><label>${label}</label>${inner}${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
  const rowBtns = (kind, id) =>
    `<div class="row-actions"><button class="icon-btn" title="Edit" aria-label="Edit" data-action="edit-${kind}" data-id="${esc(id)}">${icon('edit')}</button>` +
    `<button class="icon-btn danger" title="Delete" aria-label="Delete" data-action="delete-${kind}" data-id="${esc(id)}">${icon('trash')}</button></div>`;
  const stageBadge = s => `<span class="badge ${s === 'on' ? 'green' : 'blue'}">${s === 'on' ? 'On-stage' : 'Off-stage'}</span>`;
  const typeLabel = t => t === 'group' ? 'Group' : 'Individual';
  // Programme name with its category and type underneath (used wherever a programme is listed)
  const progLabel = p => `<div class="strong">${esc(p.name)}</div><div class="prog-sub"><span class="badge sm">${esc(catName(p.catId))}</span><span class="badge sm ${p.type === 'group' ? 'violet' : ''}">${typeLabel(p.type)}</span></div>`;
  const progText = p => `${p.name} — ${catName(p.catId)} · ${typeLabel(p.type)} · ${stageWord(p.stage)}`;

  /* ---------- Toasts & Modals ---------- */
  function toast(msg, type = 'success') {
    const el = document.createElement('div');
    el.className = 'toast ' + (type === 'error' ? 'error' : '');
    el.textContent = msg;
    $('#toast-root').appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }

  function openModal({ title, body, submitLabel = 'Save', onSubmit, onOpen, wide = false, danger = false }) {
    $('#modal-root').innerHTML = `
      <div class="overlay" data-overlay>
        <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <div class="modal-head"><h3>${esc(title)}</h3><button type="button" class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div>
          <form id="modal-form" novalidate>
            <div class="modal-body">${body}<div class="form-error" id="form-error" hidden></div></div>
            <div class="modal-foot">
              <button type="button" class="btn" data-close>Cancel</button>
              <button type="submit" class="btn ${danger ? 'danger' : 'primary'}" id="modal-submit">${esc(submitLabel)}</button>
            </div>
          </form>
        </div>
      </div>`;
    const form = $('#modal-form');
    const fail = msg => { const e = $('#form-error'); e.textContent = msg; e.hidden = false; };
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      $('#form-error').hidden = true;
      if (onSubmit(form, fail) === true) closeModal();
    });
    if (onOpen) onOpen(form);
    const first = $('input:not([disabled]),select:not([disabled]),textarea', form);
    if (first) first.focus();
  }

  function confirmDialog({ title, message, confirmLabel = 'Delete', onConfirm }) {
    openModal({
      title, submitLabel: confirmLabel, danger: true,
      body: `<p class="confirm-text">${message}</p>`,
      onSubmit() { onConfirm(); return true; }
    });
  }

  /* ---------- Views ---------- */
  const TITLES = { dashboard: 'Dashboard', category: 'Category', team: 'Team', students: 'Students', programs: 'Programs', assignment: 'Program Assignment', settings: 'Settings', alert: 'Alert' };
  const NAV = ['dashboard', 'category', 'team', 'students', 'programs', 'assignment', 'settings', 'alert'];

  function viewDashboard() {
    const on = state.programs.filter(p => p.stage === 'on').length;
    const off = state.programs.length - on;
    const ex = alertRows().filter(r => r.exceeded);
    const stat = (l, v, cls = '') => `<div class="card stat ${cls}"><div class="label">${l}</div><div class="value">${v}</div></div>`;
    const recentS = [...state.students].reverse().slice(0, 5);
    const recentP = [...state.programs].reverse().slice(0, 5);
    return `
      ${pageHead('Dashboard', 'Overview of your fest setup.')}
      <div class="quick">
        <button class="btn primary" data-action="add-student">${icon('plus')}Add student</button>
        <button class="btn" data-action="bulk-students">${icon('userplus')}Bulk add students</button>
        <button class="btn" data-action="goto" data-to="assignment">${icon('assignment')}Program assignment</button>
        <button class="btn" data-action="add-program">${icon('plus')}Add program</button>
        <button class="btn" data-action="add-team">${icon('plus')}Add team</button>
        <button class="btn" data-action="add-category">${icon('plus')}Add category</button>
      </div>
      <div class="stats">
        ${stat('Categories', state.categories.length)}
        ${stat('Teams', state.teams.length)}
        ${stat('Students', state.students.length)}
        ${stat('Programs', state.programs.length)}
        ${stat('On-stage programs', on)}
        ${stat('Off-stage programs', off)}
        ${stat('Over limit', ex.length, ex.length ? 'danger' : '')}
      </div>
      <div class="grid-2" style="margin-top:0">
        <div class="card">
          <div class="card-head"><h2>Recently added students</h2><a href="#students">View all</a></div>
          ${recentS.length ? `<ul class="mini-list">${recentS.map(s => `<li><div><div class="strong">${esc(s.name)}</div><div class="sub">${esc(teamName(s.teamId))}</div></div><span class="badge">${esc(catName(s.catId))}</span></li>`).join('')}</ul>` : empty('No students yet', 'Add your first student.')}
        </div>
        <div class="card">
          <div class="card-head"><h2>Recently added programs</h2><a href="#programs">View all</a></div>
          ${recentP.length ? `<ul class="mini-list">${recentP.map(p => `<li><div>${progLabel(p)}</div>${stageBadge(p.stage)}</li>`).join('')}</ul>` : empty('No programs yet', 'Create your first program.')}
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-head"><h2>Alert summary</h2><a href="#alert">Open alerts</a></div>
        ${ex.length ? `<ul class="mini-list">${ex.slice(0, 5).map(r => `<li><div><div class="strong">${esc(r.s.name)}</div><div class="sub">${esc(catName(r.s.catId))} · ${esc(teamName(r.s.teamId))}</div></div><span class="badge red">${esc(r.reasons.join(' · '))}</span></li>`).join('')}</ul>`
          : empty('All clear', 'No student has exceeded a participation limit.')}
      </div>`;
  }

  function viewCategory() {
    const rows = state.categories.map(c => `
      <tr>
        <td data-label="Category" class="strong">${esc(c.name)}</td>
        <td data-label="Students" class="num">${state.students.filter(s => s.catId === c.id).length}</td>
        <td data-label="Programs" class="num">${state.programs.filter(p => p.catId === c.id).length}</td>
        <td class="actions-cell">${rowBtns('category', c.id)}</td>
      </tr>`).join('');
    return `
      ${pageHead('Category', 'Manage fest categories.', `<button class="btn primary" data-action="add-category">${icon('plus')}Add category</button>`)}
      <div class="notice info" style="margin-bottom:14px">The <b>All</b> category is built in. It is available for general programs and cannot be added, edited or deleted.</div>
      <div class="card"><div class="table-wrap"><table class="cards">
        <thead><tr><th>Category</th><th class="num">Students</th><th class="num">Programs</th><th></th></tr></thead>
        <tbody>
          <tr><td data-label="Category" class="strong">All <span class="badge green">Default</span></td><td data-label="Students" class="num muted">—</td><td data-label="Programs" class="num">${state.programs.filter(p => p.catId === ALL_ID).length}</td><td></td></tr>
          ${rows}
        </tbody></table></div>
        ${state.categories.length ? '' : empty('No categories yet', 'Add a category such as Senior or Junior.', `<button class="btn primary" data-action="add-category">${icon('plus')}Add category</button>`)}
      </div>`;
  }

  function viewTeam() {
    const rows = state.teams.map(t => `
      <tr>
        <td data-label="Team" class="strong">${esc(t.name)}</td>
        <td data-label="Students" class="num">${state.students.filter(s => s.teamId === t.id).length}</td>
        <td class="actions-cell">${rowBtns('team', t.id)}</td>
      </tr>`).join('');
    return `
      ${pageHead('Team', 'Manage participating teams.', `<button class="btn primary" data-action="add-team">${icon('plus')}Add team</button>`)}
      <div class="card">
        ${state.teams.length ? `<div class="table-wrap"><table class="cards"><thead><tr><th>Team</th><th class="num">Students</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
          : empty('No teams yet', 'Add the teams taking part in the fest.', `<button class="btn primary" data-action="add-team">${icon('plus')}Add team</button>`)}
      </div>`;
  }

  function studentList() {
    const q = ui.sSearch.trim().toLowerCase();
    const list = state.students.filter(s =>
      (!q || s.name.toLowerCase().includes(q)) && (!ui.sCat || s.catId === ui.sCat) && (!ui.sTeam || s.teamId === ui.sTeam));
    if (!state.students.length) return empty('No students yet', 'Add students one by one or in bulk.', `<button class="btn primary" data-action="bulk-students">${icon('userplus')}Bulk add students</button>`);
    if (!list.length) return empty('No matching students', 'Try changing the search or filters.');
    return `<div class="table-wrap"><table class="cards"><thead><tr><th>Student</th><th>Category</th><th>Team</th><th></th></tr></thead><tbody>
      ${list.map(s => `<tr><td data-label="Student" class="strong">${esc(s.name)}</td><td data-label="Category">${esc(catName(s.catId))}</td><td data-label="Team">${esc(teamName(s.teamId))}</td><td class="actions-cell">${rowBtns('student', s.id)}</td></tr>`).join('')}
      </tbody></table></div><div class="list-meta">Showing ${list.length} of ${state.students.length}</div>`;
  }
  function viewStudents() {
    return `
      ${pageHead('Students', 'Manage all fest participants.', `<button class="btn" data-action="bulk-students">${icon('userplus')}Bulk add</button><button class="btn primary" data-action="add-student">${icon('plus')}Add student</button>`)}
      <div class="card">
        <div class="toolbar">
          <div class="search">${icon('search')}<input class="input" placeholder="Search students…" data-filter="sSearch" value="${esc(ui.sSearch)}"></div>
          <select class="select" data-filter="sCat">${opts(state.categories, ui.sCat, 'All categories')}</select>
          <select class="select" data-filter="sTeam">${opts(state.teams, ui.sTeam, 'All teams')}</select>
        </div>
        <div id="list">${studentList()}</div>
      </div>`;
  }

  function assignedCell(p) {
    const a = progAssigned(p.id);
    if (p.type === 'group') {
      const l = a[0] && state.students.find(x => x.id === a[0].studentId);
      return l ? `<span class="small">Leader: <b>${esc(l.name)}</b></span>` : '<span class="muted small">No leader yet</span>';
    }
    return a.length ? `<span class="badge green">${plural(a.length, 'student')}</span>` : '<span class="muted small">None</span>';
  }
  function programList() {
    const q = ui.pSearch.trim().toLowerCase();
    const list = state.programs.filter(p =>
      (!q || p.name.toLowerCase().includes(q)) && (!ui.pCat || p.catId === ui.pCat) && (!ui.pStage || p.stage === ui.pStage) && (!ui.pType || p.type === ui.pType));
    if (!state.programs.length) return empty('No programs yet', 'Create the competitions for your fest.', `<button class="btn primary" data-action="add-program">${icon('plus')}Add program</button>`);
    if (!list.length) return empty('No matching programs', 'Try changing the search or filters.');
    return `<div class="table-wrap"><table class="cards"><thead><tr><th>Program</th><th>Stage</th><th>Grading rule</th><th>Assigned</th><th></th></tr></thead><tbody>
      ${list.map(p => `<tr>
        <td data-label="Program">${progLabel(p)}</td>
        <td data-label="Stage">${stageBadge(p.stage)}</td>
        <td data-label="Grading rule">${getRule(p.rule) ? `Rule ${p.rule}` : `<span class="badge red">Rule ${esc(p.rule)} missing</span>`}</td>
        <td data-label="Assigned">${assignedCell(p)}</td>
        <td class="actions-cell">${rowBtns('program', p.id)}</td></tr>`).join('')}
      </tbody></table></div><div class="list-meta">Showing ${list.length} of ${state.programs.length}</div>`;
  }
  function viewPrograms() {
    return `
      ${pageHead('Programs', 'Manage fest competitions and programs.', `<button class="btn primary" data-action="add-program">${icon('plus')}Add program</button>`)}
      <div class="card">
        <div class="toolbar">
          <div class="search">${icon('search')}<input class="input" placeholder="Search programs…" data-filter="pSearch" value="${esc(ui.pSearch)}"></div>
          <select class="select" data-filter="pCat">${opts(state.categories, ui.pCat, 'All categories', [{ id: ALL_ID, name: 'All (general)' }])}</select>
          <select class="select" data-filter="pStage"><option value="">Any stage</option><option value="on"${ui.pStage === 'on' ? ' selected' : ''}>On-stage</option><option value="off"${ui.pStage === 'off' ? ' selected' : ''}>Off-stage</option></select>
          <select class="select" data-filter="pType"><option value="">Any type</option><option value="individual"${ui.pType === 'individual' ? ' selected' : ''}>Individual</option><option value="group"${ui.pType === 'group' ? ' selected' : ''}>Group</option></select>
        </div>
        <div id="list">${programList()}</div>
      </div>`;
  }

  function viewSettings() {
    return `
      ${pageHead('Settings', 'Participation limits and grade points.')}
      <div class="tabs">
        <button class="tab ${ui.settingsTab === 'limits' ? 'active' : ''}" data-action="tab" data-tab="limits">Participation limits</button>
        <button class="tab ${ui.settingsTab === 'grades' ? 'active' : ''}" data-action="tab" data-tab="grades">Grade points</button>
      </div>
      ${ui.settingsTab === 'limits' ? settingsLimits() : settingsGrades()}`;
  }

  function limitCell(cat, kind) {
    const v = limitRaw(cat.id)[kind];
    const unl = v == null;
    return `<div class="limit-cell">
      <input class="input" type="number" min="0" step="1" data-limit="${kind}" data-cat="${cat.id}" value="${unl ? '' : v}" placeholder="${unl ? '∞' : ''}" ${unl ? 'disabled' : ''} aria-label="${esc(cat.name)} ${kind === 'on' ? 'on-stage' : kind === 'off' ? 'off-stage' : 'overall'} limit">
      <button type="button" class="toggle ${unl ? 'on' : ''}" data-action="toggle-unlimited" data-cat="${cat.id}" data-kind="${kind}" aria-pressed="${unl}">${unl ? icon('check') : ''}Unlimited</button>
    </div>`;
  }
  function settingsLimits() {
    if (!state.categories.length) return `<div class="card">${empty('No categories yet', 'Create a category first to set its participation limits.', `<button class="btn primary" data-action="goto" data-to="category">Go to Category</button>`)}</div>`;
    const rows = state.categories.map(c => {
      const m = limitRaw(c.id).mode;
      const seg = `<div class="seg" role="group" aria-label="Limit type for ${esc(c.name)}">
        <button type="button" class="${m === 'split' ? 'active' : ''}" aria-pressed="${m === 'split'}" data-action="set-limit-mode" data-cat="${c.id}" data-mode="split">On / Off-stage</button>
        <button type="button" class="${m === 'overall' ? 'active' : ''}" aria-pressed="${m === 'overall'}" data-action="set-limit-mode" data-cat="${c.id}" data-mode="overall">Overall</button></div>`;
      const body = m === 'split'
        ? `<div class="limit-group"><div><div class="limit-label">On-stage</div>${limitCell(c, 'on')}</div><div><div class="limit-label">Off-stage</div>${limitCell(c, 'off')}</div></div>`
        : `<div class="limit-group"><div><div class="limit-label">Overall (on-stage + off-stage)</div>${limitCell(c, 'all')}</div></div>`;
      return `<tr><td data-label="Category" class="strong">${esc(c.name)}</td><td data-label="Limit type">${seg}</td><td data-label="Limits">${body}</td></tr>`;
    }).join('');
    return `
      <div class="notice info" style="margin-bottom:14px">Choose one limit type for each category: either separate <b>On-stage</b> and <b>Off-stage</b> limits, or a single <b>Overall</b> limit for all programmes combined. “Unlimited” means no restriction. New categories start with On / Off-stage. The general “All” category is not listed here.</div>
      <div class="card"><div class="table-wrap"><table class="cards">
        <thead><tr><th>Category</th><th>Limit type</th><th>Limits</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div></div>`;
  }

  function settingsGrades() {
    const rules = [...state.rules].sort((a, b) => a.number - b.number);
    const head = `<div class="actions" style="margin-bottom:14px"><button class="btn primary" data-action="add-rule">${icon('plus')}Add grading rule</button></div>`;
    if (!rules.length) return head + `<div class="card">${empty('No grading rules yet', 'Programs need a grading rule. Create one to get started.')}</div>`;
    return head + `<div class="rule-grid">${rules.map(r => {
      const used = state.programs.filter(p => p.rule === r.number).length;
      const grades = [...r.grades].sort((a, b) => b.min - a.min);
      return `<div class="card">
        <div class="card-head"><div class="rule-title"><h2>Rule ${r.number}</h2><span class="badge">${plural(used, 'program')}</span></div>${rowBtns('rule', r.number)}</div>
        <div class="table-wrap"><table><thead><tr><th>Grade</th><th class="num">Min mark</th><th class="num">Grade point</th></tr></thead>
        <tbody>${grades.map(g => `<tr><td class="strong">${esc(g.grade)}</td><td class="num">${g.min}</td><td class="num">${g.point}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
    }).join('')}</div>`;
  }

  function alertList() {
    const q = ui.aSearch.trim().toLowerCase();
    let rows = alertRows().filter(r =>
      (!q || r.s.name.toLowerCase().includes(q)) && (!ui.aTeam || r.s.teamId === ui.aTeam) && (!ui.aCat || r.s.catId === ui.aCat) &&
      (!ui.aStatus || (ui.aStatus === 'exceeded' ? r.exceeded : !r.exceeded)));
    if (!state.students.length) return empty('No students yet', 'Add students to see their participation here.');
    if (!rows.length) return empty('No matching students', 'Try changing the search or filters.');
    rows.sort((a, b) => Number(b.exceeded) - Number(a.exceeded));
    const cnt = (n, lim, ex, na) => na ? `<span>${n}</span> <span class="muted small">/ —</span>` : `<span class="${ex ? 'over' : ''}">${n}</span> <span class="muted small">/ ${lim == null ? 'Unlimited' : lim}</span>`;
    return `<div class="table-wrap"><table class="cards"><thead><tr><th>Student</th><th>Team</th><th>Category</th><th class="num">On-stage</th><th class="num">Off-stage</th><th class="num">Overall</th><th>Status</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="${r.exceeded ? 'row-alert' : ''}">
        <td data-label="Student" class="strong">${esc(r.s.name)}</td>
        <td data-label="Team">${esc(teamName(r.s.teamId))}</td>
        <td data-label="Category">${esc(catName(r.s.catId))}</td>
        <td data-label="On-stage" class="num">${cnt(r.a.on, r.lim.on, r.onEx, r.lim.mode === 'overall')}</td>
        <td data-label="Off-stage" class="num">${cnt(r.a.off, r.lim.off, r.offEx, r.lim.mode === 'overall')}</td>
        <td data-label="Overall" class="num">${cnt(r.a.all, r.lim.all, r.allEx, r.lim.mode !== 'overall')}</td>
        <td data-label="Status">${r.exceeded ? `<span class="badge red">Exceeded</span><div class="small over" style="margin-top:3px">${r.msgs.join('<br>')}</div>` : '<span class="badge green">Normal</span>'}</td>
      </tr>`).join('')}</tbody></table></div><div class="list-meta">Showing ${rows.length} of ${state.students.length}</div>`;
  }
  function viewAlert() {
    const all = alertRows();
    const ex = all.filter(r => r.exceeded).length;
    return `
      ${pageHead('Alert', 'Students who exceed their category’s participation limits.')}
      <div class="notice info" style="margin-bottom:14px">Counts combine sample participation data (from other panels, coming later) with assignments made on the Program Assignment page.</div>
      <div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div class="card stat"><div class="label">Students</div><div class="value">${all.length}</div></div>
        <div class="card stat ${ex ? 'danger' : ''}"><div class="label">Exceeded</div><div class="value">${ex}</div></div>
        <div class="card stat"><div class="label">Normal</div><div class="value">${all.length - ex}</div></div>
      </div>
      <div class="card">
        <div class="toolbar">
          <div class="search">${icon('search')}<input class="input" placeholder="Search students…" data-filter="aSearch" value="${esc(ui.aSearch)}"></div>
          <select class="select" data-filter="aStatus"><option value="">Any status</option><option value="exceeded"${ui.aStatus === 'exceeded' ? ' selected' : ''}>Exceeded</option><option value="normal"${ui.aStatus === 'normal' ? ' selected' : ''}>Normal</option></select>
          <select class="select" data-filter="aCat">${opts(state.categories, ui.aCat, 'All categories')}</select>
          <select class="select" data-filter="aTeam">${opts(state.teams, ui.aTeam, 'All teams')}</select>
        </div>
        <div id="list">${alertList()}</div>
      </div>`;
  }

  /* ---------- Program Assignment ---------- */
  function normalizeAssign() {
    if (ui.asCat && ui.asCat !== ALL_ID && !state.categories.some(c => c.id === ui.asCat)) ui.asCat = '';
    const p = ui.asProg ? progById(ui.asProg) : null;
    if (!ui.asCat || !p || p.catId !== ui.asCat) ui.asProg = '';
    if (!ui.asProg) ui.asSel = [];
  }
  const asPool = () => ui.asCat === ALL_ID ? state.students : state.students.filter(s => s.catId === ui.asCat);
  function checkLimit(s, p) {
    const cn = studentCounts(s.id), L = limitFor(s.catId);
    const cur = cn[p.stage], lim = L[p.stage], total = cn.on + cn.off;
    const problems = [];
    if (lim != null && cur + 1 > lim) problems.push({ kind: p.stage, label: stageWord(p.stage), cur, lim });
    if (L.all != null && total + 1 > L.all) problems.push({ kind: 'all', label: 'Overall', cur: total, lim: L.all });
    return { cur, lim, total, allLim: L.all, mode: L.mode, label: stageWord(p.stage), problems, blocked: problems.length > 0 };
  }
  const asMatch = s => { const q = ui.asSearch.trim().toLowerCase(); return !q || s.name.toLowerCase().includes(q) || teamName(s.teamId).toLowerCase().includes(q); };
  function asUnassigned(p) {
    const ids = new Set(progAssigned(p.id).map(a => a.studentId));
    return asPool().filter(s => !ids.has(s.id)).map(s => ({ s, c: checkLimit(s, p) }));
  }

  function viewAssignment() {
    normalizeAssign();
    const progs = ui.asCat ? state.programs.filter(p => p.catId === ui.asCat) : [];
    const progOpts = progs.map(p => `<option value="${esc(p.id)}"${p.id === ui.asProg ? ' selected' : ''}>${esc(progText(p))}</option>`).join('');
    const progPlaceholder = !ui.asCat ? 'Select a category first' : progs.length ? 'Select programme' : 'No programmes in this category';
    return `
      ${pageHead('Program Assignment', 'Assign students to programmes. Group programmes take one group leader.')}
      <div class="card" style="margin-bottom:16px">
        <div class="as-controls">
          ${field('1. Category', `<select class="select" data-as="cat">${opts(state.categories, ui.asCat, 'Select category', [{ id: ALL_ID, name: 'All (general)' }])}</select>`)}
          ${field('2. Programme', `<select class="select" data-as="prog" ${progs.length ? '' : 'disabled'}><option value="">${progPlaceholder}</option>${progOpts}</select>`)}
        </div>
        ${ui.asProg ? `<div class="toolbar" style="border-bottom:0;border-top:1px solid var(--border)"><div class="search">${icon('search')}<input class="input" placeholder="Search students or teams…" data-filter="asSearch" value="${esc(ui.asSearch)}"></div></div>` : ''}
      </div>
      <div id="list">${assignmentPanels()}</div>`;
  }

  function assignmentPanels() {
    normalizeAssign();
    if (!ui.asCat) return `<div class="card">${empty('Start by choosing a category', 'Pick a category, then a programme, to see its students.')}</div>`;
    const p = ui.asProg ? progById(ui.asProg) : null;
    if (!p) {
      const has = state.programs.some(x => x.catId === ui.asCat);
      return `<div class="card">${has ? empty('Choose a programme', 'Select a programme to assign students to it.')
        : empty('No programmes in this category', 'Create a programme for this category first.', `<button class="btn primary" data-action="goto" data-to="programs">Go to Programs</button>`)}</div>`;
    }
    const group = p.type === 'group';
    const asg = progAssigned(p.id);
    const leaderTaken = group && asg.length > 0;
    const unassigned = asUnassigned(p);
    const eligible = new Set(unassigned.filter(x => !x.c.blocked).map(x => x.s.id));
    ui.asSel = ui.asSel.filter(id => eligible.has(id) && !leaderTaken);
    const visible = unassigned.filter(x => asMatch(x.s));
    const visEligible = visible.filter(x => !x.c.blocked);
    const blockedAll = unassigned.filter(x => x.c.blocked).length;
    const blockedLabels = [...new Set(unassigned.filter(x => x.c.blocked).flatMap(x => x.c.problems.map(y => y.label)))];
    const allSel = visEligible.length > 0 && visEligible.every(x => ui.asSel.includes(x.s.id));
    const usage = (c, f) => c.mode === 'overall'
      ? `<div><span class="${f.all ? 'over' : ''}">Overall ${c.total}</span><span class="muted"> / ${limWord(c.allLim)}</span></div>`
      : `<div><span class="${f.stage ? 'over' : ''}">${c.label} ${c.cur}</span><span class="muted"> / ${limWord(c.lim)}</span></div>`;
    const availFlags = c => ({ stage: c.problems.some(x => x.kind !== 'all'), all: c.problems.some(x => x.kind === 'all') });
    const heldFlags = c => ({ stage: c.lim != null && c.cur > c.lim, all: c.allLim != null && c.total > c.allLim });
    const limitText = ui.asCat === ALL_ID ? 'Limits follow each student’s own category.'
      : (() => { const L = limitFor(ui.asCat); return L.mode === 'overall' ? `${catName(ui.asCat)} limit — Overall: ${limWord(L.all)}` : `${catName(ui.asCat)} limits — On-stage: ${limWord(L.on)} · Off-stage: ${limWord(L.off)}`; })();

    const availRows = visible.map(({ s, c }) => {
      const sel = ui.asSel.includes(s.id);
      const dis = c.blocked || leaderTaken;
      return `<label class="pick-row ${sel ? 'selected' : ''} ${c.blocked ? 'blocked' : ''}">
        <input type="${group ? 'radio' : 'checkbox'}" name="as-pick" data-as-pick="${esc(s.id)}" ${sel ? 'checked' : ''} ${dis ? 'disabled' : ''}>
        <div class="pick-main"><div class="strong">${esc(s.name)}</div><div class="muted small">${esc(catName(s.catId))} · ${esc(teamName(s.teamId))}</div></div>
        <div class="pick-side">${usage(c, availFlags(c))}${c.blocked ? `<div><span class="badge red sm">${esc(c.problems.map(x => x.label).join(' + '))} limit reached</span></div>` : ''}</div>
      </label>`;
    }).join('');

    let availBody;
    if (!asPool().length) availBody = empty('No students in this category', 'Add students to this category first.', `<button class="btn primary" data-action="goto" data-to="students">Go to Students</button>`);
    else if (!unassigned.length) availBody = empty('Everyone is assigned', 'All students in this category are already assigned to this programme.');
    else if (!visible.length) availBody = empty('No matching students', 'Try a different search.');
    else availBody = `<div class="pick-list">${availRows}</div>`;

    const assignedStudents = asg.map(a => state.students.find(x => x.id === a.studentId)).filter(Boolean).filter(asMatch);
    const asgRows = assignedStudents.map(s => `<div class="pick-row static">
        <div class="pick-main"><div class="strong">${esc(s.name)}</div><div class="muted small">${esc(catName(s.catId))} · ${esc(teamName(s.teamId))}</div></div>
        <div class="pick-side">${group ? '<span class="badge violet sm">Group leader</span>' : (() => { const c = checkLimit(s, p); return usage(c, heldFlags(c)); })()}</div>
        <button class="btn sm" data-action="remove-assignment" data-pid="${esc(p.id)}" data-sid="${esc(s.id)}">Remove</button>
      </div>`).join('');
    let asgBody;
    if (!asg.length) asgBody = empty(group ? 'No group leader yet' : 'No students assigned yet', group ? 'Choose one student to lead this group.' : 'Select students on the left and click Assign.');
    else if (!assignedStudents.length) asgBody = empty('No matching students', 'Try a different search.');
    else asgBody = `<div class="pick-list">${asgRows}</div>`;

    const actions = group
      ? `<button class="btn primary sm" data-action="assign-selected" ${ui.asSel.length === 1 ? '' : 'disabled'}>Assign as group leader</button>
         ${ui.asSel.length ? `<button class="btn sm" data-action="as-clear">Clear</button>` : ''}`
      : `<button class="btn sm" data-action="as-select-all" ${visEligible.length ? '' : 'disabled'}>${allSel ? 'Clear selection' : 'Select all'}</button>
         <button class="btn primary sm" data-action="assign-selected" ${ui.asSel.length ? '' : 'disabled'}>Assign selected (${ui.asSel.length})</button>`;

    return `
      <div class="card" style="margin-bottom:16px"><div class="as-summary">
        <div>${progLabel(p)}</div>
        <div class="as-meta">${stageBadge(p.stage)}<span class="muted small">${esc(limitText)}</span></div>
      </div></div>
      <div class="grid-2" style="margin-top:0">
        <div class="card">
          <div class="card-head"><h2>Available students (${unassigned.length})</h2></div>
          ${group ? `<div class="notice info" style="margin:12px 16px 0">${leaderTaken ? 'This group already has a leader. Remove the current leader to choose someone else.' : 'Group programme: pick <b>one</b> student as the group leader. They represent the whole group.'}</div>` : ''}
          ${blockedAll ? `<div class="notice" style="margin:12px 16px 0">${icon('alert')} ${plural(blockedAll, 'student')} can’t be assigned — it would exceed their ${blockedLabels.join(' / ').toLowerCase()} participation limit.</div>` : ''}
          <div class="panel-actions" style="margin-top:12px">${actions}</div>
          ${availBody}
        </div>
        <div class="card">
          <div class="card-head"><h2>${group ? 'Group leader' : `Assigned students (${asg.length})`}</h2></div>
          ${asgBody}
        </div>
      </div>`;
  }

  /* ---------- Router / render ---------- */
  const routes = { dashboard: viewDashboard, category: viewCategory, team: viewTeam, students: viewStudents, programs: viewPrograms, assignment: viewAssignment, settings: viewSettings, alert: viewAlert };
  const currentRoute = () => { const r = location.hash.replace('#', ''); return routes[r] ? r : 'dashboard'; };
  let lastRoute = null;

  function renderNav() {
    const cur = currentRoute();
    const ex = exceededCount();
    $('#nav').innerHTML = NAV.map(r => `<a href="#${r}" class="${r === cur ? 'active' : ''}">${icon(r)}<span>${TITLES[r]}</span>${r === 'alert' && ex ? `<span class="badge-count">${ex}</span>` : ''}</a>`).join('');
  }
  function render() {
    const r = currentRoute();
    $('#view').innerHTML = routes[r]();
    $('#topbar-title').textContent = TITLES[r];
    document.title = `${TITLES[r]} · Fest Admin`;
    renderNav();
    if (lastRoute !== r) { window.scrollTo(0, 0); lastRoute = r; }
  }
  function refreshList() {
    const r = currentRoute();
    const el = $('#list');
    if (!el) return;
    el.innerHTML = r === 'students' ? studentList() : r === 'programs' ? programList() : r === 'assignment' ? assignmentPanels() : alertList();
  }

  /* ---------- Form dialogs ---------- */
  const nameTaken = (list, name, exceptId) => list.some(i => i.name.toLowerCase() === name.toLowerCase() && i.id !== exceptId);

  function categoryForm(cat) {
    openModal({
      title: cat ? 'Edit category' : 'Add category',
      body: field('Category name', `<input class="input" name="name" maxlength="40" value="${esc(cat?.name || '')}" placeholder="e.g. Senior" required>`),
      onSubmit(f, fail) {
        const name = f.name.value.trim();
        if (!name) return fail('Please enter a category name.');
        if (name.toLowerCase() === 'all') return fail('“All” is a built-in category and cannot be created manually.');
        if (nameTaken(state.categories, name, cat?.id)) return fail('A category with this name already exists.');
        if (cat) cat.name = name;
        else { const c = { id: uid('c'), name }; state.categories.push(c); state.limits[c.id] = { mode: 'split', on: null, off: null, all: null }; }
        toast(cat ? 'Category updated.' : 'Category added.');
        render(); return true;
      }
    });
  }

  function teamForm(team) {
    openModal({
      title: team ? 'Edit team' : 'Add team',
      body: field('Team name', `<input class="input" name="name" maxlength="40" value="${esc(team?.name || '')}" placeholder="e.g. Team D" required>`),
      onSubmit(f, fail) {
        const name = f.name.value.trim();
        if (!name) return fail('Please enter a team name.');
        if (nameTaken(state.teams, name, team?.id)) return fail('A team with this name already exists.');
        if (team) team.name = name; else state.teams.push({ id: uid('t'), name });
        toast(team ? 'Team updated.' : 'Team added.');
        render(); return true;
      }
    });
  }

  function missingPrereq(needCats = true, needTeams = true) {
    if (needCats && !state.categories.length) { toast('Create a category first.', 'error'); location.hash = '#category'; return true; }
    if (needTeams && !state.teams.length) { toast('Create a team first.', 'error'); location.hash = '#team'; return true; }
    return false;
  }

  function studentForm(st) {
    if (missingPrereq()) return;
    openModal({
      title: st ? 'Edit student' : 'Add student',
      body: field('Student name', `<input class="input" name="name" maxlength="60" value="${esc(st?.name || '')}" placeholder="Full name" required>`) +
        `<div class="form-row">${field('Category', `<select class="select" name="cat">${opts(state.categories, st?.catId, 'Select category')}</select>`)}${field('Team', `<select class="select" name="team">${opts(state.teams, st?.teamId, 'Select team')}</select>`)}</div>`,
      onSubmit(f, fail) {
        const name = f.name.value.trim().replace(/\s+/g, ' ');
        if (!name) return fail('Please enter the student’s name.');
        if (!f.cat.value) return fail('Please select a category.');
        if (!f.team.value) return fail('Please select a team.');
        if (st && f.cat.value !== st.catId && studentAssignments(st.id).length) return fail('This student has programme assignments. Remove them on the Program Assignment page before changing the category.');
        if (st) { st.name = name; st.catId = f.cat.value; st.teamId = f.team.value; }
        else { const s = { id: uid('s'), name, catId: f.cat.value, teamId: f.team.value }; state.students.push(s); state.activity[s.id] = { on: 0, off: 0 }; }
        toast(st ? 'Student updated.' : 'Student added.');
        render(); return true;
      }
    });
  }

  const parseNames = txt => txt.split(/\r?\n/).map(l => l.trim().replace(/\s+/g, ' ')).filter(Boolean);

  function bulkForm() {
    if (missingPrereq()) return;
    openModal({
      title: 'Bulk add students', submitLabel: 'Save Students', wide: true,
      body: `<div class="form-row">${field('Category', `<select class="select" name="cat">${opts(state.categories, '', 'Select category')}</select>`)}${field('Team', `<select class="select" name="team">${opts(state.teams, '', 'Select team')}</select>`)}</div>` +
        field('Student names', `<textarea class="textarea" name="names" placeholder="Ahmed Ali&#10;Mohammed Shamil&#10;Abdul Rahman&#10;Safwan"></textarea>`, 'Type one name per line. Press Enter to move to the next line. Blank lines are ignored.') +
        `<div class="count-box zero" id="bulk-count">0 students will be added</div>`,
      onOpen(f) {
        const upd = () => {
          const n = parseNames(f.names.value).length;
          const box = $('#bulk-count');
          box.textContent = `${plural(n, 'student')} will be added`;
          box.classList.toggle('zero', n === 0);
        };
        f.names.addEventListener('input', upd);
      },
      onSubmit(f, fail) {
        if (!f.cat.value) return fail('Please select a category.');
        if (!f.team.value) return fail('Please select a team.');
        const names = parseNames(f.names.value);
        if (!names.length) return fail('Enter at least one student name.');
        names.forEach(name => { const s = { id: uid('s'), name, catId: f.cat.value, teamId: f.team.value }; state.students.push(s); state.activity[s.id] = { on: 0, off: 0 }; });
        toast(`${plural(names.length, 'student')} added to ${catName(f.cat.value)} · ${teamName(f.team.value)}.`);
        render(); return true;
      }
    });
  }

  function programForm(pr) {
    if (!state.categories.length) toast('Tip: you can use the general “All” category, or create categories first.');
    const noRules = !state.rules.length;
    openModal({
      title: pr ? 'Edit program' : 'Add program',
      body: field('Program name', `<input class="input" name="name" maxlength="60" value="${esc(pr?.name || '')}" placeholder="e.g. Light Music" required>`) +
        field('Category', `<select class="select" name="cat">${opts(state.categories, pr?.catId, 'Select category', [{ id: ALL_ID, name: 'All (general)' }])}</select>`) +
        `<div class="form-row">
          ${field('Stage type', `<select class="select" name="stage"><option value="">Select stage</option><option value="on"${pr?.stage === 'on' ? ' selected' : ''}>On-stage</option><option value="off"${pr?.stage === 'off' ? ' selected' : ''}>Off-stage</option></select>`)}
          ${field('Program type', `<select class="select" name="type"><option value="">Select type</option><option value="individual"${pr?.type === 'individual' ? ' selected' : ''}>Individual programme</option><option value="group"${pr?.type === 'group' ? ' selected' : ''}>Group programme</option></select>`)}
        </div>` +
        (noRules
          ? `<div class="field"><label>Grading rule</label><div class="notice">No grading rules exist yet. Create one under Settings → Grade points before adding a program.</div><button type="button" class="btn sm" style="margin-top:8px" data-action="goto" data-to="settings" data-tab="grades">Go to Grade points</button></div>`
          : field('Grading rule', `<select class="select" name="rule"><option value="">Select grading rule</option>${[...state.rules].sort((a, b) => a.number - b.number).map(r => `<option value="${r.number}"${pr?.rule === r.number ? ' selected' : ''}>Rule ${r.number}</option>`).join('')}</select>`)),
      onSubmit(f, fail) {
        if (noRules) return fail('Create a grading rule in Settings first.');
        const name = f.name.value.trim();
        if (!name) return fail('Please enter a program name.');
        if (!f.cat.value) return fail('Please select a category.');
        if (!f.stage.value) return fail('Please select a stage type.');
        if (!f.type.value) return fail('Please select a program type.');
        if (!f.rule.value || !getRule(f.rule.value)) return fail('Please select an existing grading rule.');
        if (pr) {
          const n = progAssigned(pr.id).length;
          if (n && (f.cat.value !== pr.catId || f.stage.value !== pr.stage)) return fail('This programme has assigned students. Remove the assignments before changing its category or stage type.');
          if (n > 1 && f.type.value === 'group') return fail('A group programme can only have one assigned group leader. Remove the extra students first.');
        }
        const data = { name, catId: f.cat.value, stage: f.stage.value, type: f.type.value, rule: Number(f.rule.value) };
        if (pr) Object.assign(pr, data); else state.programs.push({ id: uid('p'), ...data });
        toast(pr ? 'Program updated.' : 'Program added.');
        render(); return true;
      }
    });
  }

  /* Grading rule editor */
  const gradeRowHTML = (r = { grade: '', min: '', point: '' }) =>
    `<tr><td><input class="input" data-f="grade" value="${esc(r.grade)}" placeholder="A+" maxlength="6"></td>
     <td><input class="input" data-f="min" type="number" min="0" max="100" step="any" value="${esc(r.min)}" placeholder="0–100"></td>
     <td><input class="input" data-f="point" type="number" step="any" value="${esc(r.point)}" placeholder="5"></td>
     <td><button type="button" class="icon-btn danger" data-rm-row title="Remove row" aria-label="Remove row">${icon('trash')}</button></td></tr>`;

  function ruleForm(rule) {
    const free = RULE_NUMBERS.filter(n => !getRule(n));
    if (!rule && !free.length) return toast('All rule numbers (1–10, 15, 20) are already in use.', 'error');
    const rows = rule ? [...rule.grades].sort((a, b) => b.min - a.min) : [{ grade: '', min: '', point: '' }];
    openModal({
      title: rule ? `Edit rule ${rule.number}` : 'Add grading rule', wide: true,
      body: field('Rule number', rule
        ? `<input class="input" value="Rule ${rule.number}" disabled>`
        : `<select class="select" name="number"><option value="">Select rule number</option>${free.map(n => `<option value="${n}">Rule ${n}</option>`).join('')}</select>`,
        rule ? '' : 'Each rule number can be used only once.') +
        `<table class="grade-table"><thead><tr><th>Grade</th><th>Minimum mark (of 100)</th><th>Grade point</th><th></th></tr></thead><tbody id="grade-rows">${rows.map(gradeRowHTML).join('')}</tbody></table>
         <button type="button" class="btn sm" id="add-grade-row" style="margin-top:8px">${icon('plus')}Add grade row</button>`,
      onOpen() {
        $('#add-grade-row').addEventListener('click', () => { $('#grade-rows').insertAdjacentHTML('beforeend', gradeRowHTML()); $$('#grade-rows tr:last-child input')[0].focus(); });
        $('#grade-rows').addEventListener('click', e => {
          const b = e.target.closest('[data-rm-row]'); if (!b) return;
          const tbody = $('#grade-rows');
          if (tbody.children.length === 1) { b.closest('tr').querySelectorAll('input').forEach(i => i.value = ''); return; }
          b.closest('tr').remove();
        });
      },
      onSubmit(f, fail) {
        let number = rule?.number;
        if (!rule) {
          number = Number(f.number.value);
          if (!number) return fail('Please select a rule number.');
          if (getRule(number)) return fail(`Rule ${number} already exists.`);
        }
        const raw = $$('#grade-rows tr').map(tr => ({
          grade: tr.querySelector('[data-f=grade]').value.trim(),
          min: tr.querySelector('[data-f=min]').value.trim(),
          point: tr.querySelector('[data-f=point]').value.trim()
        })).filter(r => r.grade || r.min || r.point);
        if (!raw.length) return fail('Add at least one grade row.');
        const grades = [], seenG = new Set(), seenM = new Set();
        for (let i = 0; i < raw.length; i++) {
          const r = raw[i], n = i + 1;
          if (!r.grade) return fail(`Row ${n}: enter a grade name.`);
          if (r.min === '' || !isFinite(Number(r.min))) return fail(`Row ${n}: minimum mark must be a number.`);
          const min = Number(r.min);
          if (min < 0 || min > 100) return fail(`Row ${n}: minimum mark must be between 0 and 100.`);
          if (r.point === '' || !isFinite(Number(r.point))) return fail(`Row ${n}: grade point must be a number.`);
          if (seenG.has(r.grade.toLowerCase())) return fail(`Row ${n}: grade “${r.grade}” is used more than once.`);
          if (seenM.has(min)) return fail(`Row ${n}: minimum mark ${min} conflicts with another row.`);
          seenG.add(r.grade.toLowerCase()); seenM.add(min);
          grades.push({ grade: r.grade, min, point: Number(r.point) });
        }
        grades.sort((a, b) => b.min - a.min);
        if (rule) rule.grades = grades; else state.rules.push({ number, grades });
        toast(rule ? `Rule ${number} updated.` : `Rule ${number} created.`);
        render(); return true;
      }
    });
  }

  /* ---------- Actions ---------- */
  const find = (list, id) => list.find(i => i.id === id);
  const actions = {
    'toggle-nav'() { document.body.classList.toggle('nav-open'); },
    goto(el) { if (el.dataset.tab) ui.settingsTab = el.dataset.tab; closeModal(); const to = el.dataset.to; if (location.hash === '#' + to) render(); else location.hash = '#' + to; },
    tab(el) { ui.settingsTab = el.dataset.tab; render(); },

    'add-category'() { categoryForm(); },
    'edit-category'(el) { categoryForm(find(state.categories, el.dataset.id)); },
    'delete-category'(el) {
      const c = find(state.categories, el.dataset.id);
      const ns = state.students.filter(s => s.catId === c.id).length, np = state.programs.filter(p => p.catId === c.id).length;
      if (ns || np) return toast(`“${c.name}” is used by ${plural(ns, 'student')} and ${plural(np, 'program')}. Remove or reassign them first.`, 'error');
      confirmDialog({ title: 'Delete category', message: `Delete the category <b>${esc(c.name)}</b>? This cannot be undone.`, onConfirm() { state.categories = state.categories.filter(x => x.id !== c.id); delete state.limits[c.id]; toast('Category deleted.'); render(); } });
    },

    'add-team'() { teamForm(); },
    'edit-team'(el) { teamForm(find(state.teams, el.dataset.id)); },
    'delete-team'(el) {
      const t = find(state.teams, el.dataset.id);
      const n = state.students.filter(s => s.teamId === t.id).length;
      if (n) return toast(`“${t.name}” still has ${plural(n, 'student')}. Remove or reassign them first.`, 'error');
      confirmDialog({ title: 'Delete team', message: `Delete <b>${esc(t.name)}</b>? This cannot be undone.`, onConfirm() { state.teams = state.teams.filter(x => x.id !== t.id); toast('Team deleted.'); render(); } });
    },

    'add-student'() { studentForm(); },
    'edit-student'(el) { studentForm(find(state.students, el.dataset.id)); },
    'bulk-students'() { bulkForm(); },
    'delete-student'(el) {
      const s = find(state.students, el.dataset.id);
      confirmDialog({ title: 'Delete student', message: `Delete <b>${esc(s.name)}</b>? This cannot be undone.`, onConfirm() { state.students = state.students.filter(x => x.id !== s.id); state.assignments = state.assignments.filter(a => a.studentId !== s.id); delete state.activity[s.id]; toast('Student deleted.'); render(); } });
    },

    'add-program'() { programForm(); },
    'edit-program'(el) { programForm(find(state.programs, el.dataset.id)); },
    'delete-program'(el) {
      const p = find(state.programs, el.dataset.id);
      confirmDialog({ title: 'Delete program', message: `Delete <b>${esc(p.name)}</b>? ${progAssigned(p.id).length ? 'Its student assignments will be removed too (student records are kept). ' : ''}This cannot be undone.`, onConfirm() { state.programs = state.programs.filter(x => x.id !== p.id); state.assignments = state.assignments.filter(a => a.programId !== p.id); toast('Program deleted.'); render(); } });
    },

    'toggle-unlimited'(el) {
      const { cat, kind } = el.dataset;
      const lim = state.limits[cat] = state.limits[cat] || { mode: 'split', on: null, off: null, all: null };
      lim[kind] = lim[kind] == null ? 3 : null;
      toast(lim[kind] == null ? 'Set to unlimited.' : 'Limit enabled. Adjust the number as needed.');
      render();
    },

    'as-clear'() { ui.asSel = []; refreshList(); },
    'as-select-all'() {
      const p = progById(ui.asProg); if (!p) return;
      const ids = asUnassigned(p).filter(x => !x.c.blocked && asMatch(x.s)).map(x => x.s.id);
      ui.asSel = ids.every(id => ui.asSel.includes(id)) ? ui.asSel.filter(id => !ids.includes(id)) : [...new Set([...ui.asSel, ...ids])];
      refreshList();
    },
    'assign-selected'() {
      const p = progById(ui.asProg); if (!p) return;
      if (p.type === 'group' && progAssigned(p.id).length) return toast('This group programme already has a leader. Remove them first.', 'error');
      if (p.type === 'group' && ui.asSel.length !== 1) return toast('Select exactly one group leader.', 'error');
      const pool = asPool(), added = [], rejected = [];
      ui.asSel.forEach(id => {
        const s = find(state.students, id);
        if (!s || !pool.some(x => x.id === id)) return;
        if (state.assignments.some(a => a.programId === p.id && a.studentId === id)) return; // no duplicates
        const c = checkLimit(s, p);
        if (c.blocked) { rejected.push(`${s.name} (${c.problems.map(x => `${x.label} ${x.cur}/${x.lim}`).join(', ')})`); return; }
        state.assignments.push({ programId: p.id, studentId: id });
        added.push(s.name);
      });
      ui.asSel = [];
      if (rejected.length) toast(`Not assigned — would exceed the limit: ${rejected.join(', ')}`, 'error');
      if (added.length) toast(p.type === 'group' ? `${added[0]} assigned as group leader.` : `${plural(added.length, 'student')} assigned to ${p.name}.`);
      render();
    },
    'remove-assignment'(el) {
      const p = progById(el.dataset.pid), s = find(state.students, el.dataset.sid);
      if (!p || !s) return;
      confirmDialog({
        title: 'Remove assignment', confirmLabel: 'Remove',
        message: `Remove <b>${esc(s.name)}</b> from <b>${esc(p.name)}</b>? Only the assignment is removed — the student record is kept.`,
        onConfirm() { state.assignments = state.assignments.filter(a => !(a.programId === p.id && a.studentId === s.id)); toast('Assignment removed.'); render(); }
      });
    },

    'set-limit-mode'(el) {
      const { cat, mode } = el.dataset;
      state.limits[cat] = { ...limitRaw(cat), mode };
      toast(mode === 'overall' ? 'Using one overall limit for this category.' : 'Using separate on-stage and off-stage limits.');
      render();
    },

    'add-rule'() { ruleForm(); },
    'edit-rule'(el) { ruleForm(getRule(el.dataset.id)); },
    'delete-rule'(el) {
      const r = getRule(el.dataset.id);
      const used = state.programs.filter(p => p.rule === r.number).length;
      if (used) return toast(`Rule ${r.number} is used by ${plural(used, 'program')}. Change those programs to another rule first.`, 'error');
      confirmDialog({ title: 'Delete grading rule', message: `Delete <b>Rule ${r.number}</b> and all its grade rows?`, onConfirm() { state.rules = state.rules.filter(x => x.number !== r.number); toast('Grading rule deleted.'); render(); } });
    }
  };

  /* ---------- Global events ---------- */
  document.addEventListener('click', e => {
    const closer = e.target.closest('[data-close]');
    if (closer) return closeModal();
    if (e.target.matches('[data-overlay]')) return closeModal();
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action]) { e.preventDefault(); actions[el.dataset.action](el); }
    if (e.target.closest('.nav a')) document.body.classList.remove('nav-open');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); document.body.classList.remove('nav-open'); } });

  document.addEventListener('input', e => {
    const f = e.target.dataset?.filter;
    if (f) { ui[f] = e.target.value; refreshList(); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-as]')) {
      if (t.dataset.as === 'cat') { ui.asCat = t.value; ui.asProg = ''; } else ui.asProg = t.value;
      ui.asSel = []; ui.asSearch = '';
      render(); return;
    }
    if (t.matches('[data-as-pick]')) {
      const id = t.dataset.asPick, p = progById(ui.asProg);
      if (p && p.type === 'group') ui.asSel = [id];
      else ui.asSel = t.checked ? [...new Set([...ui.asSel, id])] : ui.asSel.filter(x => x !== id);
      refreshList(); return;
    }
    if (!t.matches('[data-limit]')) return;
    const raw = t.value.trim(), n = Number(raw);
    if (raw === '' || !Number.isInteger(n) || n < 0) { toast('Enter a whole number (0 or more), or choose Unlimited.', 'error'); render(); return; }
    state.limits[t.dataset.cat][t.dataset.limit] = n;
    toast('Limit saved.');
    renderNav();
  });

  window.addEventListener('hashchange', () => { closeModal(); render(); });

  $('#menu-btn').innerHTML = icon('menu');
  render();
})();