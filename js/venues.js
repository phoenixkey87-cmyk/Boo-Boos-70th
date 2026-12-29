/* Venue comparison */
(function () {
  'use strict';
  const App = window.App, E = App.esc, C = App.Calc, M = App.money;
  const TRI = [['unknown', 'Unknown'], ['yes', 'Yes'], ['no', 'No']];
  const TYPES = ['Community center', 'VFW hall', 'American Legion hall', 'Church fellowship hall', 'Recreation center', 'Library or park pavilion'];

  const fields = () => [
    { type: 'heading', label: 'Basics' },
    { k: 'name', label: 'Venue name', required: true, full: true },
    { k: 'address', label: 'Address', full: true },
    { k: 'website', label: 'Website' },
    { k: 'contact', label: 'Contact (name, phone, email)' },
    { k: 'status', label: 'Booking status', type: 'select', options: C.VENUE_STATUS },
    { type: 'heading', label: 'Costs' },
    { k: 'rental', label: 'Rental price ($)', type: 'number', step: '0.01', min: 0, nullable: true },
    { k: 'deposit', label: 'Security deposit ($)', type: 'number', step: '0.01', min: 0, nullable: true },
    { k: 'depositRefundable', label: 'Deposit refundable?', type: 'select', options: TRI, hint: 'A deposit that is not confirmed refundable is counted in the total.' },
    { k: 'cleaning', label: 'Cleaning fee ($)', type: 'number', step: '0.01', min: 0, nullable: true },
    { k: 'securityFee', label: 'Security fee ($)', type: 'number', step: '0.01', min: 0, nullable: true },
    { k: 'otherFees', label: 'Alcohol permit, insurance or other fees ($)', type: 'number', step: '0.01', min: 0, nullable: true },
    { type: 'heading', label: 'Capacity, tables and availability' },
    { k: 'capacity', label: 'Maximum capacity', type: 'number', step: '1', min: 0, nullable: true },
    { k: 'available', label: 'Available Friday, Jan 29, 2027?', type: 'select', options: TRI },
    { k: 'accessWindow', label: 'Access 6:00 PM to 11:00 PM allowed?', type: 'select', options: TRI },
    { k: 'roundTables', label: 'Round tables included?', type: 'select', options: TRI },
    { k: 'tableCount', label: 'Number of tables', type: 'number', step: '1', min: 0, nullable: true },
    { k: 'tableDiameter', label: 'Table diameter (inches)', type: 'number', step: '1', min: 0, nullable: true, hint: 'Check this against the linen size from Janice.' },
    { k: 'chairs', label: 'Chairs included?', type: 'select', options: TRI },
    { type: 'heading', label: 'Policies and amenities' },
    { k: 'byob', label: 'BYOB permitted?', type: 'select', options: TRI },
    { k: 'catering', label: 'Outside food / catering permitted?', type: 'select', options: TRI },
    { k: 'kitchen', label: 'Kitchen access?', type: 'select', options: TRI },
    { k: 'fridge', label: 'Refrigerator access?', type: 'select', options: TRI },
    { k: 'parking', label: 'Parking?', type: 'select', options: TRI },
    { k: 'accessible', label: 'Wheelchair accessible?', type: 'select', options: TRI },
    { k: 'restrictions', label: 'Setup and breakdown restrictions', type: 'textarea', full: true },
    { k: 'alcoholReq', label: 'Alcohol permit or insurance requirements', type: 'textarea', full: true },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];
  const blank = () => ({ name: '', address: '', website: '', contact: '', status: 'Researching', rental: null, deposit: null, depositRefundable: 'unknown', cleaning: null, securityFee: null, otherFees: null, capacity: null, available: 'unknown', accessWindow: 'unknown', roundTables: 'unknown', tableCount: null, tableDiameter: null, chairs: 'unknown', byob: 'unknown', catering: 'unknown', kitchen: 'unknown', fridge: 'unknown', parking: 'unknown', accessible: 'unknown', restrictions: '', alcoholReq: '', notes: '' });

  const triBadge = (v) => (v === 'yes' ? '<span class="badge good">Yes</span>' : v === 'no' ? '<span class="badge bad">No</span>' : '<span class="badge">Unknown</span>');
  const money = (v) => (App.isBlank(v) ? '<span class="muted">\u2014</span>' : M(v));
  const link = (url) => {
    if (!url) return '<span class="muted">\u2014</span>';
    const safe = /^https?:\/\//i.test(url) ? url : 'https://' + url;
    return /^https?:\/\/[^\s"'<>]+$/i.test(safe) ? `<a href="${E(safe)}" target="_blank" rel="noopener noreferrer">${E(url)}</a>` : E(url);
  };

  function render() {
    const s = App.state, min = s.settings.venueMinCap;
    const scored = s.venues.map((v) => ({ v, sc: C.venueScore(v) })).sort((a, b) => b.sc.total - a.sc.total);
    const best = scored.find((x) => x.v.status !== 'Not available / rejected');
    const city = s.venueSearch.city;
    const searchLinks = TYPES.map((t) => `<a class="btn sm ghost" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t + ' rental ' + city)}">${E(t)}</a>`).join('');
    const rows = [
      ['Score (0\u2013100)', (x) => `<b class="score">${x.sc.total}</b><small class="block muted">Afford ${x.sc.afford}/35 &bull; Fit ${x.sc.compat}/40 &bull; Amenities ${x.sc.amen}/25</small>`],
      ['Requirements', (x) => (x.sc.meetsAll ? '<span class="badge good">Meets all</span>' : (x.sc.fails.length ? `<span class="badge bad">Fails: ${E(x.sc.fails.join(', '))}</span> ` : '') + (x.sc.unknown.length ? `<span class="badge warn">Unconfirmed: ${E(x.sc.unknown.join(', '))}</span>` : ''))],
      ['Total rental cost', (x) => `<b>${M(x.sc.tot.total)}</b><small class="block muted">fees + any non-refundable deposit</small>`],
      ['Cash due upfront', (x) => M(x.sc.tot.upfront)],
      ['Rental price', (x) => money(x.v.rental)], ['Security deposit', (x) => money(x.v.deposit)], ['Deposit refundable', (x) => triBadge(x.v.depositRefundable)],
      ['Cleaning fee', (x) => money(x.v.cleaning)], ['Security fee', (x) => money(x.v.securityFee)], ['Permit / insurance / other', (x) => money(x.v.otherFees)],
      ['Maximum capacity', (x) => (App.isBlank(x.v.capacity) ? '<span class="muted">\u2014</span>' : `<b class="${x.v.capacity >= min ? '' : 'amt-due'}">${x.v.capacity}</b>`)],
      ['Available Jan 29, 2027', (x) => triBadge(x.v.available)], ['Access 6 PM\u201311 PM', (x) => triBadge(x.v.accessWindow)],
      ['Round tables included', (x) => triBadge(x.v.roundTables)],
      ['Tables (number \u00d7 diameter)', (x) => (App.isBlank(x.v.tableCount) && App.isBlank(x.v.tableDiameter) ? '<span class="muted">\u2014</span>' : `${App.isBlank(x.v.tableCount) ? '?' : x.v.tableCount} \u00d7 ${App.isBlank(x.v.tableDiameter) ? '?' : x.v.tableDiameter + '"'}`)],
      ['Chairs included', (x) => triBadge(x.v.chairs)], ['BYOB permitted', (x) => triBadge(x.v.byob)], ['Outside catering', (x) => triBadge(x.v.catering)],
      ['Kitchen access', (x) => triBadge(x.v.kitchen)], ['Refrigerator access', (x) => triBadge(x.v.fridge)], ['Parking', (x) => triBadge(x.v.parking)], ['Accessibility', (x) => triBadge(x.v.accessible)],
      ['Setup / breakdown restrictions', (x) => E(x.v.restrictions) || '\u2014'], ['Alcohol permit / insurance', (x) => E(x.v.alcoholReq) || '\u2014'],
      ['Address', (x) => E(x.v.address) || '\u2014'], ['Website', (x) => link(x.v.website)], ['Contact', (x) => E(x.v.contact) || '\u2014'], ['Notes', (x) => E(x.v.notes) || '\u2014']
    ];
    const compare = scored.length ? `<div class="tscroll"><table class="cmp"><thead><tr><th class="sticky">Compare</th>${scored.map((x) => `<th><div class="v-name">${E(x.v.name)}</div>${App.sel('venues', x.v.id, 'status', x.v.status, C.VENUE_STATUS, { label: 'Booking status of ' + x.v.name })}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr><th class="sticky" scope="row">${r[0]}</th>${scored.map((x) => `<td>${r[1](x)}</td>`).join('')}</tr>`).join('')}
      <tr><th class="sticky" scope="row">Actions</th>${scored.map((x) => `<td class="v-actions"><button class="btn sm ghost" data-action="editVenue" data-id="${x.v.id}">Edit</button> <button class="btn sm ghost" data-action="useVenue" data-id="${x.v.id}">Use as event venue</button> <button class="btn sm ghost" data-action="venueToBudget" data-id="${x.v.id}">Apply cost to budget</button> <button class="btn sm danger-o" data-action="delVenue" data-id="${x.v.id}" aria-label="Delete ${E(x.v.name)}">Delete</button></td>`).join('')}</tr></tbody></table></div>`
      : '<div class="empty">No venues entered yet. Use the search links above to find options, then add only venues you have verified.</div>';
    return `${App.sectionHead('Venue comparison', 'Compare affordable options and score them on cost, fit and amenities. Venue details come from each venue\u2019s own website. Anything not published is left as Unknown or blank.', '<button class="btn gold" data-action="addVenue">+ Add venue</button><button class="btn ghost" data-action="printVenues">Print / Save as PDF</button>')}
    <section class="card"><h3>What the venue must have</h3>
      <ul class="req">
        <li>Capacity of about <b>${App.pinp('settings.venueMinCap', s.settings.venueMinCap, { type: 'number', cls: 'tiny', min: 0, label: 'Minimum capacity' })}</b> to ${App.pinp('settings.venueMaxCap', s.settings.venueMaxCap, { type: 'number', cls: 'tiny', min: 0, label: 'Target maximum capacity' })} people (the guest list is ${C.guests().heads})</li>
        <li>Access from 6:00 PM until 11:00 PM on Friday, January 29, 2027</li>
        <li>Outside food and BYOB permitted</li>
        <li>Round tables that work with the existing linens (ask Janice for the size)</li>
      </ul>
      <p class="muted small">Scoring: affordability 35 points (compared with the ${M((s.budget.find((b) => b.category === 'Venue') || {}).estimated || 500)} venue estimate), fit 40 points (capacity, date, access window, BYOB, outside food, round tables), amenities 25 points. Unknown answers earn partial credit, so confirm them with the venue.</p>
    </section>
    <section class="card"><h3>Find venues in your city</h3>
      <div class="filters"><label class="inline">City or ZIP code ${App.pinp('venueSearch.city', city, { ph: 'Enter your city', label: 'City' })}</label></div>
      <p class="muted small">These links open a map search in a new tab. Call each venue to verify price, availability and policies before adding it here.</p>
      <div class="chips">${city ? searchLinks : '<span class="muted">Enter a city to enable the search links.</span>'}</div>
    </section>
    ${best ? `<section class="card best"><h3>Top scoring option</h3><p><b>${E(best.v.name)}</b> scores <b>${best.sc.total}/100</b>, ${best.sc.meetsAll ? 'and meets every requirement.' : 'but some requirements are not confirmed yet.'} Total rental cost ${M(best.sc.tot.total)}.</p></section>` : ''}
    <section class="card">${compare}</section>`;
  }

  App.actions.addVenue = () => App.openForm({ title: 'Add venue', coll: 'venues', prefix: 'vn', fields: fields(), defaults: blank(), wide: true });
  App.actions.editVenue = (el) => App.openForm({ title: 'Edit venue', coll: 'venues', id: el.dataset.id, fields: fields(), wide: true, deleteMsg: 'Delete this venue?' });
  App.actions.delVenue = (el) => { const v = App.findItem('venues', el.dataset.id); if (v && App.confirm(`Delete ${v.name}?`)) { App.removeItem('venues', v.id); App.commitNow(); } };
  App.actions.useVenue = (el) => {
    const v = App.findItem('venues', el.dataset.id), e = App.state.event;
    if (!v) return;
    const booked = v.status === 'Booked' || v.status === 'Deposit paid';
    e.venueName = v.name; e.venueAddress = v.address || '';
    e.venueConfirmed = booked;
    App.commitNow();
    App.toast(booked ? `${v.name} is now the event venue and will appear in invitations.` : `${v.name} saved as the venue, but marked unconfirmed until it is booked. It will not appear in invitations.`);
  };
  App.actions.venueToBudget = (el) => {
    const v = App.findItem('venues', el.dataset.id);
    if (!v) return;
    const row = App.state.budget.find((b) => b.category === 'Venue');
    if (!row) { App.toast('No "Venue" budget line found. Add one in Budget first.', 'error'); return; }
    row.estimated = C.venueTotal(v).total; row.vendor = v.name;
    App.commitNow(); App.toast(`Venue budget estimate set to ${M(row.estimated)}.`);
  };

  const tri3 = (x) => (x === 'yes' ? 'Yes' : x === 'no' ? 'No' : 'Unknown');
  App.printers.venues = () => {
    const s = App.state, min = s.settings.venueMinCap, max = s.settings.venueMaxCap;
    const scored = s.venues.map((v) => ({ v, sc: C.venueScore(v) })).sort((a, b) => b.sc.total - a.sc.total);
    if (!scored.length) return '<p>No venues have been entered.</p>';
    const m = (n) => (App.isBlank(n) ? '\u2014' : M(n));
    const t = (x) => E(x || '') || '\u2014';
    const rows = [
      ['Score (0\u2013100)', (x) => `<b>${x.sc.total}</b><br><small>Afford ${x.sc.afford}/35 \u2022 Fit ${x.sc.compat}/40 \u2022 Amenities ${x.sc.amen}/25</small>`],
      ['Booking status', (x) => E(x.v.status)],
      ['Requirements', (x) => (x.sc.meetsAll ? 'Meets all' : (x.sc.fails.length ? `<b>Fails:</b> ${E(x.sc.fails.join(', '))}. ` : '') + (x.sc.unknown.length ? `Unconfirmed: ${E(x.sc.unknown.join(', '))}` : ''))],
      ['Total rental cost', (x) => `<b>${M(x.sc.tot.total)}</b>`], ['Cash due upfront', (x) => M(x.sc.tot.upfront)],
      ['Rental price', (x) => m(x.v.rental)], ['Security deposit', (x) => m(x.v.deposit)], ['Deposit refundable', (x) => tri3(x.v.depositRefundable)],
      ['Cleaning fee', (x) => m(x.v.cleaning)], ['Security fee', (x) => m(x.v.securityFee)], ['Permit / insurance / other', (x) => m(x.v.otherFees)],
      ['Maximum capacity', (x) => (App.isBlank(x.v.capacity) ? '\u2014' : String(x.v.capacity))],
      ['Available Jan 29, 2027', (x) => tri3(x.v.available)], ['Access 6 PM\u201311 PM', (x) => tri3(x.v.accessWindow)],
      ['Round tables', (x) => tri3(x.v.roundTables)],
      ['Tables (number \u00d7 diameter)', (x) => (App.isBlank(x.v.tableCount) && App.isBlank(x.v.tableDiameter) ? '\u2014' : `${App.isBlank(x.v.tableCount) ? '?' : x.v.tableCount} \u00d7 ${App.isBlank(x.v.tableDiameter) ? '?' : x.v.tableDiameter + '"'}`)],
      ['Chairs included', (x) => tri3(x.v.chairs)], ['BYOB permitted', (x) => tri3(x.v.byob)], ['Outside food / catering', (x) => tri3(x.v.catering)],
      ['Kitchen', (x) => tri3(x.v.kitchen)], ['Refrigerator', (x) => tri3(x.v.fridge)], ['Parking', (x) => tri3(x.v.parking)], ['Accessible', (x) => tri3(x.v.accessible)],
      ['Address', (x) => t(x.v.address)], ['Contact', (x) => t(x.v.contact)], ['Website', (x) => t(x.v.website)]
    ];
    const head = `<tr><th></th>${scored.map((x) => `<th>${E(x.v.name)}</th>`).join('')}</tr>`;
    const body = rows.map((r) => `<tr><th>${E(r[0])}</th>${scored.map((x) => `<td>${r[1](x)}</td>`).join('')}</tr>`).join('');
    const notes = scored.map((x) => `<h3>${E(x.v.name)}</h3><div class="print-notes">${x.v.restrictions ? `<p><b>Restrictions:</b> ${E(x.v.restrictions)}</p>` : ''}${x.v.alcoholReq ? `<p><b>Alcohol / insurance:</b> ${E(x.v.alcoholReq)}</p>` : ''}${x.v.notes ? `<p><b>Notes:</b> ${E(x.v.notes)}</p>` : ''}</div>`).join('');
    return `<p><b>Must have:</b> capacity ${min}\u2013${max}; access 6:00 PM to 11:00 PM on Friday, January 29, 2027; outside food and BYOB; round tables that fit the linens. The score is a planning aid: affordability 35, fit 40, amenities 25. Unknown answers earn partial credit.</p><table class="print-table"><thead>${head}</thead><tbody>${body}</tbody></table><h2>Notes by venue</h2>${notes}`;
  };
  App.actions.printVenues = () => App.print('Venue comparison', App.printers.venues(), 'wide');

  App.registerSection('venues', 'Venue comparison', 'Planning', { render }, () => {
    const v = C.venueStatus();
    return v.rank < 6 ? { text: v.rank ? 'TBD' : '!', kind: 'warn' } : null;
  });
})();
