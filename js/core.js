/* Core: state, persistence, helpers, event delegation, modals, router. */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const STORAGE_KEY = 'bb70.planner.v1';
  App.STORAGE_KEY = STORAGE_KEY;
  App.actions = {};
  App.sections = {};
  App.nav = [];
  App.hooks = {};       // per-collection hooks: (item, field, oldValue)
  App.printers = {};
  App.ui = {};          // transient UI state (search text, filters, sort)
  App.current = 'dashboard';
  App.state = null;
  App.memoryOnly = false;

  /* ---------- small utilities ---------- */
  App.uid = (p) => (p || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  App.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  App.num = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
  App.isBlank = (v) => v === null || v === undefined || v === '';
  App.round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  App.pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);
  const pad = (n) => String(n).padStart(2, '0');
  App.money = (n) => {
    n = App.round2(Number(n) || 0);
    const neg = n < 0; n = Math.abs(n);
    const s = n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
    return (neg ? '-$' : '$') + s;
  };
  App.today = () => {
    if (App._today) return App._today;
    const d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  App.parseDate = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  };
  App.toISO = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  App.daysBetween = (a, b) => {
    const da = App.parseDate(a), db = App.parseDate(b);
    if (!da || !db) return null;
    return Math.round((db - da) / 86400000);
  };
  App.fmtDate = (iso, style) => {
    const d = App.parseDate(iso);
    if (!d) return '';
    const o = style === 'long' ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
      : style === 'short' ? { month: 'short', day: 'numeric' }
        : { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
    return d.toLocaleDateString('en-US', o);
  };
  App.fmtTime = (hhmm) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || '');
    if (!m) return '';
    let h = +m[1]; const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + m[2] + ' ' + ap;
  };
  App.timeToMin = (hhmm) => { const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || ''); return m ? +m[1] * 60 + +m[2] : null; };
  App.eventStart = () => {
    const e = App.state.event, d = App.parseDate(e.date);
    if (!d) return null;
    const t = /^(\d{1,2}):(\d{2})/.exec(e.partyStart || '19:00') || [0, 19, 0];
    d.setHours(+t[1], +t[2], 0, 0);
    return d;
  };
  App.eventEnd = () => {
    const e = App.state.event, d = App.parseDate(e.date);
    if (!d) return null;
    const t = /^(\d{1,2}):(\d{2})/.exec(e.departure || e.partyEnd || '23:00') || [0, 23, 0];
    d.setHours(+t[1], +t[2], 0, 0);
    return d;
  };
  App.cmp = (a, b) => {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a == null ? '' : a).localeCompare(String(b == null ? '' : b), undefined, { numeric: true, sensitivity: 'base' });
  };

  /* ---------- storage ---------- */
  App.migrate = (s) => {
    const d = App.defaults();
    Object.keys(d).forEach((k) => { if (s[k] === undefined || s[k] === null) s[k] = d[k]; });
    ['event', 'settings', 'surprise', 'invitation', 'banner', 'food', 'venueSearch'].forEach((k) => {
      if (typeof d[k] === 'object' && !Array.isArray(d[k])) {
        Object.keys(d[k]).forEach((kk) => { if (s[k][kk] === undefined) s[k][kk] = d[k][kk]; });
      }
    });
    Object.keys(d.templates || {}).forEach((k) => { if (!s.templates[k]) s.templates[k] = d.templates[k]; });
    // One-time: add the two researched venues, only if the planner has no venues of its own yet.
    if (!s.seedRev || s.seedRev < 2) {
      if (!s.venues.length) s.venues = d.venues;
      if (!s.venueSearch.city) s.venueSearch.city = d.venueSearch.city;
      s.seedRev = 2;
    }
    // Rev 3: add the three newly researched venues, only if they are not already present (never touches your own venues).
    if (s.seedRev < 3) {
      ['vn_luxury', 'vn_hgferguson', 'vn_infinite'].forEach((id) => {
        const v = d.venues.find((x) => x.id === id);
        if (v && !s.venues.some((x) => x.id === id)) s.venues.push(v);
      });
      s.seedRev = 3;
    }
    // Rev 4: Infinite Occasions pricing from the PDF. Only replaces the entry if you have not edited it yourself.
    if (s.seedRev < 4) {
      const cur = s.venues.find((x) => x.id === 'vn_infinite'), fresh = d.venues.find((x) => x.id === 'vn_infinite');
      if (cur && fresh && cur.rental === null && String(cur.notes).startsWith('Details above are for the Camden Room')) {
        ['contact', 'rental', 'deposit', 'depositRefundable', 'restrictions', 'alcoholReq', 'notes'].forEach((k) => { cur[k] = fresh[k]; });
      }
      s.seedRev = 4;
    }
    // Rev 5: add the banner print shop to the vendor list (never edits or removes your own entries).
    if (s.seedRev < 5) {
      const v = d.vendors.find((x) => x.id === 'v_dtfprint');
      if (v && !s.vendors.some((x) => x.id === 'v_dtfprint')) s.vendors.push(v);
      s.seedRev = 5;
    }
    // Rev 6: Luxury Events Platinum package details. Only replaces the entry if you have not edited it yourself.
    if (s.seedRev < 6) {
      const cur = s.venues.find((x) => x.id === 'vn_luxury'), fresh = d.venues.find((x) => x.id === 'vn_luxury');
      if (cur && fresh && cur.rental === null && String(cur.notes).startsWith('Does not allow BYOB')) {
        ['contact', 'rental', 'depositRefundable', 'capacity', 'roundTables', 'chairs', 'restrictions', 'alcoholReq', 'notes'].forEach((k) => { cur[k] = fresh[k]; });
      }
      s.seedRev = 6;
    }
    // Rev 7: The Showroom written quote. Only replaces the entry if you have not edited it yourself (status changes are kept).
    if (s.seedRev < 7) {
      const cur = s.venues.find((x) => x.id === 'vn_showroom'), fresh = d.venues.find((x) => x.id === 'vn_showroom');
      if (cur && fresh && cur.rental === null && String(cur.notes).startsWith('The website publishes no prices')) {
        ['contact', 'rental', 'depositRefundable', 'otherFees', 'capacity', 'available', 'roundTables', 'tableCount', 'chairs', 'restrictions', 'alcoholReq', 'notes'].forEach((k) => { cur[k] = fresh[k]; });
      }
      s.seedRev = 7;
    }
    s.version = 1;
    return s;
  };
  App.load = () => {
    try {
      const raw = window.localStorage.getItem(App.STORAGE_KEY);
      if (raw) return App.migrate(JSON.parse(raw));
    } catch (e) { console.warn('Load failed, using defaults', e); }
    return App.defaults();
  };
  App.save = () => {
    try {
      window.localStorage.setItem(App.STORAGE_KEY, JSON.stringify(App.state));
      App.memoryOnly = false;
      App.lastSaved = new Date();
    } catch (e) {
      App.memoryOnly = true;
      console.warn('Save failed', e);
    }
    const w = document.getElementById('storageWarn');
    if (w) w.hidden = !App.memoryOnly;
    const ss = document.getElementById('saveStatus');
    if (ss && App.lastSaved && !App.memoryOnly) ss.textContent = 'Saved ' + App.lastSaved.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  /* ---------- IndexedDB (banner photo) ---------- */
  App._mem = {};
  App.idb = {
    _open() {
      return new Promise((res, rej) => {
        setTimeout(() => rej(new Error('IndexedDB timed out')), 4000);
        try {
          const r = indexedDB.open('bb70-files', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('files');
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        } catch (e) { rej(e); }
      });
    },
    async get(key) {
      try {
        const db = await this._open();
        return await new Promise((res, rej) => { const q = db.transaction('files').objectStore('files').get(key); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); });
      } catch (e) { return App._mem[key] || null; }
    },
    async set(key, val) {
      App._mem[key] = val;
      try {
        const db = await this._open();
        await new Promise((res, rej) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(val, key); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
        return true;
      } catch (e) { return false; }
    },
    async del(key) {
      delete App._mem[key];
      try {
        const db = await this._open();
        await new Promise((res, rej) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').delete(key); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
      } catch (e) { /* ignore */ }
    }
  };

  /* ---------- collections registry ---------- */
  App.collArrays = {
    guests: () => [App.state.guests], budget: () => [App.state.budget], contributions: () => [App.state.contributions],
    vendors: () => [App.state.vendors], readiness: () => [App.state.readiness], venues: () => [App.state.venues],
    supplies: () => [App.state.supplies], beverages: () => [App.state.beverages], foodSafety: () => [App.state.foodSafety],
    tasks: () => [App.state.tasks], timeline: () => [App.state.timeline], stations: () => [App.state.stations],
    dishes: () => App.state.food.scenarios.map((s) => s.dishes),
    stationItems: () => App.state.stations.reduce((a, s) => a.concat([s.setup, s.cleanup]), []),
    reminders: () => [App.state.surprise.reminders], floor: () => [App.state.floor.elements],
    bannerTexts: () => [App.state.banner.texts]
  };
  App.findItem = (coll, id) => {
    const arrs = (App.collArrays[coll] || (() => []))();
    for (const a of arrs) { const it = a.find((x) => x.id === id); if (it) return it; }
    return null;
  };
  App.removeItem = (coll, id) => {
    const arrs = (App.collArrays[coll] || (() => []))();
    for (const a of arrs) { const i = a.findIndex((x) => x.id === id); if (i >= 0) { a.splice(i, 1); return true; } }
    return false;
  };
  App.setPath = (obj, path, val) => {
    const parts = path.split('.'); let o = obj;
    for (let i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null) o[parts[i]] = {}; o = o[parts[i]]; }
    o[parts[parts.length - 1]] = val;
  };
  App.getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

  /* ---------- refresh / commit ---------- */
  let pointerDown = false, refreshPending = false, refreshTimer = null;
  document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
  const pointerUp = () => {
    pointerDown = false;
    if (refreshPending) setTimeout(() => { if (refreshPending) App.refresh(); }, 30);
  };
  document.addEventListener('pointerup', pointerUp, true);
  document.addEventListener('pointercancel', pointerUp, true);

  function focusSelector(el) {
    if (!el || !el.dataset) return null;
    const d = el.dataset;
    if (el.id) return '#' + CSS.escape(el.id);
    if (d.coll) return `[data-coll="${d.coll}"][data-id="${d.id}"][data-f="${d.f}"]`;
    if (d.path) return `[data-path="${d.path}"]`;
    if (d.ui) return `[data-ui="${d.ui}"]`;
    return null;
  }
  function captureFocus() {
    const el = document.activeElement;
    const main = document.getElementById('main');
    if (!el || !main || !main.contains(el)) return null;
    const sel = focusSelector(el);
    if (!sel) return null;
    let s = null, e = null;
    try { s = el.selectionStart; e = el.selectionEnd; } catch (x) { /* not text */ }
    return { sel, s, e };
  }
  function restoreFocus(f) {
    if (!f) return;
    const el = document.querySelector(f.sel);
    if (!el) return;
    el.focus({ preventScroll: true });
    try { if (f.s != null) el.setSelectionRange(f.s, f.e); } catch (x) { /* ignore */ }
  }
  App.refresh = () => {
    refreshPending = false;
    const sec = App.sections[App.current];
    const main = document.getElementById('main');
    if (!sec || !main) return;
    const f = captureFocus();
    const y = window.scrollY;
    main.innerHTML = sec.render();
    if (sec.after) sec.after(main);
    App.renderChrome();
    restoreFocus(f);
    if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
  };
  App.scheduleRefresh = () => {
    refreshPending = true;
    clearTimeout(refreshTimer);
    if (pointerDown) return; // wait for pointerup so a pending click is not lost
    refreshTimer = setTimeout(() => { if (refreshPending) App.refresh(); }, 0);
  };
  App.commit = () => { App.save(); App.scheduleRefresh(); };
  App.commitNow = () => { App.save(); App.refresh(); };

  /* ---------- toast & dialogs ---------- */
  App.toast = (msg, kind) => {
    const root = document.getElementById('toasts');
    if (!root) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    root.appendChild(t);
    setTimeout(() => t.classList.add('out'), 3800);
    setTimeout(() => t.remove(), 4300);
  };
  App.confirm = (msg) => window.confirm(msg);

  App.modal = (opts) => {
    const root = document.getElementById('modalRoot');
    const wrap = document.createElement('div');
    wrap.className = 'modal-overlay';
    wrap.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${App.esc(opts.title || 'Dialog')}">
      <div class="modal-head"><h3>${App.esc(opts.title || '')}</h3><button type="button" class="icon-btn" data-modal-close aria-label="Close">&times;</button></div>
      <div class="modal-body">${opts.html || ''}</div>
      ${opts.footer ? `<div class="modal-foot">${opts.footer}</div>` : ''}</div>`;
    root.appendChild(wrap);
    document.body.classList.add('modal-open');
    const api = {
      el: wrap,
      close() {
        wrap.remove();
        document.removeEventListener('keydown', onKey);
        if (!root.children.length) document.body.classList.remove('modal-open');
        if (opts.onClose) opts.onClose();
      }
    };
    const onKey = (e) => { if (e.key === 'Escape' && root.lastElementChild === wrap) api.close(); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-modal-close]')) api.close(); });
    const first = wrap.querySelector('input:not([type=hidden]),select,textarea');
    if (first && !opts.noFocus) setTimeout(() => first.focus({ preventScroll: true }), 30);
    if (opts.onOpen) opts.onOpen(api);
    return api;
  };

  /* ---------- form builder ---------- */
  const optList = (options) => options.map((o) => (Array.isArray(o) ? { v: o[0], l: o[1] } : typeof o === 'object' ? o : { v: o, l: o }));
  App.opts = (options, selected) => optList(options).map((o) => `<option value="${App.esc(o.v)}" ${String(o.v) === String(selected) ? 'selected' : ''}>${App.esc(o.l)}</option>`).join('');
  App.formHTML = (fields, values) => '<div class="form-grid">' + fields.map((f) => {
    if (f.type === 'heading') return `<h4 class="form-h">${App.esc(f.label)}</h4>`;
    const v = values[f.k];
    const id = 'f_' + f.k;
    const cls = 'field' + (f.full ? ' full' : '');
    const hint = f.hint ? `<small class="hint">${App.esc(f.hint)}</small>` : '';
    if (f.type === 'checkbox') return `<div class="${cls}"><label class="chk"><input type="checkbox" id="${id}" name="${f.k}" ${v ? 'checked' : ''}> <span>${App.esc(f.label)}</span></label>${hint}</div>`;
    let ctl;
    if (f.type === 'select') ctl = `<select id="${id}" name="${f.k}">${App.opts(f.options, v)}</select>`;
    else if (f.type === 'textarea') ctl = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}" placeholder="${App.esc(f.placeholder || '')}">${App.esc(v)}</textarea>`;
    else {
      const type = f.type || 'text';
      ctl = `<input id="${id}" name="${f.k}" type="${type}" ${f.step ? `step="${f.step}"` : ''} ${f.min != null ? `min="${f.min}"` : ''} ${f.list ? `list="${f.list}"` : ''} value="${App.esc(v == null ? '' : v)}" placeholder="${App.esc(f.placeholder || '')}" ${f.required ? 'required' : ''} ${type === 'number' ? 'inputmode="decimal"' : ''}>`;
    }
    return `<div class="${cls}"><label for="${id}">${App.esc(f.label)}${f.required ? ' *' : ''}</label>${ctl}${hint}</div>`;
  }).join('') + '</div>';
  App.readForm = (form, fields) => {
    const out = {};
    fields.forEach((f) => {
      if (f.type === 'heading') return;
      const el = form.elements[f.k];
      if (!el) return;
      if (f.type === 'checkbox') out[f.k] = el.checked;
      else if (f.type === 'number') out[f.k] = App.isBlank(el.value) ? (f.nullable ? null : 0) : App.num(el.value);
      else out[f.k] = el.value.trim();
    });
    return out;
  };
  /** Open an add/edit form. onSave(values, isNew) runs after the item is stored. */
  App.openForm = (o) => {
    const isNew = !o.id;
    const existing = isNew ? Object.assign({}, o.defaults || {}) : App.findItem(o.coll, o.id);
    if (!isNew && !existing) return;
    const footer = `<button type="button" class="btn ghost" data-modal-close>Cancel</button>
      ${!isNew && o.deletable !== false ? '<button type="button" class="btn danger" data-del>Delete</button>' : ''}
      <button type="submit" form="modalForm" class="btn gold">${isNew ? (o.addLabel || 'Add') : 'Save changes'}</button>`;
    const m = App.modal({
      title: o.title || (isNew ? 'Add item' : 'Edit item'), wide: o.wide, footer,
      html: `${o.intro ? `<p class="muted">${o.intro}</p>` : ''}<form id="modalForm" novalidate>${App.formHTML(o.fields, existing)}</form>`
    });
    const form = m.el.querySelector('#modalForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const vals = App.readForm(form, o.fields);
      const req = o.fields.find((f) => f.required && App.isBlank(vals[f.k]));
      if (req) { App.toast(req.label + ' is required.', 'error'); form.elements[req.k].focus(); return; }
      if (o.validate) { const msg = o.validate(vals); if (msg) { App.toast(msg, 'error'); return; } }
      let item;
      if (isNew) {
        item = Object.assign({ id: App.uid(o.prefix || 'x') }, o.defaults || {}, vals);
        if (o.insert) o.insert(item); else App.collArrays[o.coll]()[0].push(item);
      } else { item = existing; Object.assign(item, vals); }
      if (App.hooks[o.coll + ':form']) App.hooks[o.coll + ':form'](item, isNew);
      if (o.onSave) o.onSave(item, isNew);
      m.close();
      App.commitNow();
    });
    const del = m.el.querySelector('[data-del]');
    if (del) del.addEventListener('click', () => {
      if (!App.confirm(o.deleteMsg || 'Delete this item? This cannot be undone.')) return;
      App.removeItem(o.coll, o.id);
      if (o.onDelete) o.onDelete(existing);
      m.close();
      App.commitNow();
      App.toast('Deleted.');
    });
    return m;
  };

  /* ---------- html helpers ---------- */
  App.badge = (text, kind) => `<span class="badge ${kind || ''}">${App.esc(text)}</span>`;
  App.attrs = (o) => Object.keys(o).filter((k) => o[k] != null && o[k] !== false).map((k) => `${k}="${App.esc(o[k] === true ? '' : o[k])}"`).join(' ');
  App.inp = (coll, id, f, value, o) => {
    o = o || {};
    const type = o.type || 'text';
    const t = o.t || (type === 'number' ? 'num' : '');
    return `<input type="${type}" class="${o.cls || ''}" ${App.attrs({ 'data-coll': coll, 'data-id': id, 'data-f': f, 'data-t': t, step: o.step, min: o.min, placeholder: o.ph, list: o.list, 'aria-label': o.label || f, inputmode: type === 'number' ? 'decimal' : null })} value="${App.esc(value == null ? '' : value)}">`;
  };
  App.sel = (coll, id, f, value, options, o) => {
    o = o || {};
    return `<select class="${o.cls || ''}" ${App.attrs({ 'data-coll': coll, 'data-id': id, 'data-f': f, 'data-t': o.t, 'aria-label': o.label || f })}>${App.opts(options, value)}</select>`;
  };
  App.chk = (coll, id, f, checked, label) => `<label class="chk"><input type="checkbox" ${App.attrs({ 'data-coll': coll, 'data-id': id, 'data-f': f, 'aria-label': label || f })} ${checked ? 'checked' : ''}>${label ? `<span>${App.esc(label)}</span>` : ''}</label>`;
  App.pinp = (path, value, o) => {
    o = o || {};
    const type = o.type || 'text';
    return `<input type="${type}" class="${o.cls || ''}" ${App.attrs({ 'data-path': path, 'data-t': o.t || (type === 'number' ? 'num' : ''), step: o.step, min: o.min, placeholder: o.ph, list: o.list, 'aria-label': o.label || path, inputmode: type === 'number' ? 'decimal' : null })} value="${App.esc(value == null ? '' : value)}">`;
  };
  App.psel = (path, value, options, o) => `<select class="${(o && o.cls) || ''}" ${App.attrs({ 'data-path': path, 'data-t': o && o.t, 'aria-label': (o && o.label) || path })}>${App.opts(options, value)}</select>`;
  App.ptxt = (path, value, o) => `<textarea class="${(o && o.cls) || ''}" rows="${(o && o.rows) || 3}" data-path="${path}" placeholder="${App.esc((o && o.ph) || '')}" aria-label="${App.esc((o && o.label) || path)}">${App.esc(value)}</textarea>`;
  /* UI-state controls (search, filters, sort). They re-render live. */
  App.uiVal = (path) => App.getPath(App.ui, path);
  App.uinp = (path, ph, o) => `<input type="search" class="${(o && o.cls) || ''}" data-ui="${path}" placeholder="${App.esc(ph || 'Search')}" value="${App.esc(App.uiVal(path) || '')}" aria-label="${App.esc((o && o.label) || ph || 'Search')}">`;
  App.usel = (path, options, label) => `<select data-ui="${path}" aria-label="${App.esc(label || path)}">${App.opts(options, App.uiVal(path) || '')}</select>`;
  App.uchk = (path, label) => `<label class="chk"><input type="checkbox" data-ui="${path}" ${App.uiVal(path) ? 'checked' : ''}><span>${App.esc(label)}</span></label>`;

  App.table = (cols, rows, o) => {
    o = o || {};
    if (!rows.length) return `<div class="empty">${o.empty || 'Nothing to show.'}</div>`;
    const sort = o.sortUi ? App.uiVal(o.sortUi) : null;
    const head = cols.map((c) => {
      const arrow = sort && c.sort === sort.key ? (sort.dir === 'desc' ? ' \u25BE' : ' \u25B4') : '';
      const attrs = c.sort && o.sortUi ? `class="sortable ${c.cls || ''}" data-action="sortBy" data-ui-path="${o.sortUi}" data-key="${c.sort}" tabindex="0" role="button" aria-label="Sort by ${App.esc(c.h)}"` : `class="${c.cls || ''}"`;
      return `<th ${attrs}>${c.h}${arrow}</th>`;
    }).join('');
    const body = rows.map((r) => `<tr class="${o.rowClass ? o.rowClass(r) : ''}">${cols.map((c) => `<td class="${c.cls || ''}" data-label="${App.esc(c.h.replace(/<[^>]+>/g, ''))}">${c.cell(r)}</td>`).join('')}</tr>`).join('');
    const foot = o.foot ? `<tfoot>${o.foot}</tfoot>` : '';
    return `<div class="tscroll"><table class="rtable ${o.cls || ''}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${foot}</table></div>`;
  };
  App.sortRows = (rows, sortUi, getters, defKey) => {
    const s = App.uiVal(sortUi) || { key: defKey, dir: 'asc' };
    const g = getters[s.key] || getters[defKey];
    const out = rows.slice().sort((a, b) => App.cmp(g(a), g(b)));
    if (s.dir === 'desc') out.reverse();
    return out;
  };
  App.sectionHead = (title, sub, actions) => `<header class="sec-head"><div><h2>${title}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div class="sec-actions">${actions || ''}</div></header>`;
  App.peopleList = () => {
    const s = App.state, set = new Set();
    s.vendors.forEach((v) => v.person && set.add(v.person));
    s.tasks.forEach((t) => t.owner && set.add(t.owner));
    s.guests.forEach((g) => g.name && !/^(Church Lady|Additional Plus-One)/.test(g.name) && set.add(g.name));
    return Array.from(set).sort(App.cmp);
  };
  App.peopleDatalist = () => `<datalist id="peopleList">${App.peopleList().map((p) => `<option value="${App.esc(p)}">`).join('')}</datalist>`;

  /* ---------- downloads, CSV, print ---------- */
  App.download = (name, content, mime) => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };
  App.csvCell = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s) && isNaN(Number(s))) s = "'" + s; // neutralize spreadsheet formulas
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  App.toCSV = (rows) => rows.map((r) => r.map(App.csvCell).join(',')).join('\r\n');
  App.downloadCSV = (name, rows) => App.download(name, '\ufeff' + App.toCSV(rows), 'text/csv;charset=utf-8');
  App.stamp = () => App.today();

  App.print = (title, bodyHTML, cls) => {
    let area = document.getElementById('printArea');
    if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.appendChild(area); }
    const e = App.state.event;
    area.innerHTML = `<div class="print-doc ${cls || ''}"><h1>${App.esc(title)}</h1><p class="print-sub">${App.esc(e.honoree)}\u2019s ${App.esc(e.occasion)} \u2022 ${App.esc(App.fmtDate(e.date, 'long'))} \u2022 Printed ${App.esc(App.fmtDate(App.today()))}</p>${bodyHTML}</div>`;
    document.body.classList.add('printing'); document.documentElement.classList.add('printing');
    const done = () => { document.body.classList.remove('printing'); document.documentElement.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => { window.print(); setTimeout(done, 30000); }, 50);
  };
  App.printTable = (headers, rows) => `<table class="print-table"><thead><tr>${headers.map((h) => `<th>${App.esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c == null ? '' : c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  /* ---------- global event delegation ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    const fn = App.actions[el.dataset.action];
    if (!fn) { console.warn('Unknown action', el.dataset.action); return; }
    if (el.tagName === 'A' && !el.hasAttribute('download') && !el.target) e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('th[data-action]')) { e.preventDefault(); e.target.click(); }
  });
  const readEl = (el) => {
    if (el.type === 'checkbox') return el.checked;
    const t = el.dataset.t;
    if (t === 'num') return App.num(el.value);
    if (t === 'numnull') return App.isBlank(el.value) ? null : App.num(el.value);
    return el.value;
  };
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.dataset) return;
    if (el.dataset.ui) {
      if (el.matches('input[type=search],input[type=text]')) return; // handled by input event
      App.setPath(App.ui, el.dataset.ui, el.type === 'checkbox' ? el.checked : el.value);
      App.scheduleRefresh();
      return;
    }
    if (el.dataset.coll) {
      const item = App.findItem(el.dataset.coll, el.dataset.id);
      if (!item) return;
      const f = el.dataset.f, old = item[f];
      item[f] = readEl(el);
      const h = App.hooks[el.dataset.coll];
      if (h) h(item, f, old);
    } else if (el.dataset.path) {
      const old = App.getPath(App.state, el.dataset.path);
      App.setPath(App.state, el.dataset.path, readEl(el));
      const h = App.hooks['path:' + el.dataset.path];
      if (h) h(old);
    } else return;
    App.commit();
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset && el.dataset.ui && el.matches('input[type=search],input[type=text]')) {
      App.setPath(App.ui, el.dataset.ui, el.value);
      App.scheduleRefresh();
    }
  });
  App.actions.sortBy = (el) => {
    const p = el.dataset.uiPath, key = el.dataset.key;
    const cur = App.uiVal(p);
    App.setPath(App.ui, p, { key, dir: cur && cur.key === key && cur.dir === 'asc' ? 'desc' : 'asc' });
    App.refresh();
  };

  /* ---------- router & chrome ---------- */
  App.go = (id) => {
    if (!App.sections[id]) id = 'dashboard';
    App.current = id;
    if (location.hash !== '#/' + id) history.replaceState(null, '', '#/' + id);
    document.body.classList.remove('nav-open');
    App.refresh();
    window.scrollTo(0, 0);
    const main = document.getElementById('main');
    if (main) main.focus({ preventScroll: true });
  };
  App.actions.go = (el) => App.go(el.dataset.go);

  App.countdown = () => {
    const start = App.eventStart(), end = App.eventEnd(), now = new Date();
    if (!start) return { state: 'none' };
    const ms = start - now;
    if (ms > 0) {
      const mins = Math.floor(ms / 60000);
      return { state: 'future', days: Math.floor(mins / 1440), hours: Math.floor((mins % 1440) / 60), minutes: mins % 60 };
    }
    if (end && now < end) return { state: 'live' };
    return { state: 'past' };
  };
  App.countdownHTML = (big) => {
    const c = App.countdown();
    if (c.state === 'none') return '<span class="muted">Set the event date</span>';
    if (c.state === 'live') return '<span class="cd-live">The celebration is underway</span>';
    if (c.state === 'past') return '<span class="cd-live">The celebration has taken place</span>';
    const u = (n, l) => `<div class="cd-unit"><b>${n}</b><span>${l}${n === 1 ? '' : 's'}</span></div>`;
    return `<div class="cd ${big ? 'big' : ''}">${u(c.days, 'day')}${u(c.hours, 'hour')}${u(c.minutes, 'minute')}</div>`;
  };
  App.tickCountdown = () => {
    document.querySelectorAll('[data-countdown]').forEach((el) => { el.innerHTML = App.countdownHTML(el.dataset.countdown === 'big'); });
    const chip = document.getElementById('hdrCount');
    if (chip) {
      const c = App.countdown();
      chip.textContent = c.state === 'future' ? `${c.days}d ${c.hours}h ${c.minutes}m to go` : c.state === 'live' ? 'Happening now' : c.state === 'past' ? 'Event complete' : '';
    }
  };

  App.renderChrome = () => {
    const nav = document.getElementById('navList');
    if (nav) {
      const groups = {};
      App.nav.forEach((n) => { (groups[n.group] = groups[n.group] || []).push(n); });
      nav.innerHTML = Object.keys(groups).map((g) => `<div class="nav-group"><div class="nav-title">${App.esc(g)}</div>${groups[g].map((n) => {
        const b = n.badge ? n.badge() : '';
        return `<a href="#/${n.id}" data-action="go" data-go="${n.id}" class="nav-link ${App.current === n.id ? 'active' : ''}" ${App.current === n.id ? 'aria-current="page"' : ''}><span>${App.esc(n.label)}</span>${b ? `<em class="nav-badge ${b.kind || ''}">${App.esc(b.text)}</em>` : ''}</a>`;
      }).join('')}</div>`).join('');
    }
    const e = App.state.event;
    const t = document.getElementById('hdrTitle');
    if (t) t.textContent = `${e.honoree}\u2019s ${e.occasion} Celebration`;
    const tg = document.getElementById('hdrTag');
    if (tg) tg.textContent = e.tagline;
    document.title = t ? t.textContent : document.title;
    App.tickCountdown();
    const w = document.getElementById('storageWarn');
    if (w) w.hidden = !App.memoryOnly;
  };

  App.registerSection = (id, label, group, mod, badge) => {
    App.sections[id] = mod;
    App.nav.push({ id, label, group, badge });
  };

  App.init = async () => {
    App.state = App.load();
    // Banner photo loads in the background so a slow or blocked IndexedDB can never stop the app from starting.
    App.bannerPhotoData = null;
    App.idb.get('bannerPhoto').then((data) => {
      if (data && !App.bannerPhotoData) { App.bannerPhotoData = data; if (App.current === 'banner') App.refresh(); }
    }).catch(() => null);
    const m = /^#\/(\w+)/.exec(location.hash);
    App.current = m && App.sections[m[1]] ? m[1] : 'dashboard';
    App.refresh();
    setInterval(App.tickCountdown, 15000);
    window.addEventListener('hashchange', () => {
      const mm = /^#\/(\w+)/.exec(location.hash);
      if (mm && App.sections[mm[1]] && mm[1] !== App.current) App.go(mm[1]);
    });
    window.addEventListener('storage', (ev) => { if (ev.key === App.STORAGE_KEY) { App.state = App.load(); App.refresh(); } });
    App.ready = true;
    document.dispatchEvent(new Event('app-ready'));
  };
  App.actions.toggleNav = () => document.body.classList.toggle('nav-open');

  /* Print / Save as PDF: every page can be printed. Pages with a purpose-built printout use it;
     all others print the page itself in a clean, light layout (the print-page styles). */
  const PRINT_ACTIONS = { guests: 'printGuests', budget: 'printBudget', tasks: 'printTasks', timeline: 'printTimeline', seating: 'printSeating', venues: 'printVenues', vendors: 'printVendors', supplies: 'printSupplies', food: 'printFood', banner: 'printBanner' };
  App.actions.printPage = () => {
    const a = PRINT_ACTIONS[App.current];
    if (a && App.actions[a]) App.actions[a](); else window.print();
  };
  // Any print route (this button, Ctrl+P, the browser menu) gets the clean layout.
  window.addEventListener('beforeprint', () => { if (!document.body.classList.contains('printing')) { document.body.classList.add('print-page'); document.documentElement.classList.add('print-page'); } });
  window.addEventListener('afterprint', () => { document.body.classList.remove('print-page'); document.documentElement.classList.remove('print-page'); });
})();
