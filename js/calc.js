/* Calculations. Every number shown in the app comes from here, so all metrics update together. */
(function () {
  'use strict';
  const App = window.App;
  const Calc = (App.Calc = {});
  const S = () => App.state;

  const norm = (s) => String(s || '').toLowerCase().replace(/[\u2019\u2018']/g, "'").replace(/\s+/g, ' ').trim();
  Calc.norm = norm;
  const PLACEHOLDER_RE = /^(church lady \d+|additional plus-one)$/i;
  Calc.isPlaceholder = (g) => PLACEHOLDER_RE.test(norm(g.name));
  Calc.RSVP = ['Pending', 'Confirmed', 'Declined', 'Maybe'];
  Calc.rsvpGroup = (g) => (g.honoree ? 'confirmed' : g.rsvp === 'Confirmed' ? 'confirmed' : g.rsvp === 'Declined' ? 'declined' : 'pending');

  /* ---------- guests ---------- */
  Calc.guests = () => {
    const gs = S().guests;
    const linked = {};
    gs.forEach((g) => { if (g.plusOneOf) linked[g.plusOneOf] = (linked[g.plusOneOf] || 0) + 1; });
    // A host's plus-one name that matches another row is that row, so it is not counted twice.
    gs.forEach((g) => {
      if (g.plusOneCount > 0 && g.plusOneName && !g.honoree) {
        const n = norm(g.plusOneName);
        const m = gs.find((x) => x.id !== g.id && norm(x.name) === n && x.plusOneOf !== g.id);
        if (m) linked[g.id] = (linked[g.id] || 0) + 1;
      }
    });
    const nameCount = {};
    gs.forEach((g) => { if (!Calc.isPlaceholder(g) && g.name) nameCount[norm(g.name)] = (nameCount[norm(g.name)] || 0) + 1; });
    const rows = gs.map((g) => {
      const linkedN = linked[g.id] || 0;
      const requested = g.honoree ? 0 : Math.max(0, Math.floor(App.num(g.plusOneCount)));
      const extra = Math.max(0, requested - linkedN);
      const isDup = !Calc.isPlaceholder(g) && nameCount[norm(g.name)] > 1;
      return { g, linked: linkedN, extra, heads: 1 + extra, group: Calc.rsvpGroup(g), isDup, dupCount: isDup ? nameCount[norm(g.name)] : 0, placeholder: Calc.isPlaceholder(g), prevented: Math.min(requested, linkedN) };
    });
    const t = { entries: rows.length, heads: 0, confirmed: 0, pending: 0, declined: 0, invitedSent: 0, placeholders: 0, review: 0, dupRows: 0, preventedDouble: 0, byId: {} };
    rows.forEach((r) => {
      t.heads += r.heads; t[r.group] += r.heads;
      if (r.g.invited && !r.g.honoree) t.invitedSent++;
      if (r.placeholder) t.placeholders++;
      if (r.isDup) { t.dupRows++; if (!r.g.reviewed) t.review++; }
      t.preventedDouble += r.prevented;
      t.byId[r.g.id] = r;
    });
    t.expected = t.confirmed + t.pending;
    t.nonHonoree = rows.filter((r) => !r.g.honoree).length;
    t.responded = rows.filter((r) => !r.g.honoree && r.g.rsvp !== 'Pending').length;
    t.rows = rows;
    return t;
  };

  Calc.dietary = () => {
    const map = {};
    S().guests.forEach((g) => {
      if (!g.dietary || Calc.rsvpGroup(g) === 'declined') return;
      g.dietary.split(/[,;]+/).map((x) => x.trim()).filter(Boolean).forEach((d) => { map[d.toLowerCase()] = map[d.toLowerCase()] || { label: d, names: [] }; map[d.toLowerCase()].names.push(g.name); });
    });
    return Object.values(map);
  };

  /* ---------- budget & contributions ---------- */
  Calc.rowCost = (b) => (b.donation === 'confirmed' ? 0 : App.isBlank(b.actual) ? App.num(b.estimated) : App.num(b.actual));
  Calc.rowOutstanding = (b) => Math.max(0, App.round2(Calc.rowCost(b) - App.num(b.paid)));
  Calc.budget = () => {
    const rows = S().budget, max = App.num(S().settings.budgetMax);
    const b = { max, estimated: 0, actual: 0, actualRows: 0, paid: 0, projected: 0, outstanding: 0, donatedConfirmedValue: 0, donatedOffered: 0, overRows: [], warnings: [] };
    rows.forEach((r) => {
      b.estimated += App.num(r.estimated);
      if (!App.isBlank(r.actual)) { b.actual += App.num(r.actual); b.actualRows++; }
      b.paid += App.num(r.paid);
      b.projected += Calc.rowCost(r);
      b.outstanding += Calc.rowOutstanding(r);
      if (r.donation === 'confirmed') b.donatedConfirmedValue += App.num(r.estimated);
      if (r.donation === 'offered') b.donatedOffered += App.num(r.estimated);
      if (!App.isBlank(r.actual) && App.num(r.actual) > App.num(r.estimated) && r.donation !== 'confirmed') b.overRows.push(r);
    });
    ['estimated', 'actual', 'paid', 'projected', 'outstanding'].forEach((k) => { b[k] = App.round2(b[k]); });
    b.remaining = App.round2(max - b.projected);
    b.remainingAfterPaid = App.round2(max - b.paid);
    b.usedPct = max > 0 ? Math.round((b.projected / max) * 100) : 0;
    b.estimatedOverMax = b.estimated > max;
    const c = Calc.contributions();
    b.contrib = c;
    b.fundingGap = App.round2(b.projected - c.moneyReceived - c.moneyPledged);
    // warnings
    if (b.projected > max) b.warnings.push({ kind: 'bad', text: `Projected cost ${App.money(b.projected)} is ${App.money(b.projected - max)} over the approved maximum of ${App.money(max)}.` });
    if (b.actual > max) b.warnings.push({ kind: 'bad', text: `Actual costs entered (${App.money(b.actual)}) exceed the approved maximum.` });
    if (b.paid > max) b.warnings.push({ kind: 'bad', text: `Amount paid (${App.money(b.paid)}) exceeds the approved maximum.` });
    b.overRows.forEach((r) => b.warnings.push({ kind: 'warn', text: `${r.category}: actual ${App.money(r.actual)} is over its estimate of ${App.money(r.estimated)}.` }));
    rows.forEach((r) => { if (App.num(r.paid) > Calc.rowCost(r) && r.donation !== 'confirmed' && App.num(r.paid) > 0) b.warnings.push({ kind: 'warn', text: `${r.category}: paid ${App.money(r.paid)} is more than the cost ${App.money(Calc.rowCost(r))}. Check for an overpayment.` }); });
    if (b.estimatedOverMax) b.warnings.push({ kind: 'warn', text: `Estimates add up to ${App.money(b.estimated)}, above the maximum of ${App.money(max)}.` });
    if (b.donatedOffered > 0) b.warnings.push({ kind: 'info', text: `${App.money(b.donatedOffered)} of items are marked "Offered" but not confirmed. They are still counted as costs until confirmed.` });
    return b;
  };
  Calc.contributions = () => {
    const c = { moneyPledged: 0, moneyReceived: 0, kindPledged: 0, kindReceived: 0, countKind: 0 };
    S().contributions.forEach((x) => {
      if (x.status === 'Cancelled') return;
      const amt = App.num(x.amount);
      if (x.type === 'Money') { if (x.status === 'Received') c.moneyReceived += amt; else c.moneyPledged += amt; }
      else { c.countKind++; if (x.status === 'Received') c.kindReceived += amt; else c.kindPledged += amt; }
    });
    Object.keys(c).forEach((k) => { c[k] = App.round2(c[k]); });
    return c;
  };
  Calc.unconfirmedServices = () => S().vendors.filter((v) => v.costStatus === 'Unconfirmed');

  /* ---------- tasks ---------- */
  Calc.tasks = () => {
    const today = App.today(), ts = S().tasks;
    const done = ts.filter((t) => t.done).length;
    const isOver = (t) => !t.done && t.due && t.due < today;
    const overdue = ts.filter(isOver);
    return { total: ts.length, done, open: ts.length - done, overdue, overdueCount: overdue.length, highOpen: ts.filter((t) => !t.done && t.priority === 'High').length, isOver, pct: App.pct(done, ts.length) };
  };
  Calc.deadlines = (days) => {
    const today = App.today(), out = [];
    S().tasks.forEach((t) => { if (!t.done && t.due) out.push({ date: t.due, text: t.title, kind: 'Task', owner: t.owner, go: 'tasks', priority: t.priority }); });
    S().budget.forEach((b) => { if (b.deadline && Calc.rowOutstanding(b) > 0) out.push({ date: b.deadline, text: `Pay ${b.category}: ${App.money(Calc.rowOutstanding(b))} due`, kind: 'Payment', owner: b.responsible, go: 'budget' }); });
    S().readiness.forEach((r) => { if (r.deadline && r.status !== 'Done' && r.status !== 'Available') out.push({ date: r.deadline, text: r.item, kind: 'Item', owner: r.owner, go: 'vendors' }); });
    S().vendors.forEach((v) => { if (v.deadline && v.confirmation !== 'Confirmed') out.push({ date: v.deadline, text: `${v.person}: ${v.role}`, kind: 'Vendor', owner: v.person, go: 'vendors' }); });
    out.sort((a, b) => a.date.localeCompare(b.date));
    const upcoming = out.filter((d) => d.date >= today && (days == null || App.daysBetween(today, d.date) <= days));
    const overdue = out.filter((d) => d.date < today);
    return { upcoming, overdue, all: out };
  };

  /* ---------- venues ---------- */
  const TRI = { yes: 1, no: 0, unknown: 0.25, '': 0.25 };
  const tri = (v) => (TRI[v] != null ? TRI[v] : 0.25);
  Calc.VENUE_STATUS = ['Researching', 'Contacted', 'Tour scheduled', 'Hold / tentative', 'Deposit paid', 'Booked', 'Not available / rejected'];
  Calc.venueTotal = (v) => {
    const fees = App.num(v.rental) + App.num(v.cleaning) + App.num(v.securityFee) + App.num(v.otherFees);
    const dep = App.num(v.deposit);
    return { fees: App.round2(fees), total: App.round2(fees + (v.depositRefundable === 'yes' ? 0 : dep)), upfront: App.round2(fees + dep) };
  };
  Calc.venueScore = (v) => {
    const s = S(), min = App.num(s.settings.venueMinCap) || 90;
    const heads = Math.max(Calc.guests().expected, App.num(s.event.estimatedAttendance));
    const tot = Calc.venueTotal(v);
    const budget = App.num((s.budget.find((b) => b.category === 'Venue') || {}).estimated) || 500;
    const priced = !App.isBlank(v.rental);
    let afford = 0.25;
    if (priced) afford = tot.total <= budget ? 1 - 0.3 * (tot.total / budget) : Math.max(0, 0.7 - 0.7 * ((tot.total - budget) / budget));
    const cap = App.isBlank(v.capacity) ? 0.25 : v.capacity >= min ? 1 : v.capacity >= heads ? 0.5 : 0;
    const tableNeed = Math.ceil(heads / 8);
    const tq = v.roundTables === 'no' ? 0 : App.isBlank(v.tableCount) ? 0.25 : v.tableCount >= tableNeed ? 1 : v.tableCount >= tableNeed / 2 ? 0.5 : 0.25;
    const compat = 8 * cap + 8 * tri(v.available) + 6 * tri(v.accessWindow) + 6 * tri(v.byob) + 6 * tri(v.catering) + 6 * tri(v.roundTables);
    const amen = 5 * tri(v.chairs) + 4 * tq + 4 * tri(v.kitchen) + 3 * tri(v.fridge) + 4 * tri(v.parking) + 5 * tri(v.accessible);
    const reqs = [
      ['Capacity of ' + min + '+', App.isBlank(v.capacity) ? 'unknown' : v.capacity >= min ? 'yes' : 'no'],
      ['Available Jan 29, 2027', v.available || 'unknown'], ['Access 6:00\u201311:00 PM', v.accessWindow || 'unknown'],
      ['BYOB permitted', v.byob || 'unknown'], ['Outside food/catering', v.catering || 'unknown'], ['Round tables', v.roundTables || 'unknown']
    ];
    return {
      afford: Math.round(afford * 35), compat: Math.round(compat), amen: Math.round(amen), total: Math.round(afford * 35 + compat + amen),
      fails: reqs.filter((r) => r[1] === 'no').map((r) => r[0]), unknown: reqs.filter((r) => r[1] !== 'yes' && r[1] !== 'no').map((r) => r[0]),
      meetsAll: reqs.every((r) => r[1] === 'yes'), tot
    };
  };
  Calc.venueStatusRank = { 'Booked': 6, 'Deposit paid': 5, 'Hold / tentative': 4, 'Tour scheduled': 3, 'Contacted': 2, 'Researching': 1, 'Not available / rejected': 0 };
  Calc.venueStatus = () => {
    const vs = S().venues.filter((v) => v.status !== 'Not available / rejected');
    if (!S().venues.length) return { label: 'No venues entered yet', kind: 'bad', rank: 0 };
    if (!vs.length) return { label: 'All venues unavailable', kind: 'bad', rank: 0 };
    const best = vs.slice().sort((a, b) => (Calc.venueStatusRank[b.status] || 0) - (Calc.venueStatusRank[a.status] || 0))[0];
    const r = Calc.venueStatusRank[best.status] || 0;
    return { label: `${best.status}: ${best.name}`, kind: r >= 6 ? 'good' : r >= 4 ? 'warn' : 'bad', rank: r, venue: best };
  };

  /* ---------- supplies ---------- */
  Calc.SUPPLY_STATUS = ['Needed', 'Ordered', 'Purchased', 'Owned', 'Donated'];
  Calc.supplyQty = (it, heads) => (it.perGuest > 0 ? Math.ceil(heads * it.perGuest - 1e-9) : App.num(it.qty));
  Calc.supplies = () => {
    const items = S().supplies, heads = Calc.foodHeadcount().planned;
    const by = { Needed: 0, Ordered: 0, Purchased: 0, Owned: 0, Donated: 0 };
    let cost = 0, remaining = 0;
    items.forEach((i) => {
      by[i.status] = (by[i.status] || 0) + 1;
      const c = Calc.supplyQty(i, heads) * App.num(i.unitCost);
      if (i.status === 'Needed' || i.status === 'Ordered' || i.status === 'Purchased') cost += c;
      if (i.status === 'Needed' || i.status === 'Ordered') remaining += c;
    });
    const ready = by.Purchased + by.Owned + by.Donated;
    return { total: items.length, by, cost: App.round2(cost), remainingCost: App.round2(remaining), ready, pct: App.pct(ready + by.Ordered * 0.5, items.length) };
  };

  /* ---------- food ---------- */
  Calc.foodHeadcount = () => {
    const f = S().food, g = Calc.guests();
    const base = f.headcountMode === 'confirmed' ? g.confirmed : f.headcountMode === 'custom' ? Math.max(0, Math.round(App.num(f.customHeadcount))) : g.expected;
    const buffer = Math.max(0, App.num(f.buffer));
    return { base, buffer, planned: Math.ceil(base * (1 + buffer / 100) - 1e-9), confirmed: g.confirmed, expected: g.expected };
  };
  Calc.dishQty = (d, planned) => (App.isBlank(d.qtyOverride) ? Math.ceil(planned * App.num(d.perGuest) - 1e-9) : App.num(d.qtyOverride));
  Calc.scenarioTotal = (sc) => {
    const hc = Calc.foodHeadcount();
    let total = 0;
    sc.dishes.forEach((d) => { if (d.include) total += Calc.dishQty(d, hc.planned) * App.num(d.cost); });
    return App.round2(total);
  };
  Calc.beverageQty = (b, planned) => (b.perGuest > 0 ? Math.ceil(planned * b.perGuest - 1e-9) : App.num(b.qty));
  Calc.beverageTotal = () => {
    const hc = Calc.foodHeadcount();
    return App.round2(S().beverages.reduce((a, b) => a + Calc.beverageQty(b, hc.planned) * App.num(b.unitCost), 0));
  };

  /* ---------- seating ---------- */
  Calc.seating = () => {
    const els = S().floor.elements.filter((e) => e.kind === 'table');
    const gt = Calc.guests();
    const used = {}, members = {};
    let unassigned = 0; const unassignedList = [];
    gt.rows.forEach((r) => {
      if (r.group === 'declined') return;
      const t = els.find((e) => e.id === r.g.tableId);
      if (t) { used[t.id] = (used[t.id] || 0) + r.heads; (members[t.id] = members[t.id] || []).push(r); }
      else { unassigned += r.heads; unassignedList.push(r); }
    });
    const seats = els.reduce((a, e) => a + App.num(e.seats), 0);
    const over = els.filter((e) => (used[e.id] || 0) > App.num(e.seats));
    return { tables: els, used, members, seats, over, unassigned, unassignedList, expected: gt.expected, short: Math.max(0, gt.expected - seats) };
  };

  /* ---------- completion & alerts ---------- */
  Calc.completion = () => {
    const g = Calc.guests(), t = Calc.tasks(), v = Calc.venueStatus(), sp = Calc.supplies();
    const rd = S().readiness, rdDone = rd.filter((r) => r.status === 'Done' || r.status === 'Available').length;
    const venueScore = v.rank >= 6 ? 1 : v.rank >= 4 ? 0.6 : v.rank >= 2 ? 0.25 : 0;
    const parts = [
      { k: 'Tasks', w: 40, f: t.total ? t.done / t.total : 0 },
      { k: 'Venue booked', w: 15, f: venueScore },
      { k: 'Invitations sent', w: 10, f: g.nonHonoree ? g.invitedSent / g.nonHonoree : 0 },
      { k: 'RSVPs received', w: 10, f: g.nonHonoree ? g.responded / g.nonHonoree : 0 },
      { k: 'Supplies ready', w: 15, f: sp.total ? sp.pct / 100 : 0 },
      { k: 'Key items resolved', w: 10, f: rd.length ? rdDone / rd.length : 0 }
    ];
    const pct = Math.round(parts.reduce((a, p) => a + p.w * p.f, 0));
    return { pct, parts: parts.map((p) => Object.assign(p, { pct: Math.round(p.f * 100) })) };
  };

  Calc.alerts = () => {
    const out = [], s = S(), g = Calc.guests(), b = Calc.budget(), t = Calc.tasks(), seat = Calc.seating(), v = Calc.venueStatus();
    b.warnings.filter((w) => w.kind !== 'info').forEach((w) => out.push({ kind: w.kind, text: w.text, go: 'budget' }));
    if (t.overdueCount) out.push({ kind: 'bad', text: `${t.overdueCount} overdue task${t.overdueCount === 1 ? '' : 's'}.`, go: 'tasks' });
    if (v.rank < 6) out.push({ kind: v.rank >= 4 ? 'warn' : 'bad', text: `Venue is not booked yet (${v.label}).`, go: 'venues' });
    if (g.review) out.push({ kind: 'warn', text: `${g.review} guest row${g.review === 1 ? '' : 's'} with repeated names need manual review.`, go: 'guests' });
    if (g.placeholders) out.push({ kind: 'info', text: `${g.placeholders} placeholder guest${g.placeholders === 1 ? '' : 's'} still need names.`, go: 'guests' });
    const un = Calc.unconfirmedServices();
    if (un.length) out.push({ kind: 'warn', text: `Cost not confirmed for ${un.length} arranged service${un.length === 1 ? '' : 's'}: ${un.map((x) => x.person).join(', ')}.`, go: 'vendors' });
    if (b.contrib.moneyPledged > 0) out.push({ kind: 'info', text: `${App.money(b.contrib.moneyPledged)} pledged but not yet received.`, go: 'budget' });
    if (seat.over.length) out.push({ kind: 'warn', text: `${seat.over.length} overcrowded table${seat.over.length === 1 ? '' : 's'} on the seating chart.`, go: 'seating' });
    if (seat.unassigned > 0 && g.expected > 0) out.push({ kind: 'info', text: `${seat.unassigned} expected guest${seat.unassigned === 1 ? ' is' : 's are'} not assigned to a table.`, go: 'seating' });
    if (seat.short > 0) out.push({ kind: 'warn', text: `Expected ${seat.expected} guests but tables seat only ${seat.seats}.`, go: 'seating' });
    if (!s.surprise.transporter) out.push({ kind: 'warn', text: 'No one is assigned to transport Boo Boo yet.', go: 'surprise' });
    const lb = s.settings.lastBackup;
    if (!lb) out.push({ kind: 'info', text: 'No JSON backup has been downloaded yet.', go: 'data' });
    else if ((Date.now() - new Date(lb).getTime()) > 7 * 86400000) out.push({ kind: 'info', text: 'Your last backup is more than 7 days old.', go: 'data' });
    return out;
  };

  /* ---------- everything the dashboard needs ---------- */
  Calc.dashboard = () => {
    const g = Calc.guests(), b = Calc.budget(), t = Calc.tasks(), d = Calc.deadlines(14), c = Calc.completion();
    const days = App.daysBetween(App.today(), S().event.date);
    return { days, guests: g, budget: b, tasks: t, deadlines: d, completion: c, venue: Calc.venueStatus(), alerts: Calc.alerts() };
  };
})();
