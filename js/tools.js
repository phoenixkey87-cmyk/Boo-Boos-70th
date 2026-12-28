/* Data: backup, restore, exports, printing, reset */
(function () {
  'use strict';
  const App = window.App, E = App.esc;
  App.ui.data = { includePhoto: true };

  App.makeBackup = (includePhoto) => ({
    app: 'bb70-planner', version: 1, exported: new Date().toISOString(),
    state: App.state, bannerPhoto: includePhoto ? (App.bannerPhotoData || null) : null
  });
  App.validateBackup = (obj) => {
    if (!obj || obj.app !== 'bb70-planner') return 'This file is not a backup from this planner.';
    const s = obj.state;
    if (!s || typeof s !== 'object') return 'The backup has no planning data.';
    for (const k of ['guests', 'budget', 'tasks', 'timeline', 'supplies']) if (!Array.isArray(s[k])) return `The backup is missing the "${k}" list.`;
    if (!s.event || typeof s.event !== 'object') return 'The backup is missing the event details.';
    return '';
  };
  App.restoreBackup = async (obj) => {
    const err = App.validateBackup(obj);
    if (err) throw new Error(err);
    App.state = App.migrate(obj.state);
    if (obj.bannerPhoto) { App.bannerPhotoData = obj.bannerPhoto; await App.idb.set('bannerPhoto', obj.bannerPhoto); }
    App.save();
  };

  function storageInfo() {
    let bytes = 0;
    try { bytes = (localStorage.getItem(App.STORAGE_KEY) || '').length * 2; } catch (e) { /* ignore */ }
    return bytes < 1024 ? bytes + ' bytes' : (bytes / 1024).toFixed(1) + ' KB';
  }

  function render() {
    const s = App.state, lb = s.settings.lastBackup;
    const btn = (action, label, cls) => `<button class="btn ${cls || 'ghost'}" data-action="${action}">${label}</button>`;
    return `${App.sectionHead('Data, backup &amp; printing', 'Everything is saved automatically in this browser. Download a backup regularly, and before switching devices or clearing browser data.')}
    <div class="two-col">
      <section class="card"><h3>Backup &amp; restore (JSON)</h3>
        <p>Last backup: <b>${lb ? E(new Date(lb).toLocaleString()) : 'never'}</b> &bull; Saved data size: ${E(storageInfo())}</p>
        <label class="chk"><input type="checkbox" data-ui="data.includePhoto" ${App.ui.data.includePhoto ? 'checked' : ''}><span>Include the banner photograph in the backup (larger file)</span></label>
        <div class="btn-row">${btn('downloadBackup', 'Download backup', 'gold')}<label class="btn ghost file-btn" for="restoreFile">Restore from backup\u2026</label><input type="file" id="restoreFile" accept="application/json,.json" class="sr-only"></div>
        <p class="notice">Backups contain private guest and surprise details. Store them somewhere private and never post them online.</p></section>
      <section class="card"><h3>CSV exports</h3>
        <p class="muted">Open in Excel, Numbers or Google Sheets.</p>
        <div class="btn-row">${btn('csvGuests', 'Guest list')}${btn('csvExpenses', 'Expenses &amp; contributions')}${btn('csvTasks', 'Tasks')}</div></section>
    </div>
    <section class="card"><h3>Printer-friendly versions</h3>
      <p class="muted">Print pages use a light, ink-saving layout. Choose \u201cSave as PDF\u201d in the print dialog to create a PDF.</p>
      <div class="btn-row">${btn('printTimeline', 'Event-day timeline')}${btn('printStations', 'Setup &amp; cleanup checklists')}${btn('printGuests', 'Guest list')}${btn('printBudget', 'Budget')}${btn('printTasks', 'Task list')}${btn('printSeating', 'Seating chart')}${btn('printSupplies', 'Supplies checklist')}${btn('printFood', 'Food plan')}</div></section>
    <section class="card"><h3>Private planning view vs. guest invitation view</h3>
      <p>This planner is the <b>private view</b>. The <b>guest view</b> contains only the invitation: names, date, time, theme, BYOB note and RSVP contact. The venue address appears only after you mark the venue as confirmed.</p>
      <div class="btn-row">${btn('openGuestView', 'Open guest invitation view', 'gold')}${btn('downloadInvitation', 'Download invitation file')}</div>
      <p class="muted small">Do not publish this planner or its backups on a public website. Share only the downloaded invitation file or a screenshot of it.</p></section>
    <section class="card danger-zone"><h3>Reset</h3>
      <div class="btn-row">${btn('reimportGuests', 'Restore original guest list (73 + honoree)')}${btn('resetAll', 'Erase everything and start over', 'danger')}</div>
      <p class="muted small">Restoring the guest list replaces all guest rows, RSVPs and table assignments. Download a backup first.</p></section>`;
  }

  App.actions.downloadBackup = () => {
    App.state.settings.lastBackup = new Date().toISOString();
    App.save();
    const data = App.makeBackup(App.ui.data.includePhoto);
    App.download(`boo-boo-70th-backup-${App.stamp()}.json`, JSON.stringify(data, null, 2), 'application/json');
    App.toast('Backup downloaded. Keep it somewhere private.');
    App.refresh();
  };
  document.addEventListener('change', async (e) => {
    if (e.target.id !== 'restoreFile') return;
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      const err = App.validateBackup(obj);
      if (err) { App.toast(err, 'error'); return; }
      if (!App.confirm(`Restore this backup (exported ${new Date(obj.exported).toLocaleString()})? It will replace everything currently in this browser.`)) return;
      await App.restoreBackup(obj);
      App.toast('Backup restored.');
      App.refresh();
    } catch (x) { App.toast('That file could not be read as a backup.', 'error'); }
  });
  App.actions.reimportGuests = () => {
    if (!App.confirm('Replace the whole guest list with the original 73 entries plus Boo Boo? RSVPs, phone numbers and table assignments will be lost.')) return;
    App.state.guests = App.seedGuests();
    App.commitNow(); App.toast('Original guest list restored.');
  };
  App.actions.resetAll = async () => {
    if (!App.confirm('Erase ALL planning data in this browser and start over? This cannot be undone. Download a backup first if unsure.')) return;
    const typed = window.prompt('Type RESET to confirm.');
    if (typed !== 'RESET') { App.toast('Reset cancelled.'); return; }
    try { localStorage.removeItem(App.STORAGE_KEY); } catch (e) { /* ignore */ }
    await App.idb.del('bannerPhoto'); App.bannerPhotoData = null;
    App.state = App.defaults(); App.save(); App.refresh(); App.toast('All data reset.');
  };

  App.registerSection('data', 'Data & printing', 'Tools', { render }, null);
})();
