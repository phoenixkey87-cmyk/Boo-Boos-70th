/* Confidential surprise coordination */
(function () {
  'use strict';
  const App = window.App, E = App.esc;
  App.ui.surprise = { hide: false };

  function render() {
    const s = App.state, sp = s.surprise, hide = App.ui.surprise.hide;
    const arrive = s.timeline.find((t) => /honoree arrives/i.test(t.title));
    const mismatch = arrive && sp.estArrival && arrive.start !== sp.estArrival;
    const done = sp.reminders.filter((r) => r.done).length;
    return `${App.sectionHead('Surprise coordination', 'Confidential. Keep this screen away from Boo Boo and anyone who might mention it to her.',
      `<button class="btn ghost" data-action="togglePrivacy">${hide ? 'Show details' : 'Privacy screen'}</button>`)}
    <section class="card secret-banner"><span class="badge gold">CONFIDENTIAL</span> This page is never included in the guest invitation view or the shareable invitation file. A JSON backup does include it, so keep backup files private.</section>
    <div class="${hide ? 'blurred' : ''}" ${hide ? 'aria-hidden="true"' : ''}>
    ${App.peopleDatalist()}
    <section class="card"><h3>The plan</h3>
      <div class="form-grid">
        <div class="field"><label>Person responsible for transporting Boo Boo</label>${App.pinp('surprise.transporter', sp.transporter, { list: 'peopleList', ph: 'Assign someone she trusts', label: 'Transporter' })}</div>
        <div class="field"><label>Designated lookout</label>${App.pinp('surprise.lookout', sp.lookout, { list: 'peopleList', ph: 'Someone stationed at the entrance', label: 'Lookout' })}</div>
        <div class="field"><label>Estimated honoree arrival time</label>${App.pinp('surprise.estArrival', sp.estArrival, { type: 'time', label: 'Estimated arrival' })}${mismatch ? `<small class="hint warn-t">The timeline shows ${E(App.fmtTime(arrive.start))} for her arrival. Update one of them so they match.</small>` : ''}</div>
        <div class="field"><label>Guest arrival deadline</label>${App.pinp('surprise.guestDeadline', sp.guestDeadline, { type: 'time', label: 'Guest arrival deadline' })}<small class="hint">Shown to guests in the invitation as \u201cPlease arrive by\u201d.</small></div>
        <div class="field full"><label>Cover story</label>${App.ptxt('surprise.coverStory', sp.coverStory, { rows: 3, ph: 'What will Boo Boo be told? Keep it believable and simple.', label: 'Cover story' })}</div>
        <div class="field full"><label>Communication plan</label>${App.ptxt('surprise.comms', sp.comms, { rows: 4, label: 'Communication plan' })}</div>
        <div class="field full"><label>Surprise reveal signal</label>${App.ptxt('surprise.signal', sp.signal, { rows: 3, label: 'Reveal signal' })}</div>
        <div class="field full"><label>Backup plan if Boo Boo arrives early</label>${App.ptxt('surprise.backup', sp.backup, { rows: 4, label: 'Backup plan' })}</div>
        <div class="field full"><label>Private notes</label>${App.ptxt('surprise.notes', sp.notes, { rows: 3, label: 'Private notes' })}</div>
      </div>
    </section>
    <section class="card"><div class="card-head"><h3>Reminders for guests <span class="muted small">${done}/${sp.reminders.length} included in your messages</span></h3><button class="btn gold sm" data-action="addReminder">+ Add reminder</button></div>
      <p class="muted small">Check each one once it has been included in the invitation or final instructions.</p>
      <ul class="checklist">${sp.reminders.map((r) => `<li class="ci">${App.chk('reminders', r.id, 'done', r.done, '')}${App.inp('reminders', r.id, 'text', r.text, { label: 'Reminder' })}<button class="icon-btn" data-action="delReminder" data-id="${r.id}" aria-label="Remove reminder">&times;</button></li>`).join('')}</ul>
      <div class="notice"><b>Remind every guest:</b> do not post publicly, do not tag Boo Boo, and do not discuss the party with her before the event. Use the Messages page to send the final guest instructions.</div>
    </section>
    <section class="card"><h3>Cover story ideas</h3><ul class="plain"><li>A family dinner at a restaurant, with a short stop on the way.</li><li>A church or community event she has been asked to attend.</li><li>Picking something up, such as a gift for someone else, from the venue.</li></ul>
      <p class="muted small">Pick one that fits her routine. Use the same story with everyone who talks to her.</p></section>
    </div>`;
  }

  App.actions.togglePrivacy = () => { App.ui.surprise.hide = !App.ui.surprise.hide; App.refresh(); };
  App.actions.addReminder = () => App.openForm({
    title: 'Add reminder', coll: 'reminders', prefix: 'rm',
    fields: [{ k: 'text', label: 'Reminder', required: true, full: true }], defaults: { text: '', done: false }
  });
  App.actions.delReminder = (el) => { App.removeItem('reminders', el.dataset.id); App.commitNow(); };

  App.registerSection('surprise', 'Surprise plan', 'Planning', { render }, () => (App.state.surprise.transporter ? null : { text: '!', kind: 'warn' }));
})();
