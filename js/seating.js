/* Seating chart & floor plan (drag-and-drop) */
(function () {
  'use strict';
  const App = window.App, E = App.esc, C = App.Calc;
  App.ui.seat = { q: '' };
  let selected = null; // guest id chosen for tap-to-seat

  const chip = (r, extra) => {
    const g = r.g;
    return `<span class="chip ${r.group} ${selected === g.id ? 'sel' : ''}" draggable="true" data-gid="${g.id}" data-action="selectGuestChip" tabindex="0" title="Drag onto a table, or tap and then tap a table">${E(g.name)}${r.heads > 1 ? ` <b>+${r.heads - 1}</b>` : ''}${extra || ''}</span>`;
  };

  function render() {
    const s = App.state, seat = C.seating(), els = s.floor.elements, q = (App.ui.seat.q || '').toLowerCase();
    const unassigned = seat.unassignedList.filter((r) => !q || r.g.name.toLowerCase().includes(q));
    const declined = C.guests().rows.filter((r) => r.group === 'declined').length;
    const elHTML = (e) => {
      const style = `left:${e.x}%;top:${e.y}%;width:${e.w}%;${e.kind === 'fixture' ? `height:${e.h}%;` : ''}`;
      if (e.kind === 'table') {
        const used = seat.used[e.id] || 0, over = used > App.num(e.seats);
        return `<div class="fel table ${over ? 'over' : ''} ${used === App.num(e.seats) && used ? 'full' : ''} ${e.honoree ? 'honoree' : ''}" data-fid="${e.id}" data-drop="${e.id}" style="${style}" tabindex="0" role="button" aria-label="${E(e.label)}, ${used} of ${e.seats} seats${over ? ', overcrowded' : ''}"><span class="fl">${E(e.label)}</span><span class="fc">${used}/${e.seats}</span>${over ? '<span class="fw">Over</span>' : ''}</div>`;
      }
      return `<div class="fel fixture ${e.color === 'silver' ? 'silver' : 'gold'}" data-fid="${e.id}" style="${style}" tabindex="0" role="button" aria-label="${E(e.label)}"><span class="fl">${E(e.label)}</span></div>`;
    };
    const tableCards = seat.tables.map((t) => {
      const used = seat.used[t.id] || 0, over = used > App.num(t.seats), mem = seat.members[t.id] || [];
      return `<div class="tcard ${over ? 'over' : ''}" data-drop="${t.id}"><div class="tc-head"><b>${E(t.label)}</b> ${App.badge(`${used}/${t.seats}`, over ? 'bad' : used === App.num(t.seats) ? 'good' : '')} ${over ? App.badge('Overcrowded', 'bad') : ''} <button class="btn sm ghost" data-action="editFloorEl" data-id="${t.id}">Edit</button></div>
        <div class="chips">${mem.length ? mem.map((r) => chip(r, `<button class="x" data-action="unseat" data-gid="${r.g.id}" aria-label="Remove ${E(r.g.name)} from ${E(t.label)}">&times;</button>`)).join('') : '<span class="muted small">Empty. Drop guests here.</span>'}</div>
        <button class="btn sm ghost seat-here" data-action="seatHere" data-id="${t.id}" ${selected ? '' : 'hidden'}>Seat selected guest here</button></div>`;
    }).join('');
    const selG = selected && s.guests.find((g) => g.id === selected);
    return `${App.sectionHead('Seating chart &amp; floor plan', 'Drag tables and stations to rearrange the room. Drag guests onto tables, or tap a guest and then tap a table.',
      `<button class="btn gold" data-action="addTable">+ Table</button><button class="btn ghost" data-action="addFixture">+ Station</button><button class="btn ghost" data-action="autoSeat">Auto-assign</button><button class="btn ghost" data-action="clearSeats">Clear seats</button><button class="btn ghost" data-action="resetFloor">Reset layout</button><button class="btn ghost" data-action="printSeating">Print</button>`)}
    <div class="strip"><div class="strip-item"><b>${seat.tables.length}</b><span>Tables</span></div><div class="strip-item"><b>${seat.seats}</b><span>Total seats</span></div><div class="strip-item"><b>${seat.expected}</b><span>Expected guests</span></div><div class="strip-item ${seat.unassigned ? 'warn' : ''}"><b>${seat.unassigned}</b><span>Unassigned</span></div><div class="strip-item ${seat.over.length ? 'bad' : ''}"><b>${seat.over.length}</b><span>Overcrowded tables</span></div></div>
    ${seat.short ? `<section class="card warn-card"><p class="al warn">Tables seat ${seat.seats}, but ${seat.expected} guests are expected. Add ${Math.ceil(seat.short / 8)} more table(s) or increase seats.</p></section>` : ''}
    ${selG ? `<div class="notice sticky-note">Seating <b>${E(selG.name)}</b>. Tap a table on the floor plan or a table card. <button class="btn sm ghost" data-action="cancelSelect">Cancel</button></div>` : ''}
    <div class="seat-layout">
      <section class="card floor-card"><div class="tscroll"><div class="floor" id="floor" aria-label="Venue floor plan">${els.map(elHTML).join('')}</div></div>
        <p class="muted small">Floor plan is a schematic, not to scale. Click a table or station to edit its name, size or seats. With a table focused, arrow keys nudge it.</p></section>
      <aside class="card side-panel" data-drop="__unseat"><h3>Unassigned guests <span class="badge ${seat.unassigned ? 'warn' : 'good'}">${seat.unassigned}</span></h3>
        <div class="filters">${App.uinp('seat.q', 'Find guest\u2026', { label: 'Find unassigned guest' })}</div>
        <div class="chips">${unassigned.length ? unassigned.map((r) => chip(r)).join('') : `<span class="muted small">${seat.unassignedList.length ? 'No matches.' : 'Everyone expected has a seat.'}</span>`}</div>
        ${declined ? `<p class="muted small">${declined} declined guest${declined === 1 ? ' is' : 's are'} not shown.</p>` : ''}</aside>
    </div>
    <h3 class="grp">Tables</h3><div class="tcards">${tableCards}</div>`;
  }

  /* ----- assignment helpers ----- */
  function seatGuest(gid, tid) {
    const g = App.findItem('guests', gid), t = App.state.floor.elements.find((x) => x.id === tid && x.kind === 'table');
    if (!g || !t) return;
    g.tableId = t.id;
    const r = C.guests().byId[gid], seat = C.seating();
    App.commitNow();
    if ((seat.used[t.id] || 0) > App.num(t.seats)) App.toast(`${t.label} is now overcrowded (${seat.used[t.id]}/${t.seats}).`, 'error');
    else App.toast(`${g.name}${r && r.heads > 1 ? ' (+' + (r.heads - 1) + ')' : ''} seated at ${t.label}.`);
  }
  App.actions.selectGuestChip = (el, e) => {
    if (e.target.closest('.x')) return;
    const id = el.dataset.gid;
    selected = selected === id ? null : id;
    App.refresh();
  };
  App.actions.cancelSelect = () => { selected = null; App.refresh(); };
  App.actions.unseat = (el, e) => {
    e.stopPropagation();
    const g = App.findItem('guests', el.dataset.gid);
    if (g) { g.tableId = ''; App.commitNow(); }
  };
  App.actions.seatHere = (el) => { if (selected) { const id = selected; selected = null; seatGuest(id, el.dataset.id); } };

  App.actions.autoSeat = () => {
    const seat = C.seating();
    const tables = seat.tables.filter((t) => !t.honoree);
    const used = Object.assign({}, seat.used);
    let placed = 0, left = 0;
    seat.unassignedList.slice().sort((a, b) => (a.g.listNo || 0) - (b.g.listNo || 0)).forEach((r) => {
      const t = tables.find((x) => (used[x.id] || 0) + r.heads <= App.num(x.seats));
      if (t) { r.g.tableId = t.id; used[t.id] = (used[t.id] || 0) + r.heads; placed++; } else left++;
    });
    App.commitNow();
    App.toast(`${placed} guest${placed === 1 ? '' : 's'} seated.${left ? ` ${left} could not fit. Add a table or seats.` : ''}`, left ? 'error' : '');
  };
  App.actions.clearSeats = () => {
    if (!App.confirm('Remove every table assignment (except the honoree)?')) return;
    App.state.guests.forEach((g) => { if (!g.honoree) g.tableId = ''; });
    App.commitNow();
  };
  App.actions.resetFloor = () => {
    if (!App.confirm('Reset tables and stations to the original layout? Guest assignments to tables that no longer exist will be cleared.')) return;
    App.state.floor = App.defaults().floor;
    const ids = new Set(App.state.floor.elements.map((x) => x.id));
    App.state.guests.forEach((g) => { if (g.tableId && !ids.has(g.tableId)) g.tableId = ''; });
    App.commitNow();
  };

  /* ----- add / edit elements ----- */
  const nextTableNo = () => App.state.floor.elements.filter((e) => e.kind === 'table' && /^t\d+$/.test(e.id)).reduce((m, e) => Math.max(m, +e.id.slice(1)), 0) + 1;
  App.actions.addTable = () => {
    const n = nextTableNo(), last = App.state.floor.elements.filter((e) => e.kind === 'table' && !e.honoree).slice(-1)[0];
    App.state.floor.elements.push({ id: 't' + n, kind: 'table', label: 'Table ' + n, seats: last ? last.seats : 8, x: 44, y: 46, w: 11, h: 0 });
    App.commitNow(); App.toast(`Table ${n} added in the middle of the room. Drag it into place.`);
  };
  const elFields = (e) => [
    { k: 'label', label: 'Name', required: true },
    ...(e.kind === 'table' ? [{ k: 'seats', label: 'Seats at this table', type: 'number', min: 0, step: '1' }] : [{ k: 'color', label: 'Color', type: 'select', options: [['gold', 'Gold'], ['silver', 'Silver']] }]),
    { k: 'w', label: e.kind === 'table' ? 'Table size (% of room width)' : 'Width (% of room)', type: 'number', min: 3, step: '1' },
    ...(e.kind === 'fixture' ? [{ k: 'h', label: 'Height (% of room)', type: 'number', min: 3, step: '1' }] : [])
  ];
  App.actions.addFixture = () => App.openForm({
    title: 'Add station or object', coll: 'floor', prefix: 'fx', fields: elFields({ kind: 'fixture' }),
    defaults: { kind: 'fixture', label: '', x: 40, y: 50, w: 14, h: 9, seats: 0, color: 'gold' }
  });
  App.actions.editFloorEl = (el) => openEl(el.dataset.id);
  function openEl(id) {
    const e = App.state.floor.elements.find((x) => x.id === id);
    if (!e) return;
    const members = (C.seating().members[e.id] || []).map((r) => E(r.g.name) + (r.heads > 1 ? ' (+' + (r.heads - 1) + ')' : ''));
    App.openForm({
      title: 'Edit ' + (e.kind === 'table' ? 'table' : 'station'), coll: 'floor', id, fields: elFields(e), deletable: !e.honoree,
      intro: e.kind === 'table' ? `Seated: ${members.length ? members.join(', ') : 'nobody yet'}.` : '',
      deleteMsg: e.kind === 'table' ? `Delete ${e.label}? Guests seated there become unassigned.` : `Delete ${e.label}?`,
      onDelete: (x) => { App.state.guests.forEach((g) => { if (g.tableId === x.id) g.tableId = ''; }); }
    });
  }

  /* ----- pointer dragging on the floor ----- */
  let drag = null;
  document.addEventListener('pointerdown', (ev) => {
    const el = ev.target.closest && ev.target.closest('.fel');
    const floor = document.getElementById('floor');
    if (!el || !floor || !floor.contains(el) || ev.button > 0) return;
    const e = App.state.floor.elements.find((x) => x.id === el.dataset.fid);
    if (!e) return;
    const rect = floor.getBoundingClientRect();
    drag = { el, e, rect, sx: ev.clientX, sy: ev.clientY, ox: e.x, oy: e.y, moved: false, id: ev.pointerId };
    try { el.setPointerCapture(ev.pointerId); } catch (x) { /* ignore */ }
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.sx, dy = ev.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    drag.el.classList.add('dragging');
    const hPct = (drag.el.offsetHeight / drag.rect.height) * 100, wPct = (drag.el.offsetWidth / drag.rect.width) * 100;
    drag.e.x = Math.round(Math.max(0, Math.min(100 - wPct, drag.ox + (dx / drag.rect.width) * 100)) * 10) / 10;
    drag.e.y = Math.round(Math.max(0, Math.min(100 - hPct, drag.oy + (dy / drag.rect.height) * 100)) * 10) / 10;
    drag.el.style.left = drag.e.x + '%'; drag.el.style.top = drag.e.y + '%';
  });
  const endDrag = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag; drag = null;
    d.el.classList.remove('dragging');
    if (d.moved) { App.save(); return; }
    if (selected && d.e.kind === 'table') { const id = selected; selected = null; seatGuest(id, d.e.id); return; }
    openEl(d.e.id);
  };
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', (ev) => { if (drag && ev.pointerId === drag.id) { drag.el.classList.remove('dragging'); drag = null; App.refresh(); } });
  document.addEventListener('keydown', (ev) => {
    const el = ev.target.closest && ev.target.closest('.fel');
    if (!el) return;
    const e = App.state.floor.elements.find((x) => x.id === el.dataset.fid);
    if (!e) return;
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openEl(e.id); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (!d) return;
    ev.preventDefault();
    e.x = Math.max(0, Math.min(98, e.x + d[0])); e.y = Math.max(0, Math.min(98, e.y + d[1]));
    el.style.left = e.x + '%'; el.style.top = e.y + '%';
    App.save();
  });

  /* ----- HTML5 drag & drop for guests ----- */
  document.addEventListener('dragstart', (ev) => {
    const c = ev.target.closest && ev.target.closest('.chip[data-gid]');
    if (!c) return;
    ev.dataTransfer.setData('text/plain', c.dataset.gid);
    ev.dataTransfer.effectAllowed = 'move';
  });
  document.addEventListener('dragover', (ev) => {
    const z = ev.target.closest && ev.target.closest('[data-drop]');
    if (z) { ev.preventDefault(); z.classList.add('drop-on'); }
  });
  document.addEventListener('dragleave', (ev) => { const z = ev.target.closest && ev.target.closest('[data-drop]'); if (z) z.classList.remove('drop-on'); });
  document.addEventListener('drop', (ev) => {
    const z = ev.target.closest && ev.target.closest('[data-drop]');
    if (!z) return;
    ev.preventDefault(); z.classList.remove('drop-on');
    const gid = ev.dataTransfer.getData('text/plain');
    if (!gid) return;
    if (z.dataset.drop === '__unseat') { const g = App.findItem('guests', gid); if (g && !g.honoree) { g.tableId = ''; App.commitNow(); } } else seatGuest(gid, z.dataset.drop);
  });
  App.seatGuest = seatGuest;

  App.printers.seating = () => {
    const seat = C.seating();
    const t = seat.tables.map((tb) => `<h2>${E(tb.label)} (${seat.used[tb.id] || 0}/${tb.seats})</h2><p>${(seat.members[tb.id] || []).map((r) => E(r.g.name) + (r.heads > 1 ? ' (+' + (r.heads - 1) + ')' : '')).join(', ') || 'Empty'}</p>`).join('');
    const un = seat.unassignedList.length ? `<h2>Unassigned (${seat.unassigned})</h2><p>${seat.unassignedList.map((r) => E(r.g.name)).join(', ')}</p>` : '';
    return t + un;
  };
  App.actions.printSeating = () => App.print('Seating chart', App.printers.seating());

  App.registerSection('seating', 'Seating & floor plan', 'People', { render }, () => {
    const s = C.seating();
    return s.over.length ? { text: String(s.over.length), kind: 'warn' } : null;
  });
})();
