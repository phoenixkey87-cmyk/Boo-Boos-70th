/* Master task manager */
(function () {
  'use strict';
  const App = window.App, E = App.esc, C = App.Calc;
  const PRI = ['High', 'Medium', 'Low'];
  App.ui.tasks = { q: '', phase: '', owner: '', status: '', priority: '' };

  const phaseOpts = () => App.state.settings.phases.map((p) => [p.id, p.label]);
  const fields = () => [
    { k: 'title', label: 'Task', required: true, full: true },
    { k: 'phase', label: 'Planning phase', type: 'select', options: phaseOpts() },
    { k: 'due', label: 'Due date', type: 'date' },
    { k: 'owner', label: 'Assigned to', list: 'peopleList' },
    { k: 'priority', label: 'Priority', type: 'select', options: PRI },
    { k: 'done', label: 'Completed', type: 'checkbox' },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];

  function filtered() {
    const u = App.ui.tasks, q = (u.q || '').toLowerCase(), t = C.tasks();
    return App.state.tasks.filter((x) => {
      if (u.phase && x.phase !== u.phase) return false;
      if (u.owner && (x.owner || '') !== (u.owner === '__none' ? '' : u.owner)) return false;
      if (u.priority && x.priority !== u.priority) return false;
      if (u.status === 'open' && x.done) return false;
      if (u.status === 'done' && !x.done) return false;
      if (u.status === 'overdue' && !t.isOver(x)) return false;
      if (q && !`${x.title} ${x.owner} ${x.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function render() {
    const s = App.state, t = C.tasks(), list = filtered();
    const owners = Array.from(new Set(s.tasks.map((x) => x.owner).filter(Boolean))).sort(App.cmp);
    const phases = s.settings.phases;
    const groups = phases.map((p) => ({ p, items: list.filter((x) => x.phase === p.id).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')) }));
    const orphan = list.filter((x) => !phases.some((p) => p.id === x.phase));
    if (orphan.length) groups.push({ p: { id: '', label: 'No phase' }, items: orphan });
    const row = (x) => {
      const over = t.isOver(x);
      const days = x.due ? App.daysBetween(App.today(), x.due) : null;
      return `<li class="task ${x.done ? 'done' : ''} ${over ? 'overdue' : ''} ${!x.done && x.priority === 'High' ? 'high' : ''}">
        <div class="t-check">${App.chk('tasks', x.id, 'done', x.done, '')}</div>
        <div class="t-main"><div class="t-title">${E(x.title)} ${over ? App.badge('Overdue ' + Math.abs(days) + 'd', 'bad') : ''} ${!x.done && x.priority === 'High' ? App.badge('High priority', 'gold') : ''}</div>
          ${x.notes ? `<small class="muted">${E(x.notes)}</small>` : ''}</div>
        <div class="t-meta"><label class="mini">Due ${App.inp('tasks', x.id, 'due', x.due, { type: 'date', label: 'Due date' })}</label>
          <label class="mini">Owner ${App.inp('tasks', x.id, 'owner', x.owner, { list: 'peopleList', ph: 'Unassigned', label: 'Owner' })}</label>
          <label class="mini">Priority ${App.sel('tasks', x.id, 'priority', x.priority, PRI, { cls: 'pri-' + x.priority.toLowerCase(), label: 'Priority' })}</label></div>
        <div class="t-act"><button class="btn sm ghost" data-action="editTask" data-id="${x.id}">Edit</button> <button class="btn sm danger-o" data-action="delTask" data-id="${x.id}" aria-label="Delete ${E(x.title)}">Delete</button></div></li>`;
    };
    return `${App.sectionHead('Master task manager', 'Five planning phases leading up to Friday, January 29, 2027. Overdue and high-priority tasks are highlighted.',
      `<button class="btn gold" data-action="addTask">+ Add task</button><button class="btn ghost" data-action="reassignTasks">Reassign</button><button class="btn ghost" data-action="csvTasks">Export CSV</button><button class="btn ghost" data-action="printTasks">Print</button>`)}
    ${App.peopleDatalist()}
    <div class="strip"><div class="strip-item"><b>${t.done}/${t.total}</b><span>Completed</span><small>${t.pct}%</small></div><div class="strip-item ${t.overdueCount ? 'bad' : ''}"><b>${t.overdueCount}</b><span>Overdue</span></div><div class="strip-item"><b>${t.highOpen}</b><span>High priority open</span></div><div class="strip-item"><b>${t.open}</b><span>Open tasks</span></div></div>
    <section class="card"><div class="filters">${App.uinp('tasks.q', 'Search tasks\u2026', { label: 'Search tasks' })}
      ${App.usel('tasks.phase', [['', 'All phases']].concat(phaseOpts()), 'Filter by phase')}
      ${App.usel('tasks.status', [['', 'All statuses'], ['open', 'Open'], ['done', 'Completed'], ['overdue', 'Overdue']], 'Filter by status')}
      ${App.usel('tasks.priority', [['', 'All priorities']].concat(PRI.map((p) => [p, p])), 'Filter by priority')}
      ${App.usel('tasks.owner', [['', 'All owners'], ['__none', 'Unassigned']].concat(owners.map((o) => [o, o])), 'Filter by owner')}
      <button class="btn sm ghost" data-action="clearTaskFilters">Clear</button></div></section>
    ${groups.map((g) => {
      const all = s.tasks.filter((x) => x.phase === g.p.id), done = all.filter((x) => x.done).length;
      if (!g.items.length && (App.ui.tasks.q || App.ui.tasks.status || App.ui.tasks.priority || App.ui.tasks.owner || App.ui.tasks.phase)) return '';
      return `<section class="card phase"><div class="card-head"><div><h3>${E(g.p.label)}</h3><span class="muted small">${g.p.start ? E(App.fmtDate(g.p.start, 'short')) + ' \u2013 ' + E(App.fmtDate(g.p.end, 'short')) + ' &bull; ' : ''}${done}/${all.length} done</span></div><div class="mini-bar"><div class="bar sm"><i style="width:${App.pct(done, all.length)}%"></i></div></div></div>
        ${g.items.length ? `<ul class="tasks">${g.items.map(row).join('')}</ul>` : '<div class="empty">No tasks in this phase.</div>'}</section>`;
    }).join('')}`;
  }

  App.actions.addTask = () => App.openForm({ title: 'Add task', coll: 'tasks', prefix: 'tk', fields: fields(), wide: true, defaults: { title: '', phase: App.ui.tasks.phase || 'p1', due: '', owner: '', priority: 'Medium', done: false, notes: '' } });
  App.actions.editTask = (el) => App.openForm({ title: 'Edit task', coll: 'tasks', id: el.dataset.id, fields: fields(), wide: true });
  App.actions.delTask = (el) => { const x = App.findItem('tasks', el.dataset.id); if (x && App.confirm(`Delete "${x.title}"?`)) { App.removeItem('tasks', x.id); App.commitNow(); } };
  App.actions.clearTaskFilters = () => { Object.assign(App.ui.tasks, { q: '', phase: '', owner: '', status: '', priority: '' }); App.refresh(); };
  App.actions.reassignTasks = () => {
    const owners = Array.from(new Set(App.state.tasks.map((x) => x.owner).filter(Boolean))).sort(App.cmp);
    const m = App.modal({
      title: 'Reassign open tasks',
      footer: '<button type="button" class="btn ghost" data-modal-close>Cancel</button><button type="submit" form="reForm" class="btn gold">Reassign</button>',
      html: `<form id="reForm">${App.peopleDatalist()}<div class="form-grid"><div class="field"><label>From</label><select name="from">${App.opts([['__none', 'Unassigned']].concat(owners.map((o) => [o, o])), '')}</select></div>
      <div class="field"><label>To</label><input name="to" list="peopleList" placeholder="New owner"></div></div><p class="muted small">Only tasks that are not yet completed are changed.</p></form>`
    });
    m.el.querySelector('#reForm').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const from = ev.target.elements.from.value === '__none' ? '' : ev.target.elements.from.value, to = ev.target.elements.to.value.trim();
      const hit = App.state.tasks.filter((x) => !x.done && (x.owner || '') === from);
      hit.forEach((x) => { x.owner = to; });
      m.close(); App.commitNow(); App.toast(`${hit.length} task${hit.length === 1 ? '' : 's'} reassigned.`);
    });
  };

  const taskRows = () => {
    const ph = (id) => (App.state.settings.phases.find((p) => p.id === id) || {}).label || '';
    const rows = [['Phase', 'Task', 'Due date', 'Owner', 'Priority', 'Completed', 'Overdue', 'Notes']];
    const isOver = C.tasks().isOver;
    App.state.tasks.forEach((t) => rows.push([ph(t.phase), t.title, t.due, t.owner, t.priority, t.done ? 'Yes' : 'No', isOver(t) ? 'Yes' : '', t.notes]));
    return rows;
  };
  App.csvTaskRows = taskRows;
  App.actions.csvTasks = () => { App.downloadCSV(`boo-boo-70th-tasks-${App.stamp()}.csv`, taskRows()); App.toast('Task CSV downloaded.'); };
  App.printers.tasks = () => {
    const t = C.tasks();
    return `<p>${t.done} of ${t.total} complete &bull; ${t.overdueCount} overdue &bull; ${t.highOpen} high-priority open</p>` + App.state.settings.phases.map((p) => {
      const rows = App.state.tasks.filter((x) => x.phase === p.id).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).map((x) => [x.done ? '\u2611' : '\u2610', E(x.title) + (x.priority === 'High' ? ' <b>(High)</b>' : ''), E(x.due ? App.fmtDate(x.due, 'short') : ''), E(x.owner), E(x.notes)]);
      return `<h2>${E(p.label)}</h2>` + App.printTable(['', 'Task', 'Due', 'Owner', 'Notes'], rows);
    }).join('');
  };
  App.actions.printTasks = () => App.print('Task list', App.printers.tasks());

  App.registerSection('tasks', 'Task manager', 'Planning', { render }, () => {
    const n = C.tasks().overdueCount;
    return n ? { text: String(n), kind: 'bad' } : null;
  });
})();
