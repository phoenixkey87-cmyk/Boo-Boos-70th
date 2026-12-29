/* Vendors, volunteers and responsibilities */
(function () {
  'use strict';
  const App = window.App, E = App.esc, M = App.money;
  const CONF = ['Not asked', 'Awaiting confirmation', 'Confirmed', 'Declined'];
  const COSTST = ['Unconfirmed', 'Confirmed free', 'Quoted', 'Paid service', 'N/A'];
  const RSTATUS = ['Outstanding', 'In progress', 'Available', 'Done'];
  App.ui.vendors = { q: '', conf: '' };

  const vFields = () => [
    { k: 'person', label: 'Person / vendor', required: true, list: 'peopleList' },
    { k: 'role', label: 'Assigned responsibility', required: true },
    { k: 'contact', label: 'Contact information (phone or email)' },
    { k: 'confirmation', label: 'Confirmation status', type: 'select', options: CONF },
    { k: 'costStatus', label: 'Cost status', type: 'select', options: COSTST, hint: 'Services are not assumed free until marked Confirmed free.' },
    { k: 'cost', label: 'Cost ($)', type: 'number', step: '0.01', min: 0, nullable: true },
    { k: 'arrival', label: 'Arrival time', type: 'time' },
    { k: 'deadline', label: 'Deadline', type: 'date' },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];
  const rFields = () => [
    { k: 'item', label: 'Item', required: true, full: true },
    { k: 'status', label: 'Status', type: 'select', options: RSTATUS },
    { k: 'owner', label: 'Assigned to', list: 'peopleList' },
    { k: 'deadline', label: 'Deadline', type: 'date' },
    { k: 'cost', label: 'Estimated cost ($)', type: 'number', step: '0.01', min: 0, nullable: true },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];

  function render() {
    const s = App.state, u = App.ui.vendors, q = (u.q || '').toLowerCase();
    const vs = s.vendors.filter((v) => (!u.conf || v.confirmation === u.conf) && (!q || `${v.person} ${v.role} ${v.contact} ${v.notes}`.toLowerCase().includes(q)));
    const rs = s.readiness.filter((r) => !q || `${r.item} ${r.owner} ${r.notes}`.toLowerCase().includes(q));
    const avail = rs.filter((r) => r.status === 'Available' || r.status === 'Done');
    const out = rs.filter((r) => r.status !== 'Available' && r.status !== 'Done');
    const count = (k) => s.vendors.filter((v) => v.confirmation === k).length;
    const vCols = [
      { h: 'Person / vendor', cell: (v) => `<b>${E(v.person)}</b>` },
      { h: 'Responsibility', cell: (v) => E(v.role) },
      { h: 'Contact', cell: (v) => App.inp('vendors', v.id, 'contact', v.contact, { ph: 'Phone / email', label: 'Contact' }) },
      { h: 'Confirmation', cell: (v) => App.sel('vendors', v.id, 'confirmation', v.confirmation, CONF, { cls: 'conf-' + v.confirmation.split(' ')[0].toLowerCase(), label: 'Confirmation' }) },
      { h: 'Cost status', cell: (v) => App.sel('vendors', v.id, 'costStatus', v.costStatus, COSTST, { label: 'Cost status' }) },
      { h: 'Cost', cls: 'num', cell: (v) => App.inp('vendors', v.id, 'cost', App.isBlank(v.cost) ? '' : v.cost, { type: 'number', t: 'numnull', min: 0, step: '0.01', cls: 'money', ph: '\u2014', label: 'Cost' }) },
      { h: 'Arrival', cell: (v) => App.inp('vendors', v.id, 'arrival', v.arrival, { type: 'time', label: 'Arrival time' }) },
      { h: 'Deadline', cell: (v) => App.inp('vendors', v.id, 'deadline', v.deadline, { type: 'date', label: 'Deadline' }) },
      { h: 'Notes', cell: (v) => `<small>${E(v.notes)}</small>` },
      { h: '', cls: 'act', cell: (v) => `<button class="btn sm ghost" data-action="editVendor" data-id="${v.id}">Edit</button> <button class="btn sm danger-o" data-action="delVendor" data-id="${v.id}" aria-label="Delete ${E(v.person)}">Delete</button>` }
    ];
    const rCols = [
      { h: 'Item', cell: (r) => `<b>${E(r.item)}</b>` },
      { h: 'Status', cell: (r) => App.sel('readiness', r.id, 'status', r.status, RSTATUS, { cls: 'rs-' + r.status.split(' ')[0].toLowerCase(), label: 'Status' }) },
      { h: 'Assigned to', cell: (r) => App.inp('readiness', r.id, 'owner', r.owner, { list: 'peopleList', ph: 'Unassigned', label: 'Assigned to' }) },
      { h: 'Deadline', cell: (r) => App.inp('readiness', r.id, 'deadline', r.deadline, { type: 'date', label: 'Deadline' }) },
      { h: 'Est. cost', cls: 'num', cell: (r) => App.inp('readiness', r.id, 'cost', App.isBlank(r.cost) ? '' : r.cost, { type: 'number', t: 'numnull', min: 0, step: '0.01', cls: 'money', ph: '\u2014', label: 'Estimated cost' }) },
      { h: 'Notes', cell: (r) => `<small>${E(r.notes)}</small>` },
      { h: '', cls: 'act', cell: (r) => `<button class="btn sm ghost" data-action="editReady" data-id="${r.id}">Edit</button> <button class="btn sm danger-o" data-action="delReady" data-id="${r.id}" aria-label="Delete ${E(r.item)}">Delete</button>` }
    ];
    return `${App.sectionHead('Vendors &amp; responsibilities', 'Who is doing what, what is already on hand, and what is still outstanding.',
      `<button class="btn gold" data-action="addVendor">+ Add assignment</button><button class="btn ghost" data-action="addReady">+ Add item</button><button class="btn ghost" data-action="printVendors">Print / Save as PDF</button>`)}
    ${App.peopleDatalist()}
    <div class="strip"><div class="strip-item"><b>${s.vendors.length}</b><span>Assignments</span></div><div class="strip-item"><b>${count('Confirmed')}</b><span>Confirmed</span></div><div class="strip-item"><b>${count('Awaiting confirmation') + count('Not asked')}</b><span>Awaiting / not asked</span></div><div class="strip-item"><b>${count('Declined')}</b><span>Declined</span></div><div class="strip-item"><b>${out.length}</b><span>Items outstanding</span></div><div class="strip-item"><b>${avail.length}</b><span>Items available</span></div></div>
    <div class="filters card">${App.uinp('vendors.q', 'Search people and items\u2026', { label: 'Search' })}${App.usel('vendors.conf', [['', 'All confirmation statuses']].concat(CONF.map((c) => [c, c])), 'Filter by confirmation')}</div>
    <section class="card"><h3>Assignments &amp; vendors</h3>${App.table(vCols, vs, { empty: 'No assignments match.' })}</section>
    <section class="card"><h3>Outstanding items <span class="badge warn">${out.length}</span></h3>${App.table(rCols, out, { empty: 'Nothing outstanding.' })}</section>
    <section class="card"><h3>Already available <span class="badge good">${avail.length}</span></h3>${App.table(rCols, avail, { empty: 'Nothing marked available yet.' })}</section>`;
  }

  App.actions.addVendor = () => App.openForm({ title: 'Add assignment', coll: 'vendors', prefix: 'v', fields: vFields(), wide: true, defaults: { person: '', role: '', contact: '', confirmation: 'Not asked', costStatus: 'Unconfirmed', cost: null, arrival: '', deadline: '', notes: '' } });
  App.actions.editVendor = (el) => App.openForm({ title: 'Edit assignment', coll: 'vendors', id: el.dataset.id, fields: vFields(), wide: true, deleteMsg: 'Delete this assignment?' });
  App.actions.delVendor = (el) => { const v = App.findItem('vendors', el.dataset.id); if (v && App.confirm(`Delete the assignment for ${v.person}?`)) { App.removeItem('vendors', v.id); App.commitNow(); } };
  App.actions.addReady = () => App.openForm({ title: 'Add item', coll: 'readiness', prefix: 'r', fields: rFields(), wide: true, defaults: { item: '', status: 'Outstanding', owner: '', deadline: '', cost: null, notes: '' } });
  App.actions.editReady = (el) => App.openForm({ title: 'Edit item', coll: 'readiness', id: el.dataset.id, fields: rFields(), wide: true });
  App.actions.delReady = (el) => { const r = App.findItem('readiness', el.dataset.id); if (r && App.confirm(`Delete "${r.item}"?`)) { App.removeItem('readiness', r.id); App.commitNow(); } };

  App.printers.vendors = () => {
    const s = App.state;
    const v = s.vendors.map((x) => [E(x.person), E(x.role), E(x.contact), E(x.confirmation), E(x.costStatus) + (App.isBlank(x.cost) ? '' : ' ' + M(x.cost)), E(x.arrival ? App.fmtTime(x.arrival) : ''), E(x.deadline ? App.fmtDate(x.deadline, 'short') : ''), E(x.notes)]);
    const r = (list) => list.map((x) => [E(x.item), E(x.status), E(x.owner), E(x.deadline ? App.fmtDate(x.deadline, 'short') : ''), App.isBlank(x.cost) ? '' : M(x.cost), E(x.notes)]);
    const out = s.readiness.filter((x) => x.status !== 'Available' && x.status !== 'Done'), av = s.readiness.filter((x) => x.status === 'Available' || x.status === 'Done');
    return '<h2>Assignments &amp; vendors</h2>' + App.printTable(['Person / vendor', 'Responsibility', 'Contact', 'Confirmation', 'Cost', 'Arrival', 'Deadline', 'Notes'], v) +
      '<h2>Outstanding items</h2>' + App.printTable(['Item', 'Status', 'Assigned to', 'Deadline', 'Est. cost', 'Notes'], r(out)) +
      '<h2>Already available</h2>' + App.printTable(['Item', 'Status', 'Assigned to', 'Deadline', 'Est. cost', 'Notes'], r(av));
  };
  App.actions.printVendors = () => App.print('Vendors & responsibilities', App.printers.vendors());

  App.registerSection('vendors', 'Vendors & roles', 'Planning', { render }, () => {
    const n = App.state.readiness.filter((r) => r.status === 'Outstanding' || r.status === 'In progress').length;
    return n ? { text: String(n), kind: '' } : null;
  });
})();
