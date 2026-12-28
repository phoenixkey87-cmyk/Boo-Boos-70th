/* Event-day timeline, setup assignments and cleanup checklists */
(function () {
  'use strict';
  const App = window.App, E = App.esc;

  const tFields = () => [
    { k: 'title', label: 'What happens', required: true, full: true },
    { k: 'start', label: 'Start time', type: 'time', required: true },
    { k: 'end', label: 'End time (optional)', type: 'time' },
    { k: 'owner', label: 'Responsible person or team', list: 'peopleList' },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true },
    { k: 'done', label: 'Done', type: 'checkbox' }
  ];
  const sFields = () => [
    { k: 'name', label: 'Station name', required: true, full: true },
    { k: 'setupOwner', label: 'Setup lead', list: 'peopleList' },
    { k: 'arrival', label: 'Arrival time', type: 'time' },
    { k: 'cleanupOwner', label: 'Cleanup lead', list: 'peopleList' }
  ];
  const sorted = () => App.state.timeline.slice().sort((a, b) => App.cmp(App.timeToMin(a.start) || 0, App.timeToMin(b.start) || 0) || App.cmp(App.timeToMin(a.end) || 0, App.timeToMin(b.end) || 0));
  const span = (t) => App.fmtTime(t.start) + (t.end ? ' \u2013 ' + App.fmtTime(t.end) : '');

  function listHTML(st, kind) {
    const arr = st[kind];
    return `<ul class="checklist">${arr.map((i) => `<li class="ci">${App.chk('stationItems', i.id, 'done', i.done, '')}${App.inp('stationItems', i.id, 'text', i.text, { label: 'Checklist item' })}<button class="icon-btn" data-action="delStationItem" data-id="${i.id}" aria-label="Remove item">&times;</button></li>`).join('')}</ul>
    <div class="addrow"><input type="text" placeholder="Add a task\u2026" aria-label="New ${kind} task for ${E(st.name)}" data-st="${st.id}" data-kind="${kind}"><button class="btn sm ghost" data-action="addStationItem" data-st="${st.id}" data-kind="${kind}">Add</button></div>`;
  }

  function render() {
    const s = App.state, tl = sorted();
    const doneCount = tl.filter((t) => t.done).length;
    return `${App.sectionHead('Event-day timeline', `Friday run of show for ${E(App.fmtDate(s.event.date, 'long'))}. The venue must be completely vacated by ${E(App.fmtTime(s.event.departure))}.`,
      `<button class="btn gold" data-action="addTimeline">+ Add item</button><button class="btn ghost" data-action="printTimeline">Print timeline</button><button class="btn ghost" data-action="printStations">Print checklists</button>`)}
    ${App.peopleDatalist()}
    <section class="card"><div class="card-head"><h3>Run of show</h3><span class="muted small">${doneCount}/${tl.length} checked off</span></div>
      <ol class="timeline">${tl.map((t) => `<li class="${t.done ? 'done' : ''}"><div class="tl-time">${E(span(t))}</div><div class="tl-body"><div class="tl-title">${E(t.title)}</div>
        <div class="tl-meta"><label class="mini">Owner ${App.inp('timeline', t.id, 'owner', t.owner, { list: 'peopleList', ph: 'Assign', label: 'Owner' })}</label>${t.notes ? `<small class="muted">${E(t.notes)}</small>` : ''}</div></div>
        <div class="tl-act">${App.chk('timeline', t.id, 'done', t.done, 'Done')} <button class="btn sm ghost" data-action="editTimeline" data-id="${t.id}">Edit</button> <button class="btn sm danger-o" data-action="delTimeline" data-id="${t.id}" aria-label="Delete ${E(t.title)}">Delete</button></div></li>`).join('')}</ol>
    </section>
    <div class="card-head"><h3 class="grp">Setup assignments &amp; cleanup checklists</h3><button class="btn gold sm" data-action="addStation">+ Add station</button></div>
    <div class="cards2">${s.stations.map((st) => {
      const sd = st.setup.filter((i) => i.done).length, cd = st.cleanup.filter((i) => i.done).length;
      return `<section class="card station"><div class="card-head"><h3>${E(st.name)}</h3><div><button class="btn sm ghost" data-action="editStation" data-id="${st.id}">Edit</button> <button class="btn sm danger-o" data-action="delStation" data-id="${st.id}" aria-label="Delete ${E(st.name)}">Delete</button></div></div>
        <p class="small"><b>Setup lead:</b> ${E(st.setupOwner || 'Unassigned')} &bull; <b>Arrives:</b> ${E(App.fmtTime(st.arrival) || 'TBD')} &bull; <b>Cleanup lead:</b> ${E(st.cleanupOwner || 'Unassigned')}</p>
        <h4>Setup <small class="muted">${sd}/${st.setup.length}</small></h4>${listHTML(st, 'setup')}
        <h4>Cleanup <small class="muted">${cd}/${st.cleanup.length}</small></h4>${listHTML(st, 'cleanup')}</section>`;
    }).join('')}</div>`;
  }

  App.actions.addTimeline = () => App.openForm({ title: 'Add timeline item', coll: 'timeline', prefix: 'tl', fields: tFields(), wide: true, defaults: { title: '', start: '', end: '', owner: '', notes: '', done: false } });
  App.actions.editTimeline = (el) => App.openForm({ title: 'Edit timeline item', coll: 'timeline', id: el.dataset.id, fields: tFields(), wide: true });
  App.actions.delTimeline = (el) => { const t = App.findItem('timeline', el.dataset.id); if (t && App.confirm(`Delete "${t.title}"?`)) { App.removeItem('timeline', t.id); App.commitNow(); } };
  App.actions.addStation = () => App.openForm({ title: 'Add station', coll: 'stations', prefix: 'st', fields: sFields(), defaults: { name: '', setupOwner: '', arrival: '18:00', cleanupOwner: '', setup: [], cleanup: [] } });
  App.actions.editStation = (el) => App.openForm({ title: 'Edit station', coll: 'stations', id: el.dataset.id, fields: sFields(), deleteMsg: 'Delete this station and its checklists?' });
  App.actions.delStation = (el) => { const s = App.findItem('stations', el.dataset.id); if (s && App.confirm(`Delete the "${s.name}" station and its checklists?`)) { App.removeItem('stations', s.id); App.commitNow(); } };
  App.actions.addStationItem = (el) => {
    const st = App.findItem('stations', el.dataset.st);
    const input = el.closest('.addrow').querySelector('input');
    const text = input.value.trim();
    if (!st || !text) { input.focus(); return; }
    st[el.dataset.kind].push({ id: App.uid('i'), text, done: false });
    App.commitNow();
    const again = document.querySelector(`.addrow input[data-st="${el.dataset.st}"][data-kind="${el.dataset.kind}"]`);
    if (again) again.focus();
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('.addrow input')) { e.preventDefault(); e.target.closest('.addrow').querySelector('button').click(); }
  });
  App.actions.delStationItem = (el) => { App.removeItem('stationItems', el.dataset.id); App.commitNow(); };

  App.printers.timeline = () => App.printTable(['Time', 'What happens', 'Owner', 'Done'], sorted().map((t) => [E(span(t)), E(t.title) + (t.notes ? '<br><small>' + E(t.notes) + '</small>' : ''), E(t.owner), t.done ? '\u2611' : '\u2610']));
  App.printers.stations = () => App.state.stations.map((st) => `<h2>${E(st.name)}</h2><p>Setup lead: <b>${E(st.setupOwner || '________')}</b> &bull; Arrives: <b>${E(App.fmtTime(st.arrival) || '____')}</b> &bull; Cleanup lead: <b>${E(st.cleanupOwner || '________')}</b></p>
    <div class="print-cols"><div><h3>Setup</h3><ul class="print-list">${st.setup.map((i) => `<li>${i.done ? '\u2611' : '\u2610'} ${E(i.text)}</li>`).join('')}</ul></div><div><h3>Cleanup</h3><ul class="print-list">${st.cleanup.map((i) => `<li>${i.done ? '\u2611' : '\u2610'} ${E(i.text)}</li>`).join('')}</ul></div></div>`).join('');
  App.actions.printTimeline = () => App.print('Event-day timeline', App.printers.timeline());
  App.actions.printStations = () => App.print('Setup & cleanup checklists', App.printers.stations());

  App.registerSection('timeline', 'Event-day timeline', 'Planning', { render }, null);
})();
