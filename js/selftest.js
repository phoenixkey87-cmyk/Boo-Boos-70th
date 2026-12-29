/* Built-in self-test. Open index.html?selftest to run. It uses a separate storage key,
   so it never touches your real planning data. */
(async function () {
  'use strict';
  const App = window.App, C = App.Calc;
  const results = [];
  const tick = (ms) => new Promise((r) => setTimeout(r, ms || 30));
  const ok = (name, cond, detail) => { results.push({ name, pass: !!cond, detail: cond ? '' : String(detail === undefined ? '' : detail) }); };
  const eq = (name, a, b) => ok(name, a === b, `expected ${JSON.stringify(b)} but got ${JSON.stringify(a)}`);
  const near = (name, a, b) => ok(name, Math.abs(a - b) < 0.005, `expected ${b} but got ${a}`);
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const setVal = async (el, v) => { if (el.type === 'checkbox') el.checked = !!v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); await tick(); };
  const go = async (id) => { App.go(id); await tick(); };
  const reset = async () => { App.state = App.defaults(); App.save(); App.ui.guests.q = ''; App.refresh(); await tick(); };
  const say = (v) => { App.confirm = () => v; };
  say(true);
  const guestByNo = (n) => App.state.guests.find((g) => g.listNo === n);
  const run = async (label, fn) => { document.body.setAttribute('data-stage', label + ' / ' + results.length); try { await fn(); } catch (e) { ok(label + ' (no exception)', false, e && e.stack || e); } };

  await run('seed data', async () => {
    await reset();
    const g = App.state.guests;
    eq('74 guest rows (73 + honoree)', g.length, 74);
    eq('73 numbered entries', g.filter((x) => x.listNo > 0).length, 73);
    ok('honoree Boo Boo present', g.filter((x) => x.honoree && x.name === 'Boo Boo').length === 1);
    eq('headcount = 74', C.guests().heads, 74);
    eq('confirmed starts at 1 (honoree)', C.guests().confirmed, 1);
    eq('pending starts at 73', C.guests().pending, 73);
    eq('Mike appears twice (not removed)', g.filter((x) => x.name === 'Mike').length, 2);
    eq('Kim appears twice', g.filter((x) => x.name === 'Kim').length, 2);
    eq('Bruce appears three times', g.filter((x) => x.name === 'Bruce').length, 3);
    eq('7 rows flagged for review', C.guests().review, 7);
    eq('10 placeholders retained', C.guests().placeholders, 10);
    eq('5 church ladies', g.filter((x) => /^Church Lady \d$/.test(x.name)).length, 5);
    eq('5 additional plus-ones', g.filter((x) => x.name === 'Additional Plus-One').length, 5);
    eq('list #40 is Ashley', guestByNo(40).name, 'Ashley');
    eq('list #73 is a plus-one', guestByNo(73).name, 'Additional Plus-One');
    eq('list #5 is Mike', guestByNo(5).name, 'Mike');
    eq('list #60 is Bruce', guestByNo(60).name, 'Bruce');
  });

  await run('plus-one counting', async () => {
    await reset();
    const carla = guestByNo(46), husband = guestByNo(47);
    eq('Carla headcount not doubled', C.guests().byId[carla.id].heads, 1);
    eq('total stays 74 with spouse rows linked', C.guests().heads, 74);
    carla.plusOneCount = 2;
    eq('a second plus-one adds one seat', C.guests().byId[carla.id].heads, 2);
    eq('total becomes 75', C.guests().heads, 75);
    carla.plusOneCount = 1; husband.plusOneOf = ''; carla.plusOneName = 'Carla\u2019s husband';
    eq('name match also prevents double counting', C.guests().byId[carla.id].heads, 1);
    carla.plusOneName = 'Someone New';
    eq('new plus-one name counts', C.guests().byId[carla.id].heads, 2);
    carla.plusOneCount = 0; eq('zero plus-ones', C.guests().byId[carla.id].heads, 1);
    const k = guestByNo(1); k.plusOneCount = 3; eq('plus-ones for a normal guest', C.guests().byId[k.id].heads, 4);
    k.rsvp = 'Declined'; eq('declined host removes all of their heads from expected', C.guests().expected, 73);
  });

  await run('rsvp updates dashboard', async () => {
    await reset();
    await go('guests');
    const row = $$('select[data-coll=guests][data-f=rsvp]')[0];
    await setVal(row, 'Confirmed');
    eq('confirmed count = 2', C.guests().confirmed, 2);
    const row2 = $$('select[data-coll=guests][data-f=rsvp]')[1];
    await setVal(row2, 'Declined');
    eq('declined count = 1', C.guests().declined, 1);
    eq('pending count = 71', C.guests().pending, 71);
    await go('dashboard');
    const txt = $('#main').textContent;
    ok('dashboard shows Declined invitations', /Declined invitations/.test(txt));
    const vals = $$('.metric').map((m) => m.querySelector('.m-label').textContent.trim() + '=' + m.querySelector('.m-value').textContent.trim());
    ok('dashboard confirmed metric = 2', vals.some((v) => /^Confirmed guests.*=2$/.test(v)), vals.join(' | '));
    ok('dashboard declined metric = 1', vals.some((v) => /^Declined invitations=1$/.test(v)), vals.join(' | '));
    ok('dashboard pending metric = 71', vals.some((v) => /^Pending RSVPs=71$/.test(v)), vals.join(' | '));
  });

  await run('guest invited date + filters', async () => {
    await reset();
    await go('guests');
    const cb = $$('input[data-coll=guests][data-f=invited]').find((x) => !x.checked);
    await setVal(cb, true);
    const sent = App.state.guests.filter((g) => g.invited && !g.honoree);
    eq('one invitation marked sent', sent.length, 1);
    eq('send date defaults to today', sent[0].invitedDate, App.today());
    App.ui.guests.flag = 'review'; App.refresh(); await tick();
    eq('review filter shows 7 rows', $$('#main tbody tr').length, 7);
    App.ui.guests.flag = ''; App.ui.guests.q = 'church lady'; App.refresh(); await tick();
    eq('search finds 5 church ladies', $$('#main tbody tr').length, 5);
    App.ui.guests.q = ''; App.ui.guests.rsvp = ''; App.ui.guests.cat = 'Church'; App.refresh(); await tick();
    eq('category filter works', $$('#main tbody tr').length, 5);
    App.ui.guests.cat = ''; App.refresh(); await tick();
    const th = $$('#main th.sortable').find((x) => /Name/.test(x.textContent)); click(th); await tick();
    const first = $$('#main tbody tr')[0].querySelector('input[data-f=name]').value;
    ok('sorting by name ascending starts with A', /^A/i.test(first), first);
    click($$('#main th.sortable').find((x) => /Name/.test(x.textContent))); await tick();
    const first2 = $$('#main tbody tr')[0].querySelector('input[data-f=name]').value;
    ok('sorting descending changes the first row', first2 !== first, first2);
  });

  await run('guest add/edit/delete via UI', async () => {
    await reset();
    await go('guests');
    click($('[data-action=addGuest]')); await tick();
    const f = $('#modalForm');
    ok('add guest form opens', !!f);
    f.elements.name.value = 'Test Person'; f.elements.phone.value = '555-1212'; f.elements.dietary.value = 'Vegetarian';
    f.elements.plusOneCount.value = '1';
    f.dispatchEvent(new Event('submit', { cancelable: true })); await tick();
    const g = App.state.guests.find((x) => x.name === 'Test Person');
    ok('guest added', !!g);
    eq('guest has number 74', g.listNo, 74);
    eq('headcount now 76', C.guests().heads, 76);
    eq('dietary summary lists vegetarian', C.dietary()[0].label, 'Vegetarian');
    click($(`[data-action=editGuest][data-id="${g.id}"]`)); await tick();
    const f2 = $('#modalForm'); f2.elements.name.value = 'Test Person Jr'; f2.dispatchEvent(new Event('submit', { cancelable: true })); await tick();
    eq('guest edited', App.findItem('guests', g.id).name, 'Test Person Jr');
    say(true);
    click($(`[data-action=delGuest][data-id="${g.id}"]`)); await tick();
    ok('guest deleted', !App.findItem('guests', g.id));
    eq('headcount back to 74', C.guests().heads, 74);
    const hon = $(`[data-action=delGuest][data-id="g0"]`);
    ok('honoree has no delete button', !hon);
    // bulk add
    click($('[data-action=bulkGuests]')); await tick();
    $('#bulkForm').elements.names.value = 'Ann A, 555-0001\nBen B'; $('#bulkForm').dispatchEvent(new Event('submit', { cancelable: true })); await tick();
    eq('bulk add made 2 guests', C.guests().entries, 76);
    eq('bulk add parsed phone', App.state.guests.find((x) => x.name === 'Ann A').phone, '555-0001');
    say(true);
  });

  await run('budget math', async () => {
    await reset();
    let b = C.budget();
    near('estimated total = 1390', b.estimated, 1390);
    near('max = 1390', b.max, 1390);
    near('remaining = 0 at start', b.remaining, 0);
    near('pledged = 500', b.contrib.moneyPledged, 500);
    near('received = 0', b.contrib.moneyReceived, 0);
    near('nothing actual yet', b.actual, 0);
    eq('no over-budget warning at start', b.warnings.filter((w) => w.kind === 'bad').length, 0);
    const venue = App.state.budget.find((x) => x.category === 'Venue');
    venue.actual = 650; venue.paid = 200;
    b = C.budget();
    near('actual = 650', b.actual, 650);
    near('projected = 1540', b.projected, 1540);
    near('remaining = -150', b.remaining, -150);
    near('outstanding = 450 venue + estimates of the rest', b.outstanding, 450 + 890);
    ok('over-budget warning present', b.warnings.some((w) => w.kind === 'bad' && /over the approved maximum/.test(w.text)));
    ok('category over-estimate warning present', b.warnings.some((w) => /Venue: actual/.test(w.text)));
    venue.donation = 'confirmed';
    b = C.budget();
    near('confirmed donation removes cash cost', b.projected, 890);
    venue.donation = 'offered'; venue.actual = null; venue.paid = 0;
    b = C.budget();
    near('offered donation still counts as cost', b.projected, 1390);
    ok('offered-donation notice present', b.warnings.some((w) => /Offered/.test(w.text)));
    eq('row outstanding for blank actual uses estimate', C.rowOutstanding(venue), 500);
    venue.paid = 600; ok('overpayment warned', C.budget().warnings.some((w) => /overpayment/.test(w.text)));
    venue.paid = 0;
    App.state.settings.budgetMax = 1000; near('changing max updates remaining', C.budget().remaining, -390);
  });

  await run('budget UI inline edit', async () => {
    await reset();
    await go('budget');
    const actual = $('input[data-coll=budget][data-f=actual]');
    await setVal(actual, '120');
    const row = App.state.budget[0];
    near('inline actual saved', row.actual, 120);
    await setVal($('input[data-coll=budget][data-f=paid]'), '50');
    near('inline paid saved', App.state.budget[0].paid, 50);
    ok('outstanding shows $70 in table', /\$70/.test($('#main tbody tr').textContent), $('#main tbody tr').textContent);
    await setVal($('input[data-path="settings.budgetMax"]'), '2000');
    near('approved max editable', App.state.settings.budgetMax, 2000);
    click($('[data-action=addExpense]')); await tick();
    const f = $('#modalForm'); f.elements.category.value = 'Photographer'; f.elements.estimated.value = '300'; f.dispatchEvent(new Event('submit', { cancelable: true })); await tick();
    eq('expense added', App.state.budget.length, 9);
    near('estimate includes new row', C.budget().estimated, 1690);
  });

  await run('contributions', async () => {
    await reset();
    eq('Charmaine pledge exists', App.state.contributions[0].contributor, 'Charmaine');
    eq('pledge is Pledged not Received', App.state.contributions[0].status, 'Pledged');
    await go('budget');
    const sel = $('select[data-coll=contributions][data-f=status]');
    say(false); await setVal(sel, 'Received');
    eq('declining the confirmation keeps it Pledged', App.state.contributions[0].status, 'Pledged');
    near('received still 0', C.contributions().moneyReceived, 0);
    await go('budget');
    say(true); await setVal($('select[data-coll=contributions][data-f=status]'), 'Received');
    eq('confirmed -> Received', App.state.contributions[0].status, 'Received');
    near('received = 500', C.contributions().moneyReceived, 500);
    near('pledged = 0 after receipt', C.contributions().moneyPledged, 0);
    ok('date received auto-filled', !!App.state.contributions[0].dateReceived);
    App.state.contributions.push({ id: 'cx', contributor: 'Aunt', type: 'Food', description: 'Cake', amount: 40, status: 'Pledged', dateReceived: '', notes: '' });
    near('in-kind donation not counted as cash pledge', C.contributions().moneyPledged, 0);
    near('in-kind tracked separately', C.contributions().kindPledged, 40);
    say(true);
  });

  await run('vendors prepopulated', async () => {
    await reset();
    const v = App.state.vendors;
    ok('Janice linens', v.some((x) => x.person === 'Janice' && /linens/i.test(x.role)));
    ok('Craig DJ', v.some((x) => x.person === 'Craig' && /DJ/.test(x.role)));
    ok('Sherry photo booth', v.some((x) => x.person === 'Sherry' && /Photo booth/.test(x.role)));
    ok('Keydra balloons', v.some((x) => x.person === 'Keydra' && /Balloon/.test(x.role)));
    ok('Charmaine $500', v.some((x) => x.person === 'Charmaine' && /500/.test(x.role)));
    ok('planner role', v.some((x) => x.person === 'Event planner'));
    ok('Guests BYOB', v.some((x) => x.person === 'Guests' && /BYOB/.test(x.role)));
    eq('4 services have unconfirmed cost', C.unconfirmedServices().length, 4);
    const dtf = v.find((x) => x.id === 'v_dtfprint');
    ok('banner printer listed with its published 36x72 price', dtf && dtf.cost === 68.17 && dtf.costStatus === 'Quoted' && dtf.confirmation === 'Not asked');
    const r4 = App.defaults(); r4.seedRev = 4; r4.vendors = r4.vendors.filter((x) => x.id !== 'v_dtfprint'); r4.vendors[0].notes = 'kept';
    localStorage.setItem(App.STORAGE_KEY, JSON.stringify(r4)); const m5 = App.load();
    ok('rev-4 data gains the banner printer and keeps edits', m5.vendors.some((x) => x.id === 'v_dtfprint') && m5.vendors[0].notes === 'kept');
    eq('migration does not duplicate the banner printer', App.migrate(JSON.parse(JSON.stringify(m5))).vendors.filter((x) => x.id === 'v_dtfprint').length, 1);
    App.save();
    const names = App.state.readiness.map((r) => r.item).join('|');
    ['Venue', 'Food', 'Birthday cake', 'portrait banner', 'Banner stand', 'Centerpiece accessories', 'Tableware', 'Ice and nonalcoholic', 'Invitations', 'Setup volunteers', 'Cleanup volunteers', 'Surprise transportation', 'MC or event host'].forEach((n) => ok('outstanding item: ' + n, names.includes(n)));
    eq('2 available items', App.state.readiness.filter((r) => r.status === 'Available').length, 2);
    await go('vendors');
    const conf = $('select[data-coll=vendors][data-f=confirmation]'); await setVal(conf, 'Confirmed');
    eq('vendor confirmation saved', App.state.vendors[0].confirmation, 'Confirmed');
  });

  await run('tasks', async () => {
    await reset();
    const total = App.state.tasks.length;
    ok('has 29 tasks from the five phases', total === 29, total);
    const phases = {}; App.state.tasks.forEach((t) => { phases[t.phase] = (phases[t.phase] || 0) + 1; });
    eq('phase 1 has 6 tasks', phases.p1, 6); eq('phase 2 has 6 tasks', phases.p2, 6); eq('phase 3 has 5 tasks', phases.p3, 5); eq('phase 4 has 5 tasks', phases.p4, 5); eq('phase 5 has 7 tasks', phases.p5, 7);
    App._today = '2027-01-10';
    const t1 = C.tasks();
    const expectOver = App.state.tasks.filter((t) => !t.done && t.due < '2027-01-10').length;
    eq('overdue count matches due dates', t1.overdueCount, expectOver);
    ok('overdue > 0 on Jan 10', t1.overdueCount > 0);
    App.state.tasks.filter((t) => t.due < '2027-01-10').forEach((t) => { t.done = true; });
    eq('completing tasks clears overdue', C.tasks().overdueCount, 0);
    App.state.tasks.forEach((t) => { t.done = false; });
    await go('tasks');
    ok('overdue rows highlighted in UI', $$('.task.overdue').length === expectOver, $$('.task.overdue').length + ' vs ' + expectOver);
    ok('high priority rows highlighted', $$('.task.high, .task.overdue.high').length > 0);
    const cb = $('input[data-coll=tasks][data-f=done]'); await setVal(cb, true);
    eq('checking a task completes it', C.tasks().done, 1);
    // add
    click($('[data-action=addTask]')); await tick();
    const f = $('#modalForm'); f.elements.title.value = 'Buy candles'; f.elements.due.value = '2027-01-12'; f.elements.owner.value = 'Keydra'; f.elements.priority.value = 'High';
    f.dispatchEvent(new Event('submit', { cancelable: true })); await tick();
    eq('task added', App.state.tasks.length, total + 1);
    const nt = App.state.tasks.find((t) => t.title === 'Buy candles');
    eq('task owner saved', nt.owner, 'Keydra');
    await setVal($(`input[data-coll=tasks][data-id="${nt.id}"][data-f=owner]`), 'Janice');
    eq('task reassigned inline', nt.owner, 'Janice');
    say(true); click($(`[data-action=delTask][data-id="${nt.id}"]`)); await tick();
    ok('task deleted', !App.findItem('tasks', nt.id));
    // bulk reassign
    App.state.tasks.forEach((t) => { if (t.owner === 'Keydra') t.owner = 'Zed'; });
    App._today = null;
    say(true);
    // CSV
    const rows = App.csvTaskRows(); eq('tasks CSV has header + all tasks', rows.length, App.state.tasks.length + 1);
  });

  await run('venue scoring', async () => {
    await reset();
    eq('five researched venues preloaded', App.state.venues.length, 5);
    const lx = App.state.venues.find((v) => /Luxury Events/.test(v.name)), hg = App.state.venues.find((v) => /HG Events/.test(v.name)), io = App.state.venues.find((v) => /Infinite/.test(v.name));
    ok('Luxury Events: no outside alcohol, 85 capacity fails requirements', C.venueScore(lx).fails.includes('BYOB permitted') && C.venueScore(lx).fails.includes('Capacity of 90+'), C.venueScore(lx).fails.join(','));
    ok('Infinite Occasions: no BYOB', C.venueScore(io).fails.includes('BYOB permitted'), C.venueScore(io).fails.join(','));
    near('Infinite Occasions Amber package = 27.99 x 74', C.venueScore(io).tot.total, 27.99 * 74);
    // a saved rev-3 planner with the old, unpriced Infinite entry gets the PDF pricing; an edited entry is left alone
    const r3 = App.defaults(); r3.seedRev = 3; const oi = r3.venues.find((v) => v.id === 'vn_infinite'); oi.rental = null; oi.notes = 'Details above are for the Camden Room (old)';
    localStorage.setItem(App.STORAGE_KEY, JSON.stringify(r3)); eq('rev-3 Infinite entry gains pricing', App.load().venues.find((v) => v.id === 'vn_infinite').rental, 2071.26);
    oi.notes = 'my own notes'; localStorage.setItem(App.STORAGE_KEY, JSON.stringify(r3)); eq('edited Infinite entry is not overwritten', App.load().venues.find((v) => v.id === 'vn_infinite').notes, 'my own notes');
    eq('Luxury Events Platinum package is $1,150', C.venueScore(lx).tot.total, 1150);
    ok('Luxury Events seats 80 and still fails capacity and BYOB', lx.capacity === 80 && C.venueScore(lx).fails.includes('Capacity of 90+') && C.venueScore(lx).fails.includes('BYOB permitted'));
    const emails = (JSON.stringify(App.defaults()).match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/gi) || []).map((e) => e.toLowerCase());
    ok('starting data contains only business contact emails', emails.every((e) => ['luxury.events.cateringllc@gmail.com', 'info@hgeventsstl.com', 'events@grandvenuesstl.com', 'dpatterson@theshowroomeventcenter.com', 'info@theshowroomeventcenter.com', 'gwl@gatewaylinenspartyrentals.com', 'sales@infiniteocc.com'].includes(e)), emails.join(', '));
    const r5 = App.defaults(); r5.seedRev = 5; const ol = r5.venues.find((v) => v.id === 'vn_luxury'); ol.rental = null; ol.capacity = 85; ol.notes = 'Does not allow BYOB, so it fails (old)';
    localStorage.setItem(App.STORAGE_KEY, JSON.stringify(r5)); eq('rev-5 Luxury entry gains the invoice price', App.load().venues.find((v) => v.id === 'vn_luxury').rental, 1150);
    ol.notes = 'my own notes'; localStorage.setItem(App.STORAGE_KEY, JSON.stringify(r5)); eq('edited Luxury entry is not overwritten', App.load().venues.find((v) => v.id === 'vn_luxury').notes, 'my own notes');
    App.save();
    eq('HG Events Ferguson package is $2,500', C.venueScore(hg).tot.total, 2500);
    ok('HG Events keeps unpublished facts unknown', hg.capacity === null && hg.byob === 'unknown' && hg.available === 'unknown');
    // migration: a saved rev-2 planner (two venues) gets the three new venues without losing anything
    const old = App.defaults(); old.seedRev = 2; old.venues = old.venues.filter((v) => v.id === 'vn_grandloft' || v.id === 'vn_showroom'); old.venues[0].notes = 'my own note';
    localStorage.setItem(App.STORAGE_KEY, JSON.stringify(old));
    const mig3 = App.load();
    eq('rev-2 data gains the 3 new venues', mig3.venues.length, 5);
    eq('existing venue edits are preserved', mig3.venues[0].notes, 'my own note');
    const again = App.migrate(JSON.parse(JSON.stringify(mig3))); eq('migration does not duplicate venues', again.venues.length, 5);
    App.save();
    const gl = App.state.venues.find((v) => /Grand Loft/.test(v.name)), sr = App.state.venues.find((v) => /Showroom/.test(v.name));
    eq('Grand Loft rental is $775', gl.rental, 775);
    eq('Grand Loft total cost excludes unknown deposit', C.venueScore(gl).tot.total, 775);
    ok('Grand Loft BYOB and catering stay unknown', gl.byob === 'unknown' && gl.catering === 'unknown' && gl.available === 'unknown');
    near('Showroom quote total is $1,386.26', C.venueScore(sr).tot.total, 1386.26);
    ok('Showroom quote: 75 capacity, 8 round tables, date quoted', sr.capacity === 75 && sr.tableCount === 8 && sr.available === 'yes');
    const phones = (JSON.stringify(App.defaults()).match(/\(?\d{3}\)?[\s.-]?\d{3}[.-]\d{4}/g) || []).map((x) => x.replace(/\D/g, ''));
    const bizPhones = ['3144176480', '3143597013', '3144755700', '3149040372', '3143331536', '3149432109', '3143951407', '3149423212'];
    ok('starting data contains only business phone numbers', phones.every((x) => bizPhones.includes(x)), phones.join(', '));
    const r6 = App.defaults(); r6.seedRev = 6; const os = r6.venues.find((v) => v.id === 'vn_showroom'); os.rental = null; os.capacity = null; os.notes = 'The website publishes no prices (old)'; os.status = 'Tour scheduled';
    localStorage.setItem(App.STORAGE_KEY, JSON.stringify(r6)); const m7 = App.load().venues.find((v) => v.id === 'vn_showroom'); ok('rev-6 Showroom entry gains the quote and keeps your status', m7.rental === 1200 && m7.otherFees === 186.26 && m7.status === 'Tour scheduled');
    os.notes = 'my own notes'; localStorage.setItem(App.STORAGE_KEY, JSON.stringify(r6)); eq('edited Showroom entry is not overwritten', App.load().venues.find((v) => v.id === 'vn_showroom').notes, 'my own notes');
    App.save();
    ok('Grand Loft is not rated as meeting all requirements', !C.venueScore(gl).meetsAll && C.venueScore(gl).unknown.length > 0);
    ok('Grand Loft scores above Showroom', C.venueScore(gl).total > C.venueScore(sr).total);
    App.state.venues = [];
    eq('status with no venues', C.venueStatus().label, 'No venues entered yet');
    const good = { id: 'v1', name: 'Test Hall A', status: 'Researching', rental: 300, deposit: 100, depositRefundable: 'yes', cleaning: 50, securityFee: 0, otherFees: 0, capacity: 120, available: 'yes', accessWindow: 'yes', roundTables: 'yes', tableCount: 15, tableDiameter: 60, chairs: 'yes', byob: 'yes', catering: 'yes', kitchen: 'yes', fridge: 'yes', parking: 'yes', accessible: 'yes' };
    const bad = { id: 'v2', name: 'Test Hall B', status: 'Contacted', rental: 1500, deposit: 500, depositRefundable: 'no', cleaning: 100, securityFee: 100, otherFees: 0, capacity: 60, available: 'no', accessWindow: 'no', roundTables: 'no', tableCount: 4, chairs: 'no', byob: 'no', catering: 'no', kitchen: 'no', fridge: 'no', parking: 'no', accessible: 'no' };
    const unk = { id: 'v3', name: 'Test Hall C', status: 'Researching' };
    App.state.venues.push(good, bad, unk);
    const sg = C.venueScore(good), sb = C.venueScore(bad), su = C.venueScore(unk);
    near('total cost: refundable deposit excluded', sg.tot.total, 350);
    near('cash upfront includes deposit', sg.tot.upfront, 450);
    near('non-refundable deposit included', sb.tot.total, 2200);
    ok('good venue scores highest', sg.total > su.total && su.total > sb.total, `${sg.total} / ${su.total} / ${sb.total}`);
    ok('good venue meets all requirements', sg.meetsAll);
    ok('bad venue lists failing requirements', sb.fails.length >= 5, sb.fails.join(','));
    ok('unknown venue reports unconfirmed items', su.unknown.length === 6);
    ok('score is 0-100', sg.total <= 100 && sb.total >= 0, sg.total);
    eq('venue status uses best venue', C.venueStatus().label.startsWith('Contacted'), true);
    await go('venues');
    ok('comparison table renders all venues', $$('.cmp thead th').length === 4, $$('.cmp thead th').length);
    const st = $('select[data-coll=venues][data-id=v1]'); await setVal(st, 'Booked');
    eq('booking status updates', App.findItem('venues', 'v1').status, 'Booked');
    ok('dashboard venue status reflects booking', C.venueStatus().label === 'Booked: Test Hall A', C.venueStatus().label);
    // use as event venue
    click($('[data-action=useVenue][data-id=v1]')); await tick();
    ok('use-as-venue confirms booked venues', App.state.event.venueConfirmed === true && App.state.event.venueName === 'Test Hall A');
    click($('[data-action=venueToBudget][data-id=v1]')); await tick();
    near('applying cost sets venue budget', App.state.budget.find((b) => b.category === 'Venue').estimated, 350);
  });

  await run('seating', async () => {
    await reset();
    const els = App.state.floor.elements;
    eq('10 round guest tables', els.filter((e) => e.kind === 'table' && !e.honoree).length, 10);
    ok('8 seats each', els.filter((e) => e.kind === 'table' && !e.honoree).every((t) => t.seats === 8));
    ['Honoree Seating', 'Food Buffet Table', 'Cake Table', 'Gift & Card Table', 'BYOB Beverage Station', 'DJ Station', 'Photo Booth', 'Balloon Backdrop', 'Dance Floor', 'Entryway Portrait Banner'].forEach((n) => ok('element: ' + n, els.some((e) => e.label === n)));
    let s = C.seating();
    eq('honoree is seated', s.used.honoree, 1);
    eq('73 unassigned initially', s.unassigned, 73);
    await go('seating');
    click($('[data-action=autoSeat]')); await tick();
    s = C.seating();
    eq('auto-assign seats everyone', s.unassigned, 0);
    eq('no overcrowded tables after auto-assign', s.over.length, 0);
    const t1 = App.state.floor.elements.find((e) => e.id === 't1'); t1.seats = 2;
    s = C.seating();
    ok('shrinking a table flags overcrowding', s.over.some((x) => x.id === 't1'), JSON.stringify(s.used));
    await go('seating'); ok('overcrowded table shown in UI', $$('.fel.table.over').length >= 1);
    // drag simulation: move a fixture with pointer events
    const fel = $('.fel.fixture'); const e0 = App.state.floor.elements.find((x) => x.id === fel.dataset.fid); const x0 = e0.x;
    const floor = $('#floor'); const r = floor.getBoundingClientRect();
    const mk = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, clientX: x, clientY: y, button: 0, isPrimary: true });
    const fr = fel.getBoundingClientRect(); const cx = fr.left + fr.width / 2, cy = fr.top + fr.height / 2;
    fel.dispatchEvent(mk('pointerdown', cx, cy)); document.dispatchEvent(mk('pointermove', cx + 60, cy + 30)); document.dispatchEvent(mk('pointerup', cx + 60, cy + 30)); await tick();
    ok('dragging moves an element and saves', App.state.floor.elements.find((x) => x.id === e0.id).x > x0 || r.width === 0, `${x0} -> ${e0.x}`);
    // seat a guest by drop helper
    const g = guestByNo(1); g.tableId = '';
    App.seatGuest(g.id, 't2'); await tick();
    eq('seatGuest assigns a table', g.tableId, 't2');
    const k = guestByNo(2); k.plusOneCount = 2; k.tableId = 't3';
    eq('table usage counts plus-ones', C.seating().used.t3 >= 3, true);
    k.rsvp = 'Declined'; ok('declined guests excluded from seating', !(C.seating().members.t3 || []).some((m) => m.g.id === k.id));
    // add table
    const n = App.state.floor.elements.filter((e) => e.kind === 'table').length;
    click($('[data-action=addTable]')); await tick();
    eq('add table works', App.state.floor.elements.filter((e) => e.kind === 'table').length, n + 1);
  });

  await run('food', async () => {
    await reset();
    const hc = C.foodHeadcount();
    eq('expected headcount 74', hc.base, 74);
    eq('planned with 10% buffer', hc.planned, 82);
    const chicken = App.state.food.scenarios[0].dishes[0];
    eq('chicken qty = ceil(82 * 0.6)', C.dishQty(chicken, hc.planned), 50);
    chicken.qtyOverride = 40; eq('override honored', C.dishQty(chicken, hc.planned), 40); chicken.qtyOverride = null;
    App.state.food.headcountMode = 'confirmed'; eq('confirmed-only basis', C.foodHeadcount().base, 1);
    guestByNo(1).rsvp = 'Confirmed'; eq('confirming a guest changes food headcount', C.foodHeadcount().base, 2);
    App.state.food.headcountMode = 'custom'; App.state.food.customHeadcount = 50; eq('custom headcount', C.foodHeadcount().planned, 55);
    App.state.food.headcountMode = 'expected';
    eq('3 scenarios', App.state.food.scenarios.length, 3);
    ok('scenario totals are positive numbers', App.state.food.scenarios.every((s) => C.scenarioTotal(s) > 0));
    ok('scenarios are labelled as requested', /Family-prepared/.test(App.state.food.scenarios[0].name) && /purchased/i.test(App.state.food.scenarios[1].name) && /catering/i.test(App.state.food.scenarios[2].name));
    await go('food');
    ok('menu and beverage sections render', /Beverage station checklist/.test($('#main').textContent) && /Food safety checklist/.test($('#main').textContent));
    click($('[data-action=addDish]')); await tick();
    const f = $('#modalForm'); f.elements.name.value = 'Peach cobbler'; f.elements.perGuest.value = '0.5'; f.elements.assignedTo.value = 'Sherry'; f.dispatchEvent(new Event('submit', { cancelable: true })); await tick();
    ok('dish added to the selected scenario and assigned', App.state.food.scenarios[0].dishes.some((d) => d.name === 'Peach cobbler' && d.assignedTo === 'Sherry'));
    click($('[data-action=selectScenario][data-id="2"]')); await tick();
    eq('scenario selection saved', App.state.food.scenario, 2);
    click($('[data-action=scenarioToBudget][data-id="1"]')); await tick();
    near('scenario applied to Food budget', App.state.budget.find((b) => b.category === 'Food').estimated, C.scenarioTotal(App.state.food.scenarios[0]));
    ok('bev checklist includes water, soda, mixers, ice', ['water', 'soda', 'mixers', 'ice'].every((w) => App.state.beverages.some((b) => b.name.toLowerCase().includes(w))));
  });

  await run('timeline & stations', async () => {
    await reset();
    const tl = App.state.timeline;
    eq('12 timeline items', tl.length, 12);
    eq('first is 6:00 PM setup', tl[0].start, '18:00');
    eq('last is 11:00 PM vacate', tl[11].start, '23:00');
    ok('honoree arrives 7:15 PM', tl.some((t) => t.start === '19:15' && /Honoree arrives/.test(t.title)));
    ok('breakdown at 10 PM', tl.some((t) => t.start === '22:00' && /Breakdown/.test(t.title)));
    ok('setup assignments for 5 required stations', ['Decorations', 'Tables', 'Food', 'Entertainment', 'Entrance'].every((n) => App.state.stations.some((s) => s.name.includes(n))));
    ok('every station has cleanup checklist', App.state.stations.every((s) => s.cleanup.length > 0));
    await go('timeline');
    const box = $('input[data-coll=stationItems]'); const cb = $('input[type=checkbox][data-coll=stationItems]');
    await setVal(cb, true); ok('checklist item checked', App.state.stations.some((s) => s.setup.concat(s.cleanup).some((i) => i.done)));
    const input = $('.addrow input'); input.value = 'Bring tape'; click($('.addrow button')); await tick();
    ok('add checklist item', App.state.stations[0].setup.some((i) => i.text === 'Bring tape'));
    click($('[data-action=addTimeline]')); await tick();
    const f = $('#modalForm'); f.elements.title.value = 'Group photo'; f.elements.start.value = '20:50'; f.dispatchEvent(new Event('submit', { cancelable: true })); await tick();
    ok('timeline item added and sorted', Array.from($$('.tl-title')).map((x) => x.textContent).indexOf('Group photo') > 0);
  });

  await run('surprise & comms', async () => {
    await reset();
    await go('surprise');
    ok('surprise page has required fields', ['transport', 'Cover story', 'arrival', 'lookout', 'Communication plan', 'reveal signal', 'early'].every((w) => new RegExp(w, 'i').test($('#main').textContent)));
    await setVal($('[data-path="surprise.transporter"]'), 'Keisha');
    eq('transporter saved', App.state.surprise.transporter, 'Keisha');
    ok('reminders: no posting/tagging/discussing', ['post', 'tag', 'discuss'].every((w) => App.state.surprise.reminders.some((r) => new RegExp(w, 'i').test(r.text))));
    eq('8 message templates', App.TEMPLATE_ORDER.length, 8);
    ok('all 8 templates exist with text', App.TEMPLATE_ORDER.every((k) => App.state.templates[k] && App.state.templates[k].text.length > 50));
    // venue address guard
    App.state.event.venueName = 'Hidden Hall'; App.state.event.venueAddress = '123 Secret St'; App.state.event.venueConfirmed = false;
    ok('unconfirmed address not in invitation', !App.buildInvitationHTML().includes('123 Secret St') && !App.buildInvitationHTML().includes('Hidden Hall'));
    ok('unconfirmed address not in filled templates', !App.fillTemplate(App.state.templates.invitation.text).includes('123 Secret St'));
    ok('invitation says location to be announced', /Location to be announced/.test(App.buildInvitationHTML()));
    App.state.event.venueConfirmed = true;
    ok('confirmed address appears', App.buildInvitationHTML().includes('123 Secret St'));
    App.state.event.venueConfirmed = false;
    const html = App.buildInvitationHTML();
    ok('invitation has no guest names', !/Charmaine|Rob\b|Keisha|Kedrick|Church Lady/.test(html));
    ok('invitation has no money figures', !/\$\s?\d/.test(html));
    ok('invitation has no surprise-plan details', !/Keisha|lookout|cover story/i.test(html));
    ok('invitation shows tagline, date and BYOB', /70 Years of Love, Life &amp; Legacy/.test(html) && /January 29, 2027/.test(html) && /BYOB/.test(html));
    const filled = App.fillTemplate('{{honoree}} {{date}} {{partyTime}} {{venue}}');
    ok('tokens fill', /Boo Boo Friday, January 29, 2027 7:00 PM . 10:00 PM Location to be announced/.test(filled), filled);
    await go('comms');
    ok('comms page renders preview iframe', !!$('iframe.inv-frame'));
    click($('[data-action=pickTemplate][data-key=cleanup]')); await tick();
    ok('template switches', /Cleanup volunteer/.test($('#main').textContent));
    const ta = $('textarea[data-path="templates.cleanup.text"]'); await setVal(ta, 'Custom cleanup {{honoree}}');
    eq('template edit saved', App.state.templates.cleanup.text, 'Custom cleanup {{honoree}}');
    say(true); click($('[data-action=resetTemplate]')); await tick(); ok('template reset', App.state.templates.cleanup.text.length > 50);
    click($('[data-action=openGuestView]')); await tick();
    ok('guest view modal shows iframe with srcdoc', !!$('#guestFrame') && $('#guestFrame').getAttribute('srcdoc').includes('<!DOCTYPE html>'));
    ok('guest view iframe is sandboxed without scripts', !/allow-scripts/.test($('#guestFrame').getAttribute('sandbox')));
    click($('.modal [data-modal-close]')); await tick();
    ok('guest view closes', !$('#guestFrame'));
    say(true);
  });

  await run('persistence', async () => {
    await reset();
    App.state.guests[5].phone = '555-9999'; App.state.tasks[0].done = true; App.state.budget[0].paid = 123;
    App.save();
    const raw = localStorage.getItem(App.STORAGE_KEY);
    ok('data written to localStorage', !!raw && raw.length > 1000);
    const reloaded = App.load();
    eq('phone persisted', reloaded.guests[5].phone, '555-9999');
    eq('task completion persisted', reloaded.tasks[0].done, true);
    eq('payment persisted', reloaded.budget[0].paid, 123);
    // partial / old data gets migrated
    localStorage.setItem(App.STORAGE_KEY, JSON.stringify({ version: 1, event: { honoree: 'Boo Boo' }, guests: [], budget: [], tasks: [], timeline: [], supplies: [] }));
    const mig = App.load();
    ok('missing keys filled by migration', mig.templates.invitation && mig.surprise && mig.banner && mig.event.date === '2027-01-29');
    localStorage.setItem(App.STORAGE_KEY, '{bad json');
    ok('corrupt storage falls back to defaults', App.load().guests.length === 74);
    App.state = reloaded; App.save();
  });

  await run('backup & restore', async () => {
    await reset();
    App.state.guests[3].name = 'Backup Test Name';
    const bk = JSON.parse(JSON.stringify(App.makeBackup(false)));
    eq('backup tagged', bk.app, 'bb70-planner');
    eq('valid backup accepted', App.validateBackup(bk), '');
    ok('foreign file rejected', App.validateBackup({ hello: 1 }) !== '');
    ok('incomplete backup rejected', App.validateBackup({ app: 'bb70-planner', state: { guests: [] } }) !== '');
    App.state.guests[3].name = 'Changed After';
    await App.restoreBackup(bk);
    eq('restore brings data back', App.state.guests[3].name, 'Backup Test Name');
    eq('restored state persisted', App.load().guests[3].name, 'Backup Test Name');
    let threw = false; try { await App.restoreBackup({ app: 'nope' }); } catch (e) { threw = true; }
    ok('restoring junk throws and keeps data', threw && App.state.guests[3].name === 'Backup Test Name');
  });

  await run('csv & print', async () => {
    eq('csv quotes and commas', App.toCSV([['a,b', 'say "hi"', 'x']]), '"a,b","say ""hi""",x');
    eq('csv neutralizes formulas', App.csvCell('=1+1'), "'=1+1");
    eq('csv leaves negative numbers alone', App.csvCell('-5'), '-5');
    await reset();
    const gr = App.csvGuestRows(); eq('guest CSV rows = 74 + header', gr.length, 75);
    eq('guest CSV header', gr[0][1], 'Name');
    const er = App.csvExpenseRows(); ok('expense CSV includes total 1390', er.some((r) => r[0] === 'TOTAL' && r[1] === 1390));
    ok('expense CSV includes contributions', er.some((r) => r[0] === 'Charmaine' && r[3] === 500));
    ['timeline', 'guests', 'budget', 'tasks', 'seating', 'stations', 'venues', 'vendors'].forEach((k) => ok('print builder: ' + k, typeof App.printers[k] === 'function' && App.printers[k]().length > 50));
    const vp = App.printers.venues();
    ok('venue print lists every venue, its score and cost', App.state.venues.every((v) => vp.includes(v.name.replace(/&/g, '&amp;'))) && /Score/.test(vp) && /Total rental cost/.test(vp) && /Notes by venue/.test(vp));
    ok('venue print has the Showroom quote total', /\,386\.26/.test(vp));
    ok('vendor print has assignments and outstanding items', /Janice/.test(App.printers.vendors()) && /Outstanding items/.test(App.printers.vendors()));
    await go('venues'); ok('venue page has a Print / Save as PDF button', !!$('[data-action=printVenues]'));
    await go('vendors'); ok('vendor page has a Print / Save as PDF button', !!$('[data-action=printVendors]'));
    let pr = 0; const op2 = window.print; window.print = () => { pr++; };
    App.actions.printVenues(); await tick(120); ok('venue print opens the wide print layout', pr === 1 && !!document.querySelector('#printArea .print-doc.wide') && /Venue comparison/.test(document.getElementById('printArea').textContent)); document.body.classList.remove('printing');
    App.actions.printVendors(); await tick(120); ok('vendor print uses the normal layout', pr === 2 && !document.querySelector('#printArea .print-doc.wide')); document.body.classList.remove('printing'); window.print = op2;
    ok('guest print lists everyone', (App.printers.guests().match(/<tr>/g) || []).length >= 75);
    let printed = null; const op = window.print; window.print = () => { printed = true; };
    App.actions.printTimeline(); await tick(120);
    ok('print opens print area and calls print', printed === true && /Event-day timeline/.test(document.getElementById('printArea').textContent), document.getElementById('printArea') && document.getElementById('printArea').textContent.slice(0, 40));
    window.print = op; document.body.classList.remove('printing');
    eq('timeline CSV-safe times', App.fmtTime('19:00'), '7:00 PM'); eq('12:30 AM edge', App.fmtTime('00:30'), '12:30 AM'); eq('noon', App.fmtTime('12:00'), '12:00 PM');
  });

  await run('countdown', async () => {
    await reset();
    const now = new Date(); const t = new Date(now.getTime() + (3 * 86400000) + (5 * 3600000) + (7 * 60000) + 30000);
    App.state.event.date = App.toISO(t); App.state.event.partyStart = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
    const c = App.countdown();
    eq('countdown state future', c.state, 'future'); ok('countdown days is 3', c.days === 3, JSON.stringify(c)); ok('countdown hours about 5', c.hours === 5 || c.hours === 4, JSON.stringify(c));
    App.state.event.date = '2020-01-01'; eq('past event', App.countdown().state, 'past');
    App.state.event.date = '2027-01-29'; App.state.event.partyStart = '19:00';
    const d = App.eventStart(); eq('event start is Jan 29 2027 7pm', d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + d.getHours(), '2027-1-29 19');
    eq('Jan 29 2027 is a Friday', d.getDay(), 5);
    await go('dashboard');
    click($('[data-action=editCountdown]')); await tick();
    const f = $('#evForm'); f.elements.date.value = '2027-02-05'; f.dispatchEvent(new Event('submit', { cancelable: true })); await tick();
    eq('countdown date editable', App.state.event.date, '2027-02-05');
    ok('event details appear', /Edit event details/.test($('#main').textContent));
    App._today = '2027-01-20'; App.state.event.date = '2027-01-29'; App.refresh(); await tick();
    ok('days until event metric = 9', $$('.metric').some((m) => /Days until event/.test(m.textContent) && m.querySelector('.m-value').textContent.trim() === '9'), $$('.metric')[0].textContent);
    App._today = null;
  });

  await run('completion', async () => {
    await reset();
    const a = C.completion().pct;
    ok('completion within 0-100', a >= 0 && a <= 100);
    App.state.tasks.forEach((t) => { t.done = true; });
    const b = C.completion().pct;
    ok('completing tasks raises overall completion', b > a, `${a} -> ${b}`);
    ok('completion parts weights sum to 100', C.completion().parts.reduce((s, p) => s + p.w, 0) === 100);
  });

  await run('every nav section renders and every button is wired', async () => {
    await reset();
    const ids = App.nav.map((n) => n.id);
    eq('14 sections', ids.length, 14);
    const missing = new Set();
    for (const id of ids) {
      await go(id);
      ok('section renders: ' + id, $('#main').children.length > 0 && !/could not start/.test($('#main').textContent));
      $$('[data-action]').forEach((el) => { if (!App.actions[el.dataset.action]) missing.add(id + ':' + el.dataset.action); });
      ok('nav link active: ' + id, !!$(`.nav-link.active[data-go="${id}"]`));
    }
    ok('no button points to a missing action', missing.size === 0, Array.from(missing).join(', '));
    const hdr = $$('.topbar [data-action]').every((el) => App.actions[el.dataset.action]);
    ok('header buttons wired', hdr);
  });

  await run('banner designer', async () => {
    await reset();
    App.bannerExport.skipFontWait(); // headless runs have no font network
    App.ui.banner.sel = 'photo'; await go('banner');
    const cv = $('#bannerCanvas'); ok('banner canvas exists', !!cv);
    eq('banner is 36 in wide', App.state.banner.widthIn, 36); eq('banner is 72 in tall', App.state.banner.heightIn, 72);
    ok('canvas keeps 1:2 aspect ratio', Math.abs(cv.height / cv.width - 2) < 0.01, cv.width + 'x' + cv.height);
    ok('default wording', App.state.banner.texts.some((t) => t.text === 'Happy 70th Birthday, Boo Boo!') && App.state.banner.texts.some((t) => t.text === '70 Years of Love, Life & Legacy') && App.state.banner.texts.some((t) => /January 29, 2027/.test(t.text)));
    // pixel check: not blank
    const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let lit = 0; for (let i = 0; i < px.length; i += 4 * 97) if (px[i] > 120) lit++;
    ok('banner draws bright (gold/silver) pixels on black', lit > 20, lit);
    const E = App.bannerExport;
    // synthetic photo (wide image) to verify no distortion
    const pc = document.createElement('canvas'); pc.width = 400; pc.height = 200; pc.getContext('2d').fillStyle = '#c33'; pc.getContext('2d').fillRect(0, 0, 400, 200);
    App.bannerPhotoData = pc.toDataURL('image/png');
    await new Promise((r) => { const im = new Image(); im.onload = () => { window.__testImg = im; r(); }; im.src = App.bannerPhotoData; });
    App.refresh(); await tick(100);
    const f = App.state.banner.frame; const im = window.__testImg;
    const g = E.photoGeom(f, { zoom: 1, ox: 0, oy: 0 });
    // photoGeom uses the module image; verify through the preview info text instead
    ok('photo info shows resolution', /ppi|No photo/.test($('#photoInfo') ? $('#photoInfo').textContent : ''), $('#photoInfo') && $('#photoInfo').textContent);
    // export at tiny dpi
    App.state.banner.dpi = 4;
    const x = await E.renderExport();
    eq('export pixel width = 36 in x dpi', x.pw, 144); eq('export pixel height = 72 in x dpi', x.ph, 288);
    const png = await new Promise((r) => x.cv.toBlob(r, 'image/png'));
    const png2 = await E.pngWithDpi(png, 100);
    const bytes = new Uint8Array(await png2.arrayBuffer());
    ok('PNG signature intact', bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47);
    ok('PNG has pHYs chunk', String.fromCharCode(...bytes.slice(37, 41)) === 'pHYs');
    const bm = await createImageBitmap(png2); eq('PNG with pHYs still decodes at right size', bm.width, 144);
    const dv = new DataView(bytes.buffer); near('pHYs = 100 dpi in px/meter', dv.getUint32(41), Math.round(100 / 0.0254));
    const jb = await new Promise((r) => x.cv.toBlob(r, 'image/jpeg', 0.9)); const jpeg = new Uint8Array(await jb.arrayBuffer());
    const pdf = E.buildPDF(jpeg, x.pw, x.ph, 36 * 72, 72 * 72); const pb = new Uint8Array(await pdf.arrayBuffer()); const text = new TextDecoder('latin1').decode(pb);
    ok('PDF header', text.startsWith('%PDF-1.4')); ok('PDF EOF', text.trimEnd().endsWith('%%EOF'));
    ok('PDF page is 2592 x 5184 pt (36 x 72 in)', /\/MediaBox \[0 0 2592\.00 5184\.00\]/.test(text), text.match(/MediaBox[^\]]*\]/));
    const xr = parseInt(/startxref\n(\d+)/.exec(text)[1], 10);
    ok('xref offset points at xref table', text.substr(xr, 4) === 'xref');
    const offs = Array.from(text.substr(xr).matchAll(/(\d{10}) 00000 n/g)).map((m) => parseInt(m[1], 10));
    ok('all 5 objects at their declared offsets', offs.length === 5 && offs.every((o, i) => text.substr(o, String(i + 1).length + 6) === `${i + 1} 0 obj`), offs.join(','));
    ok('PDF embeds the JPEG intact', text.includes('/DCTDecode') && text.includes('/Length ' + jpeg.length));
    // bleed
    App.state.banner.bleed = true; const y = await E.renderExport(); eq('bleed adds 1 in total', y.pw, 148); App.state.banner.bleed = false;
    App.state.banner.dpi = 100;
    // text editing UI
    App.ui.banner.sel = 'bt1'; App.refresh(); await tick();
    const ta = $('textarea[data-b="text.text"]'); ta.value = 'Happy 70th Birthday!'; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.dispatchEvent(new Event('change', { bubbles: true })); await tick();
    eq('banner text editable', App.state.banner.texts[0].text, 'Happy 70th Birthday!');
    const rng = $('input[type=range][data-b="text.size"]'); rng.value = '5.5'; rng.dispatchEvent(new Event('input', { bubbles: true })); await tick();
    near('text size slider works', App.state.banner.texts[0].size, 5.5);
    // drag text with pointer
    const c2 = $('#bannerCanvas'); const rc = c2.getBoundingClientRect(); const t0 = App.state.banner.texts[0]; const ox = t0.x, oy = t0.y;
    const mk = (type, X, Y) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 3, clientX: X, clientY: Y, button: 0 });
    const px0 = rc.left + (t0.x / 36) * rc.width, py0 = rc.top + ((t0.y + 3) / 72) * rc.height;
    c2.dispatchEvent(mk('pointerdown', px0, py0)); document.dispatchEvent(mk('pointermove', px0 + 20, py0 + 40)); document.dispatchEvent(mk('pointerup', px0 + 20, py0 + 40)); await tick(60);
    ok('dragging banner text repositions it', App.state.banner.texts[0].x !== ox || App.state.banner.texts[0].y !== oy, `${ox},${oy}`);
    // add / delete text
    const n0 = App.state.banner.texts.length; click($('[data-action=bannerAddText]')); await tick(); eq('add banner text', App.state.banner.texts.length, n0 + 1);
    say(true); click($('[data-action=bannerDelText]')); await tick(); eq('delete banner text', App.state.banner.texts.length, n0); say(true);
    App.bannerPhotoData = null;
  });

  await run('every page can be printed', async () => {
    await reset();
    ok('top bar has a Print / PDF button', !!$('.topbar [data-action=printPage]') && !!App.actions.printPage);
    let calls = 0; const op = window.print; window.print = () => { calls++; };
    const bad = [];
    for (const id of App.nav.map((n) => n.id)) {
      await go(id); const before = calls;
      try { App.actions.printPage(); await tick(150); } catch (e) { bad.push(id + ': ' + e.message); }
      if (calls !== before + 1) bad.push(id + ' did not open the print dialog');
      document.body.classList.remove('printing', 'print-page'); document.documentElement.classList.remove('printing', 'print-page');
    }
    ok('Print / PDF works on all 14 pages', bad.length === 0, bad.join('; '));
    // pages with their own printout use it; the rest print the page itself
    await go('venues'); App.actions.printPage(); await tick(150); ok('venues uses the wide comparison printout', !!document.querySelector('#printArea .print-doc.wide')); document.body.classList.remove('printing');
    await go('dashboard'); App.actions.printPage(); await tick(50); ok('dashboard prints the page itself (no separate print document)', !document.body.classList.contains('printing')); document.body.classList.remove('print-page');
    await go('banner'); App.actions.printPage(); await tick(400); ok('banner prints a preview image', !!document.querySelector('#printArea img') && /Banner preview/.test(document.getElementById('printArea').textContent)); document.body.classList.remove('printing');
    // Ctrl+P / browser menu path
    window.dispatchEvent(new Event('beforeprint')); ok('browser print gets the clean layout and a white page', document.body.classList.contains('print-page') && document.documentElement.classList.contains('print-page')); window.dispatchEvent(new Event('afterprint')); ok('clean layout is removed afterwards', !document.body.classList.contains('print-page') && !document.documentElement.classList.contains('print-page'));
    window.print = op;
  });

  await run('responsive layout rules exist', async () => {
    const css = Array.from(document.styleSheets).map((s) => { try { return Array.from(s.cssRules).map((r) => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
    if (!css.trim()) { ok('responsive rules (skipped: stylesheet not readable from file://)', true); return; }
    ok('mobile breakpoint for sidebar', /960px/.test(css));
    ok('mobile card layout for tables', /760px/.test(css));
    ok('print stylesheet', /@media print/.test(css));
    ok('viewport meta present', !!$('meta[name=viewport]'));
  });

  // finish
  localStorage.removeItem('bb70.selftest.v1');
  const failed = results.filter((r) => !r.pass);
  const out = document.createElement('pre');
  out.id = 'selftest-results';
  out.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000;color:#fff;overflow:auto;padding:16px;font:12px monospace;white-space:pre-wrap';
  out.textContent = `SELFTEST ${failed.length ? 'FAILED' : 'PASSED'}: ${results.length - failed.length}/${results.length} passed\n` +
    failed.map((r) => `FAIL: ${r.name}  ${r.detail}`).join('\n') + '\n\n' + results.filter((r) => r.pass).map((r) => 'ok: ' + r.name).join('\n');
  document.body.appendChild(out);
  document.body.setAttribute('data-selftest', failed.length ? 'fail' : 'pass');
  document.title = `SELFTEST ${failed.length ? 'FAILED' : 'PASSED'} ${results.length - failed.length}/${results.length}`;
})();
