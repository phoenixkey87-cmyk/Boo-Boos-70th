/* Guest list & RSVP management */
(function () {
  'use strict';
  const App = window.App, E = App.esc, C = App.Calc;
  const CATS = ['Family', 'Family & Friends', 'Friend', 'Church', 'Plus-One', 'Other'];
  const catsFor = (g) => (g && g.honoree ? ['Honoree'] : CATS.concat(g && g.category && !CATS.includes(g.category) ? [g.category] : []));
  App.ui.guests = { q: '', cat: '', rsvp: '', inv: '', table: '', flag: '', sort: { key: 'no', dir: 'asc' } };

  const tableOptions = () => [['', '\u2014 Unassigned \u2014']].concat(App.state.floor.elements.filter((x) => x.kind === 'table').map((t) => [t.id, t.label]));
  const tableLabel = (id) => { const t = App.state.floor.elements.find((x) => x.id === id); return t ? t.label : ''; };

  function filtered() {
    const u = App.ui.guests, tot = C.guests();
    const q = (u.q || '').toLowerCase().trim();
    let rows = tot.rows.filter((r) => {
      const g = r.g;
      if (q && !(`${g.name} ${g.phone} ${g.notes} ${g.dietary} ${g.plusOneName} ${g.category} ${tableLabel(g.tableId)} ${g.listNo}`.toLowerCase().includes(q))) return false;
      if (u.cat && g.category !== u.cat) return false;
      if (u.rsvp && g.rsvp !== u.rsvp) return false;
      if (u.inv === 'sent' && !g.invited) return false;
      if (u.inv === 'unsent' && g.invited) return false;
      if (u.table === 'assigned' && !tableLabel(g.tableId)) return false;
      if (u.table === 'unassigned' && tableLabel(g.tableId)) return false;
      if (u.flag === 'review' && !(r.isDup && !g.reviewed)) return false;
      if (u.flag === 'dups' && !r.isDup) return false;
      if (u.flag === 'tbd' && !r.placeholder) return false;
      if (u.flag === 'plus' && !(r.extra > 0 || r.linked > 0 || g.plusOneOf)) return false;
      return true;
    });
    rows = App.sortRows(rows, 'guests.sort', {
      no: (r) => r.g.listNo, name: (r) => r.g.name, cat: (r) => r.g.category, rsvp: (r) => r.g.rsvp,
      table: (r) => tableLabel(r.g.tableId) || '~', inv: (r) => (r.g.invited ? 0 : 1), heads: (r) => r.heads
    }, 'no');
    return { rows, tot };
  }

  function flagsCell(r) {
    const g = r.g, out = [];
    if (g.honoree) out.push(App.badge('Honoree', 'gold'));
    if (r.isDup) out.push(g.reviewed ? App.badge('Repeated name: reviewed', 'good') : App.badge(`Review: name appears ${r.dupCount}\u00d7`, 'warn'));
    if (r.placeholder) out.push(App.badge('Name TBD', 'silver'));
    if (g.plusOneOf) { const h = App.state.guests.find((x) => x.id === g.plusOneOf); if (h) out.push(App.badge('Plus-one of ' + h.name, 'silver')); }
    if (r.prevented) out.push(App.badge('Plus-one already listed (not double counted)', 'good'));
    if (r.extra) out.push(App.badge(`+${r.extra} counted`, ''));
    return out.join(' ');
  }

  function render() {
    const { rows, tot } = filtered();
    const u = App.ui.guests;
    const dietary = C.dietary();
    const cols = [
      { h: '#', sort: 'no', cls: 'num', cell: (r) => (r.g.honoree ? '\u2605' : r.g.listNo || '') },
      { h: 'Name', sort: 'name', cell: (r) => App.inp('guests', r.g.id, 'name', r.g.name, { label: 'Guest name' }) },
      { h: 'Phone', cell: (r) => App.inp('guests', r.g.id, 'phone', r.g.phone, { type: 'tel', ph: 'Phone', label: 'Phone' }) },
      { h: 'Category', sort: 'cat', cell: (r) => App.sel('guests', r.g.id, 'category', r.g.category, catsFor(r.g), { label: 'Category' }) },
      { h: 'Invited', sort: 'inv', cls: 'c', cell: (r) => App.chk('guests', r.g.id, 'invited', r.g.invited, '') + (r.g.invitedDate ? `<small class="muted block">${E(App.fmtDate(r.g.invitedDate, 'short'))}</small>` : '') },
      { h: 'RSVP', sort: 'rsvp', cell: (r) => (r.g.honoree ? App.badge('Confirmed', 'good') : App.sel('guests', r.g.id, 'rsvp', r.g.rsvp, C.RSVP, { cls: 'rsvp-' + r.g.rsvp.toLowerCase(), label: 'RSVP status' })) },
      { h: 'Plus-ones', sort: 'heads', cls: 'c', cell: (r) => r.g.honoree ? '\u2014' : App.inp('guests', r.g.id, 'plusOneCount', r.g.plusOneCount, { type: 'number', min: 0, step: 1, cls: 'tiny', label: 'Plus-one count' }) + `<small class="muted block">${r.heads} seat${r.heads === 1 ? '' : 's'}</small>` },
      { h: 'Table', sort: 'table', cell: (r) => App.sel('guests', r.g.id, 'tableId', r.g.tableId, tableOptions(), { label: 'Assigned table' }) },
      { h: 'Flags & notes', cell: (r) => `<div class="flags">${flagsCell(r)}</div>${r.g.dietary ? `<small class="block">Diet: ${E(r.g.dietary)}</small>` : ''}${r.g.notes ? `<small class="muted block">${E(r.g.notes.length > 70 ? r.g.notes.slice(0, 70) + '\u2026' : r.g.notes)}</small>` : ''}` },
      {
        h: 'Actions', cls: 'act', cell: (r) => `<button class="btn sm ghost" data-action="editGuest" data-id="${r.g.id}">Edit</button>` +
          (r.isDup && !r.g.reviewed ? ` <button class="btn sm ghost" data-action="reviewGuest" data-id="${r.g.id}" title="Keep this entry and clear the flag">Reviewed</button>` : '') +
          (r.g.honoree ? '' : ` <button class="btn sm danger-o" data-action="delGuest" data-id="${r.g.id}" aria-label="Delete ${E(r.g.name)}">Delete</button>`)
      }
    ];
    const strip = [
      ['List entries', tot.entries, `${tot.nonHonoree} numbered + honoree`],
      ['Total headcount', tot.heads, 'Plus-ones not double counted'],
      ['Confirmed', tot.confirmed, 'incl. honoree'], ['Pending', tot.pending, 'Pending + Maybe'], ['Declined', tot.declined, ''],
      ['Invitations sent', `${tot.invitedSent}/${tot.nonHonoree}`, ''], ['Names TBD', tot.placeholders, 'church ladies & plus-ones'], ['Need review', tot.review, 'repeated names']
    ];
    return `${App.sectionHead('Guest list &amp; RSVPs', `Imported from \u201cBoo Boo\u2019s 70th Birthday Guest List\u201d: 73 numbered entries plus the honoree = ${tot.entries}. Repeated names are flagged, never removed automatically.`,
      `<button class="btn gold" data-action="addGuest">+ Add guest</button><button class="btn ghost" data-action="bulkGuests">Bulk add</button><button class="btn ghost" data-action="csvGuests">Export CSV</button><button class="btn ghost" data-action="printGuests">Print</button>`)}
    <div class="strip">${strip.map((s) => `<div class="strip-item"><b>${s[1]}</b><span>${s[0]}</span><small>${s[2]}</small></div>`).join('')}</div>
    <section class="card">
      <div class="filters">
        ${App.uinp('guests.q', 'Search name, phone, notes, table\u2026', { label: 'Search guests' })}
        ${App.usel('guests.cat', [['', 'All categories']].concat(CATS.concat(['Honoree']).map((c) => [c, c])), 'Filter by category')}
        ${App.usel('guests.rsvp', [['', 'All RSVP statuses']].concat(C.RSVP.map((c) => [c, c])), 'Filter by RSVP')}
        ${App.usel('guests.inv', [['', 'Invitations: all'], ['sent', 'Sent'], ['unsent', 'Not sent']], 'Filter by invitation')}
        ${App.usel('guests.table', [['', 'Tables: all'], ['assigned', 'Assigned'], ['unassigned', 'Unassigned']], 'Filter by table')}
        ${App.usel('guests.flag', [['', 'Flags: all'], ['review', 'Needs review'], ['dups', 'All repeated names'], ['tbd', 'Name TBD'], ['plus', 'Plus-one related']], 'Filter by flag')}
        <button class="btn sm ghost" data-action="clearGuestFilters">Clear filters</button>
      </div>
      <p class="muted small">Showing ${rows.length} of ${tot.entries} entries. Click a column heading to sort.</p>
      ${App.table(cols, rows, { sortUi: 'guests.sort', empty: 'No guests match these filters.', rowClass: (r) => (r.isDup && !r.g.reviewed ? 'flag-row' : '') + (r.group === 'declined' ? ' dim' : '') + (r.placeholder ? ' ph-row' : '') })}
    </section>
    <section class="card">
      <h3>How attendance is counted</h3>
      <ul class="plain">
        <li>Each row is one person. A host\u2019s <b>Plus-ones</b> number adds extra seats only for people who are <u>not</u> already listed as their own row.</li>
        <li>If a plus-one is already listed (for example \u201cCarla\u2019s husband\u201d), the host\u2019s count is reduced by that row, so nobody is counted twice. ${tot.preventedDouble ? `Right now ${tot.preventedDouble} plus-one${tot.preventedDouble === 1 ? '' : 's'} would have been double counted.` : ''}</li>
        <li>Pending and Maybe count as \u201cexpected\u201d until they answer. Declined guests are removed from seating and food counts.</li>
      </ul>
      ${dietary.length ? `<h4>Dietary restrictions</h4><ul class="plain">${dietary.map((d) => `<li><b>${E(d.label)}</b>: ${E(d.names.join(', '))}</li>`).join('')}</ul>` : ''}
    </section>`;
  }

  const guestFields = () => [
    { k: 'name', label: 'Guest name', required: true },
    { k: 'phone', label: 'Phone number', type: 'tel' },
    { k: 'category', label: 'Guest category', type: 'select', options: CATS },
    { k: 'rsvp', label: 'RSVP status', type: 'select', options: C.RSVP },
    { k: 'invited', label: 'Invitation sent', type: 'checkbox' },
    { k: 'invitedDate', label: 'Date invitation was sent', type: 'date' },
    { k: 'plusOneCount', label: 'Additional plus-ones (not already on the list)', type: 'number', min: 0, step: 1 },
    { k: 'plusOneName', label: 'Plus-one name(s)' },
    { k: 'plusOneOf', label: 'This guest is the plus-one of', type: 'select', options: [['', '\u2014 Nobody \u2014']].concat(App.state.guests.filter((x) => !x.honoree).map((x) => [x.id, `${x.listNo}. ${x.name}`])), hint: 'Use this when the plus-one has their own row, so they are counted once.' },
    { k: 'dietary', label: 'Dietary restrictions', hint: 'Separate several with commas.' },
    { k: 'tableId', label: 'Assigned table', type: 'select', options: tableOptions() },
    { k: 'notes', label: 'Notes', type: 'textarea', full: true },
    { k: 'reviewed', label: 'I reviewed this repeated name and the entry is correct', type: 'checkbox', full: true }
  ];

  App.hooks.guests = (g, f) => {
    if (f === 'invited' && g.invited && !g.invitedDate) g.invitedDate = App.today();
    if (f === 'name') g.reviewed = false;
    if (f === 'plusOneCount') g.plusOneCount = Math.max(0, Math.floor(App.num(g.plusOneCount)));
    if (g.honoree) { g.rsvp = 'Confirmed'; g.invited = true; }
  };
  App.hooks['guests:form'] = (g) => App.hooks.guests(g, 'invited');

  const nextNo = () => App.state.guests.reduce((m, g) => Math.max(m, g.listNo || 0), 0) + 1;
  App.actions.addGuest = () => App.openForm({
    title: 'Add guest', coll: 'guests', prefix: 'g', fields: guestFields(), wide: true,
    defaults: { listNo: nextNo(), category: 'Family & Friends', rsvp: 'Pending', invited: false, invitedDate: '', plusOneCount: 0, plusOneName: '', plusOneOf: '', dietary: '', tableId: '', notes: '', reviewed: false, honoree: false, phone: '' }
  });
  App.actions.editGuest = (el) => {
    const g = App.findItem('guests', el.dataset.id);
    if (!g) return;
    const fields = guestFields().filter((f) => !(g.honoree && ['rsvp', 'invited', 'invitedDate', 'plusOneCount', 'plusOneName', 'plusOneOf', 'reviewed'].includes(f.k)));
    if (g.honoree) fields.forEach((f) => { if (f.k === 'category') f.options = ['Honoree']; });
    App.openForm({ title: 'Edit guest', coll: 'guests', id: g.id, fields, wide: true, deletable: !g.honoree, deleteMsg: `Delete ${g.name} from the guest list?`, onDelete: (x) => unlink(x.id) });
  };
  function unlink(id) { App.state.guests.forEach((g) => { if (g.plusOneOf === id) g.plusOneOf = ''; }); }
  App.actions.delGuest = (el) => {
    const g = App.findItem('guests', el.dataset.id);
    if (!g || g.honoree) return;
    if (!App.confirm(`Delete ${g.name} from the guest list?`)) return;
    App.removeItem('guests', g.id); unlink(g.id);
    App.commitNow(); App.toast('Guest deleted.');
  };
  App.actions.reviewGuest = (el) => {
    const g = App.findItem('guests', el.dataset.id);
    if (g) { g.reviewed = true; App.commitNow(); }
  };
  App.actions.clearGuestFilters = () => { Object.assign(App.ui.guests, { q: '', cat: '', rsvp: '', inv: '', table: '', flag: '' }); App.refresh(); };

  App.actions.bulkGuests = () => {
    const m = App.modal({
      title: 'Bulk add guests',
      footer: '<button type="button" class="btn ghost" data-modal-close>Cancel</button><button type="submit" form="bulkForm" class="btn gold">Add guests</button>',
      html: `<form id="bulkForm"><p class="muted">Enter one guest per line. You can add a phone number after a comma: <code>Jane Smith, 555-123-4567</code></p>
      <div class="field"><textarea name="names" rows="8" placeholder="Jane Smith, 555-123-4567&#10;John Smith"></textarea></div>
      <div class="field"><label>Category</label><select name="cat">${App.opts(CATS, 'Family & Friends')}</select></div></form>`
    });
    m.el.querySelector('#bulkForm').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const lines = ev.target.elements.names.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) { App.toast('Enter at least one name.', 'error'); return; }
      let n = nextNo();
      lines.forEach((l) => {
        const [name, ...rest] = l.split(',');
        App.state.guests.push({ id: App.uid('g'), listNo: n++, name: name.trim(), phone: rest.join(',').trim(), category: ev.target.elements.cat.value, invited: false, invitedDate: '', rsvp: 'Pending', plusOneCount: 0, plusOneName: '', plusOneOf: '', dietary: '', tableId: '', notes: '', reviewed: false, honoree: false });
      });
      m.close(); App.commitNow(); App.toast(`${lines.length} guest${lines.length === 1 ? '' : 's'} added.`);
    });
  };

  const csvRows = () => {
    const t = C.guests();
    const rows = [['List #', 'Name', 'Phone', 'Category', 'Invitation sent', 'Date sent', 'RSVP', 'Additional plus-ones', 'Plus-one name', 'Plus-one of', 'Seats counted', 'Dietary restrictions', 'Assigned table', 'Name TBD', 'Repeated name', 'Reviewed', 'Notes']];
    t.rows.forEach((r) => {
      const g = r.g, host = App.state.guests.find((x) => x.id === g.plusOneOf);
      rows.push([g.honoree ? 'Honoree' : g.listNo, g.name, g.phone, g.category, g.invited ? 'Yes' : 'No', g.invitedDate, g.honoree ? 'Confirmed' : g.rsvp, g.plusOneCount, g.plusOneName, host ? host.name : '', r.heads, g.dietary, tableLabel(g.tableId), r.placeholder ? 'Yes' : '', r.isDup ? 'Yes' : '', g.reviewed ? 'Yes' : '', g.notes]);
    });
    return rows;
  };
  App.actions.csvGuests = () => { App.downloadCSV(`boo-boo-70th-guests-${App.stamp()}.csv`, csvRows()); App.toast('Guest CSV downloaded.'); };
  App.csvGuestRows = csvRows;

  App.printers.guests = () => {
    const t = C.guests();
    const rows = t.rows.slice().sort((a, b) => (a.g.listNo || 0) - (b.g.listNo || 0)).map((r) => [r.g.honoree ? '\u2605' : r.g.listNo, E(r.g.name) + (r.isDup ? ' <b>(repeated name)</b>' : ''), E(r.g.phone), E(r.g.category), r.g.invited ? '\u2713 ' + E(r.g.invitedDate ? App.fmtDate(r.g.invitedDate, 'short') : '') : '\u2610', E(r.g.honoree ? 'Confirmed' : r.g.rsvp), r.heads > 1 ? '+' + (r.heads - 1) : '', E(tableLabel(r.g.tableId)), E(r.g.dietary), E(r.g.notes)]);
    return `<p><b>Headcount ${t.heads}</b> &bull; Confirmed ${t.confirmed} &bull; Pending ${t.pending} &bull; Declined ${t.declined} &bull; Invitations sent ${t.invitedSent}/${t.nonHonoree}</p>` + App.printTable(['#', 'Name', 'Phone', 'Category', 'Invited', 'RSVP', 'Plus-ones', 'Table', 'Dietary', 'Notes'], rows);
  };
  App.actions.printGuests = () => App.print('Guest list', App.printers.guests());

  App.registerSection('guests', 'Guests & RSVPs', 'People', { render }, () => {
    const t = C.guests();
    return t.review ? { text: String(t.review), kind: 'warn' } : null;
  });
})();
