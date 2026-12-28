/* Decorations & supplies inventory */
(function () {
  'use strict';
  const App = window.App, E = App.esc, C = App.Calc, M = App.money;
  const GROUPS = ['Decor', 'Tables', 'Banner', 'Tableware', 'Food service', 'Beverage', 'Cleanup', 'Setup', 'Other'];
  App.ui.supplies = { q: '', status: '', group: '' };

  const fields = () => [
    { k: 'name', label: 'Item', required: true, full: true },
    { k: 'group', label: 'Category', type: 'select', options: GROUPS },
    { k: 'status', label: 'Status', type: 'select', options: C.SUPPLY_STATUS },
    { k: 'qty', label: 'Quantity (fixed)', type: 'number', step: '1', min: 0 },
    { k: 'perGuest', label: 'Or quantity per guest', type: 'number', step: '0.1', min: 0, hint: 'If above 0, quantity = headcount \u00d7 this number.' },
    { k: 'unitCost', label: 'Estimated cost per unit ($)', type: 'number', step: '0.01', min: 0 },
    { k: 'owner', label: 'Owner / who is bringing it', list: 'peopleList' },
    { k: 'diy', label: 'Inexpensive or DIY alternative', type: 'textarea', full: true },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];

  function render() {
    const u = App.ui.supplies, s = App.state, sum = C.supplies(), heads = C.foodHeadcount().planned;
    const q = (u.q || '').toLowerCase();
    const items = s.supplies.filter((i) => (!u.status || i.status === u.status) && (!u.group || i.group === u.group) && (!q || `${i.name} ${i.owner} ${i.diy} ${i.notes}`.toLowerCase().includes(q)));
    const cols = [
      { h: 'Item', cell: (i) => `<b>${E(i.name)}</b><small class="muted block">${E(i.group)}</small>` },
      { h: 'Status', cell: (i) => App.sel('supplies', i.id, 'status', i.status, C.SUPPLY_STATUS, { cls: 'ss-' + i.status.toLowerCase(), label: 'Status' }) },
      { h: 'Qty', cls: 'num', cell: (i) => (i.perGuest > 0 ? `<b>${C.supplyQty(i, heads)}</b><small class="muted block">${i.perGuest}/guest</small>` : App.inp('supplies', i.id, 'qty', i.qty, { type: 'number', min: 0, step: '1', cls: 'tiny', label: 'Quantity' })) },
      { h: 'Unit $', cls: 'num', cell: (i) => App.inp('supplies', i.id, 'unitCost', i.unitCost, { type: 'number', min: 0, step: '0.01', cls: 'money', label: 'Unit cost' }) },
      { h: 'Est. total', cls: 'num', cell: (i) => M(C.supplyQty(i, heads) * App.num(i.unitCost)) },
      { h: 'Owner', cell: (i) => App.inp('supplies', i.id, 'owner', i.owner, { list: 'peopleList', ph: 'Unassigned', label: 'Owner' }) },
      { h: 'Inexpensive / DIY idea', cell: (i) => `<small>${E(i.diy)}</small>` },
      { h: '', cls: 'act', cell: (i) => `<button class="btn sm ghost" data-action="editSupply" data-id="${i.id}">Edit</button> <button class="btn sm danger-o" data-action="delSupply" data-id="${i.id}" aria-label="Delete ${E(i.name)}">Delete</button>` }
    ];
    const pill = (v, label, n) => `<button class="pill ${u.status === v ? 'on' : ''}" data-action="supplyStatus" data-v="${v}">${label} <b>${n}</b></button>`;
    const sections = (u.status ? [u.status] : C.SUPPLY_STATUS).map((st) => {
      const rows = items.filter((i) => i.status === st);
      if (!rows.length && !u.status) return '';
      return `<section class="card"><h3>${st} <span class="badge">${rows.length}</span></h3>${App.table(cols, rows, { empty: 'No items.' })}</section>`;
    }).join('');
    return `${App.sectionHead('Decorations &amp; supplies', `Quantities for per-guest items use a headcount of ${heads}. Set a unit cost to see estimated totals.`, '<button class="btn gold" data-action="addSupply">+ Add item</button><button class="btn ghost" data-action="printSupplies">Print checklist</button>')}
    ${App.peopleDatalist()}
    <div class="strip"><div class="strip-item"><b>${sum.total}</b><span>Total items</span></div><div class="strip-item"><b>${sum.by.Owned + sum.by.Donated}</b><span>Owned / donated</span></div><div class="strip-item"><b>${sum.by.Ordered}</b><span>Ordered</span></div><div class="strip-item"><b>${sum.by.Purchased}</b><span>Purchased</span></div><div class="strip-item"><b>${sum.by.Needed}</b><span>Still needed</span></div><div class="strip-item"><b>${M(sum.remainingCost)}</b><span>Est. cost to still buy</span><small class="tag estimated">Estimated</small></div></div>
    <div class="card"><div class="pills">${pill('', 'All', sum.total)}${C.SUPPLY_STATUS.map((st) => pill(st, st, sum.by[st] || 0)).join('')}</div>
      <div class="filters">${App.uinp('supplies.q', 'Search items\u2026', { label: 'Search supplies' })}${App.usel('supplies.group', [['', 'All categories']].concat(GROUPS.map((g) => [g, g])), 'Filter by category')}</div></div>
    ${sections || '<div class="empty">No items match.</div>'}
    <section class="card"><h3>Saving money: where to look first</h3>
      <ul class="plain">
        <li><b>Borrow first.</b> Ask family and church friends for coolers, serving utensils, extension cords, warming trays, cake stands, folding tables and a banner stand.</li>
        <li><b>Dollar stores.</b> Plates, cups, napkins, utensils, LED candles, glass votive holders, tinsel, streamers, confetti, trash bags and paper towels.</li>
        <li><b>Discount retailers and warehouse clubs.</b> Buy tableware, ice, water and soda in bulk, and compare the per-item price against the dollar store.</li>
        <li><b>Thrift stores.</b> Glass candle holders, cake stands, serving bowls and trays. Spray-paint mismatched pieces gold or silver for a matching look.</li>
        <li><b>Use what you have.</b> The mirror pieces and Janice\u2019s linens carry most of the table look. Gold and silver accents on top are enough.</li>
        <li><b>Keep the palette strict.</b> Black, gold and silver only. Plain solid colors look more expensive than patterned party packs.</li>
      </ul>
    </section>`;
  }

  App.actions.supplyStatus = (el) => { App.ui.supplies.status = el.dataset.v; App.refresh(); };
  App.actions.addSupply = () => App.openForm({ title: 'Add item', coll: 'supplies', prefix: 's', fields: fields(), wide: true, defaults: { name: '', group: 'Decor', status: 'Needed', qty: 1, perGuest: 0, unitCost: 0, owner: '', diy: '', notes: '' } });
  App.actions.editSupply = (el) => App.openForm({ title: 'Edit item', coll: 'supplies', id: el.dataset.id, fields: fields(), wide: true });
  App.actions.delSupply = (el) => { const i = App.findItem('supplies', el.dataset.id); if (i && App.confirm(`Delete "${i.name}"?`)) { App.removeItem('supplies', i.id); App.commitNow(); } };

  App.actions.printSupplies = () => {
    const heads = C.foodHeadcount().planned;
    const rows = App.state.supplies.slice().sort((a, b) => C.SUPPLY_STATUS.indexOf(a.status) - C.SUPPLY_STATUS.indexOf(b.status)).map((i) => [i.status === 'Needed' || i.status === 'Ordered' ? '\u2610' : '\u2611', E(i.name), E(i.status), C.supplyQty(i, heads), E(i.owner), M(C.supplyQty(i, heads) * App.num(i.unitCost))]);
    App.print('Decorations & supplies checklist', App.printTable(['', 'Item', 'Status', 'Qty', 'Owner', 'Est. total'], rows));
  };

  App.registerSection('supplies', 'Decor & supplies', 'Planning', { render }, null);
})();
