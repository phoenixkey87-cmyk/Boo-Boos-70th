/* Food & beverage planning */
(function () {
  'use strict';
  const App = window.App, E = App.esc, C = App.Calc, M = App.money;
  const DCATS = ['Main', 'Side', 'Salad', 'Bread', 'Appetizer', 'Dessert', 'Other'];
  const TEMPS = [['hot', 'Hot'], ['cold', 'Cold'], ['room', 'Room temp']];
  const BSTATUS = ['Needed', 'Purchased', 'Donated'];
  const MODES = [['expected', 'Confirmed + pending (expected)'], ['confirmed', 'Confirmed only'], ['custom', 'Custom number']];

  const dFields = () => [
    { k: 'name', label: 'Dish', required: true, full: true },
    { k: 'cat', label: 'Category', type: 'select', options: DCATS },
    { k: 'temp', label: 'Serving temperature', type: 'select', options: TEMPS },
    { k: 'unit', label: 'Unit (lb, pans, trays, dozen\u2026)' },
    { k: 'perGuest', label: 'Units per guest', type: 'number', step: '0.01', min: 0, hint: 'Quantity = planned headcount \u00d7 this number, rounded up.' },
    { k: 'cost', label: 'Estimated cost per unit ($)', type: 'number', step: '0.01', min: 0 },
    { k: 'qtyOverride', label: 'Quantity override', type: 'number', step: '0.1', min: 0, nullable: true, hint: 'Leave blank to use the calculated quantity.' },
    { k: 'assignedTo', label: 'Assigned to (preparing or buying)', list: 'peopleList' },
    { k: 'pickupTime', label: 'Pickup / delivery time', type: 'time' },
    { k: 'dietary', label: 'Dietary notes (vegetarian, nuts, etc.)' },
    { k: 'equipment', label: 'Serving equipment needed', full: true },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true },
    { k: 'include', label: 'Include this dish in the plan', type: 'checkbox' }
  ];
  const bFields = () => [
    { k: 'name', label: 'Item', required: true, full: true },
    { k: 'unit', label: 'Unit' },
    { k: 'perGuest', label: 'Units per guest (0 = fixed quantity)', type: 'number', step: '0.01', min: 0 },
    { k: 'qty', label: 'Fixed quantity', type: 'number', step: '1', min: 0 },
    { k: 'unitCost', label: 'Estimated cost per unit ($)', type: 'number', step: '0.01', min: 0 },
    { k: 'owner', label: 'Assigned to', list: 'peopleList' },
    { k: 'status', label: 'Status', type: 'select', options: BSTATUS },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];
  const scenario = () => App.state.food.scenarios.find((s) => s.id === App.state.food.scenario) || App.state.food.scenarios[0];

  function addHours(hhmm, h) {
    const m = App.timeToMin(hhmm);
    if (m == null) return '';
    const t = (m + h * 60) % 1440;
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  }

  function render() {
    const f = App.state.food, hc = C.foodHeadcount(), sc = scenario();
    const foodBudget = (App.state.budget.find((b) => b.category === 'Food') || {}).estimated || 0;
    const bevBudget = (App.state.budget.find((b) => /^Beverages/i.test(b.category)) || {}).estimated || 0;
    const dishCols = [
      { h: 'Use', cls: 'c', cell: (d) => App.chk('dishes', d.id, 'include', d.include, '') },
      { h: 'Dish', cell: (d) => `<b>${E(d.name)}</b><small class="muted block">${E(d.cat)}${d.dietary ? ' \u2022 ' + E(d.dietary) : ''}</small>` },
      { h: 'Quantity', cls: 'num', cell: (d) => `<div class="qty">${App.inp('dishes', d.id, 'qtyOverride', App.isBlank(d.qtyOverride) ? '' : d.qtyOverride, { type: 'number', t: 'numnull', min: 0, step: '0.1', cls: 'tiny', ph: String(C.dishQty(Object.assign({}, d, { qtyOverride: null }), hc.planned)), label: 'Quantity override' })}<small class="muted">${E(d.unit)}</small></div>` },
      { h: '$ / unit', cls: 'num', cell: (d) => App.inp('dishes', d.id, 'cost', d.cost, { type: 'number', min: 0, step: '0.01', cls: 'money', label: 'Cost per unit' }) },
      { h: 'Est. cost', cls: 'num', cell: (d) => (d.include ? `<b>${M(C.dishQty(d, hc.planned) * App.num(d.cost))}</b>` : '<span class="muted">\u2014</span>') },
      { h: 'Assigned to', cell: (d) => App.inp('dishes', d.id, 'assignedTo', d.assignedTo, { list: 'peopleList', ph: 'Unassigned', label: 'Assigned to' }) },
      { h: 'Pickup', cell: (d) => App.inp('dishes', d.id, 'pickupTime', d.pickupTime, { type: 'time', label: 'Pickup time' }) },
      { h: 'Serve', cell: (d) => App.sel('dishes', d.id, 'temp', d.temp, TEMPS, { label: 'Temperature' }) },
      { h: 'Equipment', cell: (d) => `<small>${E(d.equipment)}</small>` },
      { h: '', cls: 'act', cell: (d) => `<button class="btn sm ghost" data-action="editDish" data-id="${d.id}">Edit</button> <button class="btn sm danger-o" data-action="delDish" data-id="${d.id}" aria-label="Delete ${E(d.name)}">Delete</button>` }
    ];
    const bevCols = [
      { h: 'Item', cell: (b) => `<b>${E(b.name)}</b>${b.notes ? `<small class="muted block">${E(b.notes)}</small>` : ''}` },
      { h: 'Status', cell: (b) => App.sel('beverages', b.id, 'status', b.status, BSTATUS, { label: 'Status' }) },
      { h: 'Quantity', cls: 'num', cell: (b) => (b.perGuest > 0 ? `<b>${C.beverageQty(b, hc.planned)}</b> <small class="muted">${E(b.unit)}</small>` : b.unit ? App.inp('beverages', b.id, 'qty', b.qty, { type: 'number', min: 0, cls: 'tiny', label: 'Quantity' }) + ` <small class="muted">${E(b.unit)}</small>` : '\u2014') },
      { h: '$ / unit', cls: 'num', cell: (b) => App.inp('beverages', b.id, 'unitCost', b.unitCost, { type: 'number', min: 0, step: '0.01', cls: 'money', label: 'Unit cost' }) },
      { h: 'Est. cost', cls: 'num', cell: (b) => M(C.beverageQty(b, hc.planned) * App.num(b.unitCost)) },
      { h: 'Assigned to', cell: (b) => App.inp('beverages', b.id, 'owner', b.owner, { list: 'peopleList', ph: 'Unassigned', label: 'Assigned to' }) },
      { h: '', cls: 'act', cell: (b) => `<button class="btn sm ghost" data-action="editBev" data-id="${b.id}">Edit</button> <button class="btn sm danger-o" data-action="delBev" data-id="${b.id}" aria-label="Delete ${E(b.name)}">Delete</button>` }
    ];
    const incl = sc.dishes.filter((d) => d.include);
    const hot = incl.filter((d) => d.temp === 'hot'), cold = incl.filter((d) => d.temp === 'cold');
    const pick = incl.filter((d) => d.pickupTime).sort((a, b) => a.pickupTime.localeCompare(b.pickupTime));
    const bevTotal = C.beverageTotal();
    const diet = C.dietary();
    const stop = addHours(f.serveTime, 2);
    const total = C.scenarioTotal(sc);
    return `${App.sectionHead('Food &amp; beverages', 'Quantities update from the guest count. Costs are planning estimates you can edit; replace them with real prices and quotes.',
      `<button class="btn ghost" data-action="printFood">Print</button>`)}
    ${App.peopleDatalist()}
    <section class="card"><h3>Planning headcount</h3>
      <div class="filters">
        <label class="inline">Plan for ${App.psel('food.headcountMode', f.headcountMode, MODES, { label: 'Headcount basis' })}</label>
        ${f.headcountMode === 'custom' ? `<label class="inline">Number ${App.pinp('food.customHeadcount', f.customHeadcount, { type: 'number', min: 0, cls: 'tiny', label: 'Custom headcount' })}</label>` : ''}
        <label class="inline">Extra buffer % ${App.pinp('food.buffer', f.buffer, { type: 'number', min: 0, cls: 'tiny', label: 'Buffer percent' })}</label>
        <label class="inline">Dinner served at ${App.pinp('food.serveTime', f.serveTime, { type: 'time', label: 'Dinner serve time' })}</label>
      </div>
      <p><b>${hc.base}</b> people (${hc.confirmed} confirmed, ${hc.expected} expected) + ${hc.buffer}% buffer = <b>${hc.planned}</b> servings planned.</p>
    </section>
    <h3 class="grp">Three affordable scenarios <span class="muted small">Food budget estimate: ${M(foodBudget)}</span></h3>
    <div class="cards3">${f.scenarios.map((s) => {
      const t = C.scenarioTotal(s), per = hc.planned ? t / hc.planned : 0;
      return `<div class="card scen ${s.id === f.scenario ? 'on' : ''}"><h3>${s.id}. ${E(s.name)}</h3><p class="muted">${E(s.blurb)}</p>
        <div class="big-num">${M(t)}</div><p class="muted small">about ${M(per)} per serving &bull; ${t > foodBudget ? `<span class="amt-due">${M(t - foodBudget)} over</span>` : `<span class="amt-ok">${M(foodBudget - t)} under</span>`} the food estimate</p>
        <div class="btn-row"><button class="btn ${s.id === f.scenario ? 'gold' : 'ghost'} sm" data-action="selectScenario" data-id="${s.id}">${s.id === f.scenario ? 'Selected' : 'Select'}</button><button class="btn ghost sm" data-action="scenarioToBudget" data-id="${s.id}">Use as Food budget</button></div></div>`;
    }).join('')}</div>
    <section class="card"><div class="card-head"><h3>Menu: ${E(sc.name)}</h3><button class="btn gold sm" data-action="addDish">+ Add dish</button></div>
      <p class="muted small">Suggested menu options: baked or fried chicken, pasta, meatballs, green beans, macaroni and cheese, salad, rolls and desserts. Uncheck anything you do not want. Scenario total: <b>${M(total)}</b>.</p>
      ${App.table(dishCols, sc.dishes, { empty: 'No dishes yet.', rowClass: (d) => (d.include ? '' : 'dim') })}
    </section>
    <div class="two-col">
      <section class="card"><h3>Pickup &amp; delivery schedule</h3>${pick.length ? `<ul class="dl-list">${pick.map((d) => `<li><span class="dl-date">${E(App.fmtTime(d.pickupTime))}</span><span class="dl-text">${E(d.name)} ${d.assignedTo ? `<em>${E(d.assignedTo)}</em>` : ''}</span></li>`).join('')}</ul>` : '<p class="muted">Add pickup times to dishes to build this schedule.</p>'}</section>
      <section class="card"><h3>Dietary restrictions from the guest list</h3>${diet.length ? `<ul class="plain">${diet.map((d) => `<li><b>${E(d.label)}</b>: ${E(d.names.join(', '))}</li>`).join('')}</ul>` : '<p class="muted">None recorded. Add them on the Guests page and they will appear here.</p>'}</section>
    </div>
    <h3 class="grp">Beverages (BYOB) <span class="muted small">Guests bring their own alcohol. This list covers everything else.</span></h3>
    <section class="card"><div class="card-head"><h3>Beverage station checklist</h3><button class="btn gold sm" data-action="addBev">+ Add item</button></div>
      ${App.table(bevCols, App.state.beverages, { empty: 'No items.', foot: `<tr class="total"><td data-label="">Total</td><td colspan="3"></td><td class="num" data-label="Est. cost">${M(bevTotal)}</td><td colspan="2"></td></tr>` })}
      <p class="muted small">Beverage budget estimate is ${M(bevBudget)}. ${bevTotal > bevBudget ? `<span class="amt-due">This list is ${M(bevTotal - bevBudget)} over.</span>` : 'This list fits.'} Cups are counted under Decor &amp; supplies.</p>
    </section>
    <h3 class="grp">Food safety</h3>
    <div class="two-col">
      <section class="card"><h3>Keep hot food hot, cold food cold</h3>
        <p><b>Hot (135\u00b0F or above):</b> ${hot.length ? hot.map((d) => E(d.name)).join(', ') : 'none selected'}.<br><b>Cold (41\u00b0F or below):</b> ${cold.length ? cold.map((d) => E(d.name)).join(', ') : 'none selected'}.</p>
        <ul class="plain"><li><b>Hot plan:</b> transport in insulated carriers, reheat to 165\u00b0F, hold in warming trays, roasters or slow cookers on warm. Check temperature with a thermometer.</li><li><b>Cold plan:</b> keep in coolers with ice packs until serving, serve salads in bowls set in ice, and refill in small batches.</li></ul>
        <p class="notice">Dinner is served at ${E(App.fmtTime(f.serveTime))}. Perishable food should be put away or discarded by <b>${E(App.fmtTime(stop))}</b> (2 hours), or 1 hour if the room is above 90\u00b0F.</p>
      </section>
      <section class="card"><h3>Food safety checklist</h3><ul class="checklist">${App.state.foodSafety.map((x) => `<li>${App.chk('foodSafety', x.id, 'done', x.done, x.text)}</li>`).join('')}</ul></section>
    </div>`;
  }

  App.actions.selectScenario = (el) => { App.state.food.scenario = +el.dataset.id; App.commitNow(); };
  App.actions.scenarioToBudget = (el) => {
    const sc = App.state.food.scenarios.find((s) => s.id === +el.dataset.id), row = App.state.budget.find((b) => b.category === 'Food');
    if (!sc || !row) { App.toast('No "Food" budget line found.', 'error'); return; }
    row.estimated = C.scenarioTotal(sc); App.commitNow(); App.toast(`Food budget estimate set to ${M(row.estimated)}.`);
  };
  App.actions.addDish = () => App.openForm({ title: 'Add dish', coll: 'dishes', prefix: 'd', fields: dFields(), wide: true, defaults: { name: '', cat: 'Main', unit: 'servings', perGuest: 1, cost: 0, temp: 'hot', include: true, assignedTo: '', pickupTime: '', dietary: '', equipment: '', notes: '', qtyOverride: null }, insert: (item) => scenario().dishes.push(item) });
  App.actions.editDish = (el) => App.openForm({ title: 'Edit dish', coll: 'dishes', id: el.dataset.id, fields: dFields(), wide: true });
  App.actions.delDish = (el) => { const d = App.findItem('dishes', el.dataset.id); if (d && App.confirm(`Delete "${d.name}"?`)) { App.removeItem('dishes', d.id); App.commitNow(); } };
  App.actions.addBev = () => App.openForm({ title: 'Add beverage item', coll: 'beverages', prefix: 'bv', fields: bFields(), wide: true, defaults: { name: '', unit: '', perGuest: 0, qty: 0, unitCost: 0, owner: '', status: 'Needed', notes: '' } });
  App.actions.editBev = (el) => App.openForm({ title: 'Edit beverage item', coll: 'beverages', id: el.dataset.id, fields: bFields(), wide: true });
  App.actions.delBev = (el) => { const b = App.findItem('beverages', el.dataset.id); if (b && App.confirm(`Delete "${b.name}"?`)) { App.removeItem('beverages', b.id); App.commitNow(); } };

  App.actions.printFood = () => {
    const hc = C.foodHeadcount(), sc = scenario();
    const rows = sc.dishes.filter((d) => d.include).map((d) => [E(d.name), C.dishQty(d, hc.planned) + ' ' + E(d.unit), M(C.dishQty(d, hc.planned) * App.num(d.cost)), E(d.assignedTo), E(d.pickupTime ? App.fmtTime(d.pickupTime) : ''), E(d.temp), E(d.equipment)]);
    const bev = App.state.beverages.map((b) => [E(b.name), b.perGuest > 0 || b.qty ? C.beverageQty(b, hc.planned) + ' ' + E(b.unit) : '', M(C.beverageQty(b, hc.planned) * App.num(b.unitCost)), E(b.owner), E(b.status)]);
    App.print('Food & beverage plan', `<p>${E(sc.name)} &bull; ${hc.planned} servings planned (${hc.base} people + ${hc.buffer}% buffer) &bull; Estimated ${M(C.scenarioTotal(sc))}</p>` + App.printTable(['Dish', 'Quantity', 'Est. cost', 'Assigned to', 'Pickup', 'Serve', 'Equipment'], rows) + '<h2>Beverage checklist (BYOB)</h2>' + App.printTable(['Item', 'Quantity', 'Est. cost', 'Assigned to', 'Status'], bev));
  };

  App.registerSection('food', 'Food & beverages', 'Planning', { render }, null);
})();
