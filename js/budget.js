/* Budget, expenses and contributions */
(function () {
  'use strict';
  const App = window.App, E = App.esc, C = App.Calc, M = App.money;
  const DONATION = [['none', 'Paid expense'], ['offered', 'Donation offered (unconfirmed)'], ['confirmed', 'Donation confirmed (no cash cost)']];
  const CTYPES = ['Money', 'Food', 'Supplies', 'Service', 'Other'];
  const CSTATUS = ['Pledged', 'Received', 'Cancelled'];

  const expFields = () => [
    { k: 'category', label: 'Category / item', required: true },
    { k: 'estimated', label: 'Estimated cost ($)', type: 'number', step: '0.01', min: 0 },
    { k: 'actual', label: 'Actual cost ($)', type: 'number', step: '0.01', min: 0, nullable: true, hint: 'Leave blank until you have a real price or receipt.' },
    { k: 'paid', label: 'Amount paid ($)', type: 'number', step: '0.01', min: 0 },
    { k: 'deadline', label: 'Payment deadline', type: 'date' },
    { k: 'responsible', label: 'Responsible person', list: 'peopleList' },
    { k: 'vendor', label: 'Vendor' },
    { k: 'donation', label: 'Who pays?', type: 'select', options: DONATION, hint: 'Arranged services are not free until the donor confirms.' },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];

  App.hooks.budget = (b, f, old) => {
    if (f === 'donation' && b.donation === 'confirmed' && old !== 'confirmed') {
      if (!App.confirm('Mark this as a confirmed donation? Its cash cost will drop to $0 in the budget. Only do this once the donor has agreed.')) { b.donation = old; return; }
    }
    const after = C.budget().projected;
    const prev = b[f]; b[f] = old; const before = C.budget().projected; b[f] = prev;
    const max = App.num(App.state.settings.budgetMax);
    if (after > max && before <= max) App.toast(`Budget warning: projected cost ${M(after)} is now over the approved maximum of ${M(max)}.`, 'error');
    if (f === 'actual' && !App.isBlank(b.actual) && App.num(b.actual) > App.num(b.estimated) && App.num(old) <= App.num(b.estimated)) App.toast(`${b.category} is over its estimate.`, 'error');
  };
  App.hooks['path:settings.budgetMax'] = () => {
    const b = C.budget();
    if (b.projected > b.max) App.toast(`Projected cost ${M(b.projected)} is over the new maximum.`, 'error');
  };
  App.hooks.contributions = (c, f, old) => {
    if (f === 'status' && c.status === 'Received' && old !== 'Received') {
      const what = c.type === 'Money' ? `Confirm you have actually received ${M(c.amount)} from ${c.contributor}?` : `Confirm that ${c.contributor}'s ${c.type.toLowerCase()} contribution has been delivered or confirmed?`;
      if (!App.confirm(what)) { c.status = old; return; }
      if (!c.dateReceived) c.dateReceived = App.today();
    }
    if (f === 'status' && c.status !== 'Received') c.dateReceived = c.status === 'Pledged' ? '' : c.dateReceived;
    if (f === 'type' && c.type !== 'Money' && c.status === 'Received') { /* keep */ }
  };

  const outCell = (b) => { const o = C.rowOutstanding(b); return `<b class="${o > 0 ? 'amt-due' : 'amt-ok'}">${M(o)}</b>`; };

  function render() {
    const s = App.state, b = C.budget(), c = b.contrib, rows = s.budget;
    const cols = [
      { h: 'Category', cell: (r) => `<b>${E(r.category)}</b>${r.notes ? `<small class="muted block">${E(r.notes)}</small>` : ''}` },
      { h: 'Estimated', cls: 'num', cell: (r) => App.inp('budget', r.id, 'estimated', r.estimated, { type: 'number', min: 0, step: '0.01', cls: 'money', label: 'Estimated cost' }) },
      { h: 'Actual', cls: 'num', cell: (r) => App.inp('budget', r.id, 'actual', App.isBlank(r.actual) ? '' : r.actual, { type: 'number', t: 'numnull', min: 0, step: '0.01', cls: 'money', ph: '\u2014', label: 'Actual cost' }) },
      { h: 'Paid', cls: 'num', cell: (r) => App.inp('budget', r.id, 'paid', r.paid, { type: 'number', min: 0, step: '0.01', cls: 'money', label: 'Amount paid' }) },
      { h: 'Outstanding', cls: 'num', cell: outCell },
      { h: 'Pay by', cell: (r) => App.inp('budget', r.id, 'deadline', r.deadline, { type: 'date', label: 'Payment deadline' }) },
      { h: 'Responsible', cell: (r) => App.inp('budget', r.id, 'responsible', r.responsible, { list: 'peopleList', label: 'Responsible' }) },
      { h: 'Vendor', cell: (r) => App.inp('budget', r.id, 'vendor', r.vendor, { label: 'Vendor' }) },
      { h: 'Who pays', cell: (r) => App.sel('budget', r.id, 'donation', r.donation, DONATION, { label: 'Who pays' }) },
      { h: '', cls: 'act', cell: (r) => `<button class="btn sm ghost" data-action="editExpense" data-id="${r.id}">Edit</button> <button class="btn sm danger-o" data-action="delExpense" data-id="${r.id}" aria-label="Delete ${E(r.category)}">Delete</button>` }
    ];
    const foot = `<tr class="total"><td data-label="">Total</td><td class="num" data-label="Estimated">${M(b.estimated)}</td><td class="num" data-label="Actual">${M(b.actual)}</td><td class="num" data-label="Paid">${M(b.paid)}</td><td class="num" data-label="Outstanding">${M(b.outstanding)}</td><td colspan="5"></td></tr>`;
    const maxBar = Math.max(1, b.max, b.estimated, b.projected);
    const unconfirmed = C.unconfirmedServices();
    const money = c.moneyPledged + c.moneyReceived;
    const moneyRows = s.contributions.filter((x) => x.type === 'Money');
    const kindRows = s.contributions.filter((x) => x.type !== 'Money');
    const cCols = (kind) => [
      { h: 'Contributor', cell: (r) => App.inp('contributions', r.id, 'contributor', r.contributor, { list: 'peopleList', label: 'Contributor' }) },
      { h: kind === 'money' ? 'Type' : 'Type', cell: (r) => App.sel('contributions', r.id, 'type', r.type, CTYPES, { label: 'Type' }) },
      { h: kind === 'money' ? 'Description' : 'Item / service', cell: (r) => App.inp('contributions', r.id, 'description', r.description, { label: 'Description' }) },
      { h: kind === 'money' ? 'Amount' : 'Est. value', cls: 'num', cell: (r) => App.inp('contributions', r.id, 'amount', r.amount, { type: 'number', min: 0, step: '0.01', cls: 'money', label: 'Amount' }) },
      { h: 'Status', cell: (r) => App.sel('contributions', r.id, 'status', r.status, CSTATUS, { cls: 'st-' + r.status.toLowerCase(), label: 'Status' }) + (r.status === 'Received' && r.dateReceived ? `<small class="muted block">${E(App.fmtDate(r.dateReceived, 'short'))}</small>` : '') },
      { h: 'Notes', cell: (r) => `<small>${E(r.notes)}</small>` },
      { h: '', cls: 'act', cell: (r) => `<button class="btn sm ghost" data-action="editContribution" data-id="${r.id}">Edit</button> <button class="btn sm danger-o" data-action="delContribution" data-id="${r.id}" aria-label="Delete">Delete</button>` }
    ];
    return `${App.sectionHead('Budget &amp; expenses', 'Initial maximum estimated budget is $1,390. Estimated, actual, paid, pledged and received amounts are tracked separately.',
      `<button class="btn gold" data-action="addExpense">+ Add expense</button><button class="btn ghost" data-action="csvExpenses">Export CSV</button><button class="btn ghost" data-action="printBudget">Print</button>`)}
    ${App.peopleDatalist()}
    ${b.warnings.length ? `<section class="card warn-card"><h3>Budget warnings</h3><ul class="alerts">${b.warnings.map((w) => `<li class="al ${w.kind}">${E(w.text)}</li>`).join('')}</ul></section>` : '<section class="card"><p class="ok-line">Spending is within the approved maximum.</p></section>'}
    <div class="strip">
      <div class="strip-item"><b>${App.pinp('settings.budgetMax', s.settings.budgetMax, { type: 'number', min: 0, step: '1', cls: 'money big', label: 'Approved maximum budget' })}</b><span>Approved maximum</span><small>editable</small></div>
      <div class="strip-item"><b>${M(b.estimated)}</b><span>Estimated total</span><small class="tag estimated">Estimated</small></div>
      <div class="strip-item"><b>${M(b.actual)}</b><span>Actual entered</span><small class="tag actual">Actual</small></div>
      <div class="strip-item"><b>${M(b.paid)}</b><span>Paid so far</span><small class="tag paid">Paid</small></div>
      <div class="strip-item"><b>${M(b.outstanding)}</b><span>Outstanding</span><small>cost minus paid</small></div>
      <div class="strip-item ${b.remaining < 0 ? 'bad' : ''}"><b>${M(b.remaining)}</b><span>Remaining budget</span><small>max minus projected ${M(b.projected)}</small></div>
    </div>
    <section class="card"><h3>Budget use</h3>
      <div class="bar big ${b.projected > b.max ? 'over' : ''}" role="img" aria-label="${b.usedPct}% of the approved maximum is projected to be used"><i style="width:${Math.min(100, b.usedPct)}%"></i></div>
      <p class="muted small">Projected cost ${M(b.projected)} of ${M(b.max)} (${b.usedPct}%). Projected uses the actual cost where entered and the estimate otherwise; confirmed donations count as $0.</p>
    </section>
    <section class="card"><h3>Expense tracker</h3>
      ${App.table(cols, rows, { foot, empty: 'No expenses yet.', cls: 'budget-table' })}
    </section>
    <section class="card"><h3>Estimated vs. projected by category</h3>
      <div class="bars">${rows.map((r) => `<div class="bar-row"><span class="bar-label">${E(r.category)}</span><div class="bar-pair"><div class="bar silver" title="Estimated ${M(r.estimated)}"><i style="width:${(App.num(r.estimated) / maxBar) * 100}%"></i></div><div class="bar ${C.rowCost(r) > App.num(r.estimated) ? 'over' : ''}" title="Projected ${M(C.rowCost(r))}"><i style="width:${(C.rowCost(r) / maxBar) * 100}%"></i></div></div><span class="bar-val">${M(r.estimated)} / ${M(C.rowCost(r))}</span></div>`).join('')}</div>
      <p class="muted small"><span class="dot silver"></span> Estimated &nbsp; <span class="dot gold"></span> Projected (actual if known)</p>
    </section>

    <h3 class="grp">Contributions &amp; donations</h3>
    <section class="card">
      <div class="card-head"><h3>Money contributions</h3><button class="btn gold sm" data-action="addContribution" data-kind="money">+ Money contribution</button></div>
      <div class="strip small"><div class="strip-item"><b>${M(c.moneyPledged)}</b><span>Pledged</span><small class="tag pledged">Not yet received</small></div><div class="strip-item"><b>${M(c.moneyReceived)}</b><span>Received</span><small class="tag received">Confirmed in hand</small></div><div class="strip-item ${b.fundingGap > 0 ? 'warn' : ''}"><b>${M(Math.max(0, b.fundingGap))}</b><span>Not covered by contributions</span><small>projected cost minus pledged and received (${M(money)})</small></div></div>
      <p class="muted small">Pledges are not counted as received until you set the status to Received and confirm.</p>
      ${App.table(cCols('money'), moneyRows, { empty: 'No money contributions yet.' })}
    </section>
    <section class="card">
      <div class="card-head"><h3>Donated items &amp; services <span class="muted small">tracked separately from paid expenses</span></h3><button class="btn gold sm" data-action="addContribution" data-kind="kind">+ Donated item or service</button></div>
      <p class="muted small">Pledged value: ${M(c.kindPledged)} &bull; Received/confirmed value: ${M(c.kindReceived)}. These do not count toward cash received. To remove a cost from the budget, set that expense\u2019s <b>Who pays</b> to \u201cDonation confirmed\u201d.</p>
      ${App.table(cCols('kind'), kindRows, { empty: 'No donated items or services yet. Family can offer food, supplies or services here.' })}
    </section>
    ${unconfirmed.length ? `<section class="card warn-card"><h3>Arranged services with unconfirmed costs</h3><p class="muted">These are not assumed to be free. Confirm each cost, or add a budget line.</p>
      <ul class="plain">${unconfirmed.map((v) => `<li><b>${E(v.person)}</b>: ${E(v.role)} <button class="btn sm ghost" data-action="vendorToBudget" data-id="${v.id}">Add budget line</button></li>`).join('')}</ul></section>` : ''}`;
  }

  App.actions.addExpense = () => App.openForm({
    title: 'Add expense', coll: 'budget', prefix: 'b', fields: expFields(), wide: true,
    defaults: { category: '', estimated: 0, actual: null, paid: 0, deadline: '', responsible: '', vendor: '', notes: '', donation: 'none' },
    onSave: () => { const b = C.budget(); if (b.projected > b.max) App.toast('Budget warning: projected cost is over the approved maximum.', 'error'); }
  });
  App.actions.editExpense = (el) => App.openForm({ title: 'Edit expense', coll: 'budget', id: el.dataset.id, fields: expFields(), wide: true, deleteMsg: 'Delete this expense line?' });
  App.actions.delExpense = (el) => {
    const b = App.findItem('budget', el.dataset.id);
    if (!b || !App.confirm(`Delete the "${b.category}" expense line?`)) return;
    App.removeItem('budget', b.id); App.commitNow(); App.toast('Expense deleted.');
  };
  App.actions.vendorToBudget = (el) => {
    const v = App.findItem('vendors', el.dataset.id);
    if (!v) return;
    App.state.budget.push({ id: App.uid('b'), category: `${v.role} (${v.person})`, estimated: App.num(v.cost), actual: null, paid: 0, deadline: v.deadline || '', responsible: v.person, vendor: v.person, notes: 'Added from the vendor list. Confirm whether this is free or paid.', donation: 'offered' });
    App.commitNow(); App.toast('Budget line added. Edit the estimate once the cost is confirmed.');
  };

  const cFields = (kind) => [
    { k: 'contributor', label: 'Contributor', required: true, list: 'peopleList' },
    { k: 'type', label: 'Type', type: 'select', options: kind === 'money' ? ['Money'] : CTYPES.filter((t) => t !== 'Money') },
    { k: 'description', label: kind === 'money' ? 'Description' : 'What is being donated?', full: true },
    { k: 'amount', label: kind === 'money' ? 'Amount ($)' : 'Estimated value ($)', type: 'number', step: '0.01', min: 0 },
    { k: 'status', label: 'Status', type: 'select', options: CSTATUS },
    { k: 'dateReceived', label: 'Date received / delivered', type: 'date' },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];
  App.actions.addContribution = (el) => {
    const kind = el.dataset.kind;
    App.openForm({ title: kind === 'money' ? 'Add money contribution' : 'Add donated item or service', coll: 'contributions', prefix: 'c', fields: cFields(kind), defaults: { contributor: '', type: kind === 'money' ? 'Money' : 'Food', description: '', amount: 0, status: 'Pledged', dateReceived: '', notes: '' }, wide: true });
  };
  App.actions.editContribution = (el) => {
    const c = App.findItem('contributions', el.dataset.id);
    if (c) App.openForm({ title: 'Edit contribution', coll: 'contributions', id: c.id, fields: cFields(c.type === 'Money' ? 'money' : 'kind').map((f) => (f.k === 'type' ? Object.assign({}, f, { options: CTYPES }) : f)), wide: true });
  };
  App.actions.delContribution = (el) => {
    const c = App.findItem('contributions', el.dataset.id);
    if (!c || !App.confirm(`Delete the contribution from ${c.contributor}?`)) return;
    App.removeItem('contributions', c.id); App.commitNow();
  };

  const expRows = () => {
    const rows = [['Category', 'Estimated', 'Actual', 'Paid', 'Outstanding', 'Payment deadline', 'Responsible', 'Vendor', 'Who pays', 'Notes']];
    App.state.budget.forEach((b) => rows.push([b.category, b.estimated, App.isBlank(b.actual) ? '' : b.actual, b.paid, C.rowOutstanding(b), b.deadline, b.responsible, b.vendor, (DONATION.find((d) => d[0] === b.donation) || [])[1], b.notes]));
    const t = C.budget();
    rows.push(['TOTAL', t.estimated, t.actual, t.paid, t.outstanding, '', '', '', '', `Approved max ${t.max}; remaining ${t.remaining}`]);
    rows.push([]);
    rows.push(['Contributor', 'Type', 'Description', 'Amount/Value', 'Status', 'Date received', 'Notes']);
    App.state.contributions.forEach((c) => rows.push([c.contributor, c.type, c.description, c.amount, c.status, c.dateReceived, c.notes]));
    return rows;
  };
  App.csvExpenseRows = expRows;
  App.actions.csvExpenses = () => { App.downloadCSV(`boo-boo-70th-expenses-${App.stamp()}.csv`, expRows()); App.toast('Expense CSV downloaded.'); };

  App.printers.budget = () => {
    const b = C.budget();
    const rows = App.state.budget.map((r) => [E(r.category), M(r.estimated), App.isBlank(r.actual) ? '\u2014' : M(r.actual), M(r.paid), M(C.rowOutstanding(r)), E(r.deadline ? App.fmtDate(r.deadline, 'short') : ''), E(r.responsible), E(r.vendor), E((DONATION.find((d) => d[0] === r.donation) || [])[1])]);
    rows.push(['<b>Total</b>', `<b>${M(b.estimated)}</b>`, `<b>${M(b.actual)}</b>`, `<b>${M(b.paid)}</b>`, `<b>${M(b.outstanding)}</b>`, '', '', '', '']);
    const cr = App.state.contributions.map((c) => [E(c.contributor), E(c.type), E(c.description), M(c.amount), E(c.status), E(c.dateReceived ? App.fmtDate(c.dateReceived, 'short') : '')]);
    return `<p>Approved maximum <b>${M(b.max)}</b> &bull; Estimated ${M(b.estimated)} &bull; Projected ${M(b.projected)} &bull; Remaining ${M(b.remaining)}</p>` +
      App.printTable(['Category', 'Estimated', 'Actual', 'Paid', 'Outstanding', 'Pay by', 'Responsible', 'Vendor', 'Who pays'], rows) +
      '<h2>Contributions</h2>' + App.printTable(['Contributor', 'Type', 'Description', 'Amount / value', 'Status', 'Received'], cr);
  };
  App.actions.printBudget = () => App.print('Budget & expenses', App.printers.budget());

  App.registerSection('budget', 'Budget & expenses', 'Money', { render }, () => {
    const b = C.budget();
    return b.projected > b.max ? { text: '!', kind: 'bad' } : null;
  });
})();
