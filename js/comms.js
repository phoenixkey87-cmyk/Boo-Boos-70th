/* Invitations, guest-facing view and message templates */
(function () {
  'use strict';
  const App = window.App, E = App.esc;
  App.ui.comms = { tpl: 'invitation' };

  /* The ONLY data the invitation uses. Nothing private (guests, budget, tasks, plans) is read here. */
  App.publicInvitationData = () => {
    const e = App.state.event, inv = App.state.invitation, s = App.state.surprise;
    const venueOk = e.venueConfirmed && e.venueName && e.venueName.trim().toUpperCase() !== 'TBD';
    return {
      honoree: e.honoree, tagline: e.tagline, headline: inv.headline, message: inv.message,
      dateLong: App.fmtDate(e.date, 'long'), start: App.fmtTime(e.partyStart), end: App.fmtTime(e.partyEnd),
      arriveBy: App.fmtTime(s.guestDeadline), theme: e.theme, alcohol: e.alcohol,
      venueName: venueOk ? e.venueName : '', venueAddress: venueOk ? e.venueAddress : '',
      rsvpBy: inv.rsvpBy ? App.fmtDate(inv.rsvpBy, 'long') : '', rsvpContact: inv.rsvpContact, rsvpPhone: inv.rsvpPhone,
      dressNote: inv.dressNote, extra: inv.extra
    };
  };

  App.buildInvitationHTML = () => {
    const d = App.publicInvitationData();
    const row = (label, value) => (value ? `<div class="row"><span class="k">${E(label)}</span><span class="v">${value}</span></div>` : '');
    const where = d.venueName ? `${E(d.venueName)}${d.venueAddress ? '<br>' + E(d.venueAddress) : ''}` : 'Location to be announced';
    const rsvp = [d.rsvpContact, d.rsvpPhone].filter(Boolean).map(E).join(' &bull; ');
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${E(d.honoree)}\u2019s 70th Birthday Celebration</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Playfair+Display:wght@500;700&family=Lato:wght@300;400;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}html,body{margin:0}
body{background:#070707;color:#e9e6dc;font-family:'Lato',system-ui,sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.card{position:relative;max-width:620px;width:100%;background:radial-gradient(120% 80% at 50% 0%,#1a1a1a 0%,#0b0b0b 70%);border:1px solid #b8962e;padding:46px 36px;text-align:center;box-shadow:0 0 0 6px #070707,0 0 0 7px #8a8a8a}
.card:before{content:"";position:absolute;inset:10px;border:1px solid rgba(212,175,55,.45);pointer-events:none}
.orn{color:#d4af37;letter-spacing:.6em;font-size:14px}
.kick{letter-spacing:.35em;text-transform:uppercase;font-size:12px;color:#c9ccd1;margin:18px 0 6px}
h1{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:clamp(34px,8vw,54px);margin:6px 0;color:#d4af37;background:linear-gradient(180deg,#f7e08a,#d4af37 55%,#9c7a1d);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.seven{font-family:'Cormorant Garamond',Georgia,serif;font-size:22px;color:#d9dce1;margin:2px 0 18px;font-style:italic}
.tag{font-family:'Cormorant Garamond',Georgia,serif;font-size:20px;letter-spacing:.06em;color:#cfd2d8;margin:0 0 22px}
.msg{font-size:16px;line-height:1.6;margin:0 auto 22px;max-width:46ch;color:#e9e6dc}
.rule{height:1px;background:linear-gradient(90deg,transparent,#d4af37,transparent);margin:20px auto;width:70%}
.rows{text-align:left;max-width:440px;margin:0 auto}
.row{display:flex;gap:16px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.08)}
.row .k{flex:0 0 112px;text-transform:uppercase;letter-spacing:.14em;font-size:11px;color:#b9bcc2;padding-top:3px}
.row .v{flex:1;font-size:16px}
.note{margin:22px auto 0;max-width:46ch;font-size:14px;color:#c4c7cc;line-height:1.55}
.shh{margin-top:26px;display:inline-block;border:1px solid #b8962e;color:#d4af37;padding:9px 18px;letter-spacing:.2em;text-transform:uppercase;font-size:12px}
@media print{body{padding:0;background:#070707}.card{box-shadow:none}}
</style></head><body><main class="card">
<div class="orn" aria-hidden="true">\u2726 \u25C6 \u2726</div>
<div class="kick">${E(d.headline || 'You are invited')}</div>
<h1>${E(d.honoree)}\u2019s 70th Birthday</h1>
<div class="seven">Celebration</div>
<p class="tag">${E(d.tagline)}</p>
<p class="msg">${E(d.message)}</p>
<div class="rule"></div>
<div class="rows">
${row('Date', E(d.dateLong))}
${row('Party', E(d.start) + ' \u2013 ' + E(d.end))}
${row('Please arrive by', E(d.arriveBy))}
${row('Location', where)}
${row('Theme', E(d.theme))}
${row('Attire', E(d.dressNote))}
${row('RSVP by', E(d.rsvpBy))}
${row('RSVP to', rsvp)}
</div>
${d.extra ? `<p class="note">${E(d.extra)}</p>` : ''}
<div class="shh">Shhh. It\u2019s a surprise</div>
<p class="note">Please do not post about the party, tag ${E(d.honoree)}, or mention it to her.</p>
</main></body></html>`;
  };

  App.copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall back */ }
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  };

  function render() {
    const s = App.state, inv = s.invitation, key = App.ui.comms.tpl, tpl = s.templates[key] || s.templates.invitation;
    const venueNote = s.event.venueConfirmed && s.event.venueName !== 'TBD' ? `The confirmed venue (${E(s.event.venueName)}) is shown.` : 'The venue is not confirmed, so no address is shown.';
    const filled = App.fillTemplate(tpl.text);
    return `${App.sectionHead('Invitations &amp; messages', 'A themed invitation plus editable, copyable message templates. Fill-in tokens like {{date}} update from your event details.',
      `<button class="btn gold" data-action="openGuestView">Guest invitation view</button><button class="btn ghost" data-action="downloadInvitation">Download invitation file</button><button class="btn ghost" data-action="printInvitation">Print invitation</button>`)}
    <div class="two-col">
      <section class="card"><h3>Invitation details (guest-facing)</h3>
        <div class="form-grid">
          <div class="field"><label>Heading</label>${App.pinp('invitation.headline', inv.headline, { label: 'Heading' })}</div>
          <div class="field"><label>RSVP by</label>${App.pinp('invitation.rsvpBy', inv.rsvpBy, { type: 'date', label: 'RSVP by date' })}</div>
          <div class="field"><label>RSVP contact name</label>${App.pinp('invitation.rsvpContact', inv.rsvpContact, { ph: 'Name', label: 'RSVP contact' })}</div>
          <div class="field"><label>RSVP phone or email</label>${App.pinp('invitation.rsvpPhone', inv.rsvpPhone, { ph: 'Phone or email', label: 'RSVP phone' })}</div>
          <div class="field full"><label>Welcome message</label>${App.ptxt('invitation.message', inv.message, { rows: 3, label: 'Message' })}</div>
          <div class="field full"><label>Attire note</label>${App.pinp('invitation.dressNote', inv.dressNote, { label: 'Attire note' })}</div>
          <div class="field full"><label>Extra note (food, BYOB, etc.)</label>${App.pinp('invitation.extra', inv.extra, { label: 'Extra note' })}</div>
        </div>
        <p class="muted small">${venueNote} Guest arrival time comes from the Surprise plan. The invitation never includes the guest list, budget, tasks or surprise plan.</p>
      </section>
      <section class="card"><h3>Preview</h3><iframe class="inv-frame" title="Invitation preview" sandbox="" srcdoc="${E(App.buildInvitationHTML())}"></iframe></section>
    </div>
    <h3 class="grp">Message templates</h3>
    <div class="pills">${App.TEMPLATE_ORDER.map((k) => `<button class="pill ${k === key ? 'on' : ''}" data-action="pickTemplate" data-key="${k}">${E((s.templates[k] || {}).title || k)}</button>`).join('')}</div>
    <div class="two-col">
      <section class="card"><h3>${E(tpl.title)} <span class="muted small">editable</span></h3>
        ${App.ptxt('templates.' + key + '.text', tpl.text, { rows: 18, cls: 'mono', label: 'Template text' })}
        <div class="btn-row"><button class="btn ghost sm" data-action="resetTemplate">Reset to original</button></div>
        <p class="muted small">Tokens: {{honoree}} {{date}} {{partyTime}} {{arriveBy}} {{honoreeArrival}} {{venue}} {{theme}} {{alcohol}} {{rsvpBy}} {{rsvpContact}} {{planner}} {{setupTime}} {{breakdownTime}} {{departureTime}}</p></section>
      <section class="card"><h3>Ready to send</h3><pre class="tpl-preview" id="tplPreview">${E(filled)}</pre>
        <div class="btn-row"><button class="btn gold" data-action="copyTemplate">Copy message</button><a class="btn ghost" data-action="emailTemplate" href="#" role="button">Open in email</a></div>
        ${/\[(Your name|RSVP contact|RSVP date|arrival time)\]/.test(filled) ? '<p class="notice">Some details are still placeholders in brackets. Fill them in on the Dashboard (your name) or in the invitation details.</p>' : ''}</section>
    </div>`;
  }

  App.actions.pickTemplate = (el) => { App.ui.comms.tpl = el.dataset.key; App.refresh(); };
  App.actions.resetTemplate = () => {
    const k = App.ui.comms.tpl;
    if (!App.confirm('Reset this template to its original text? Your edits will be lost.')) return;
    App.state.templates[k] = App.defaultTemplates()[k]; App.commitNow();
  };
  App.actions.copyTemplate = async () => {
    const t = App.state.templates[App.ui.comms.tpl];
    const ok = await App.copyText(App.fillTemplate(t.text));
    App.toast(ok ? 'Message copied to the clipboard.' : 'Copy failed. Select the text and copy it manually.', ok ? '' : 'error');
  };
  App.actions.emailTemplate = (el) => {
    const t = App.state.templates[App.ui.comms.tpl];
    window.location.href = 'mailto:?subject=' + encodeURIComponent(t.title + ' - ' + App.state.event.honoree + "'s 70th") + '&body=' + encodeURIComponent(App.fillTemplate(t.text));
  };

  App.actions.openGuestView = () => {
    const m = App.modal({
      title: 'Guest invitation view (no private information)', wide: true, noFocus: true,
      html: `<p class="muted small">This is exactly what guests see. It contains only the invitation details above.</p><iframe class="inv-frame big" id="guestFrame" title="Guest invitation" sandbox="allow-same-origin allow-modals" srcdoc="${E(App.buildInvitationHTML())}"></iframe>`,
      footer: '<button type="button" class="btn ghost" data-modal-close>Close</button><button type="button" class="btn ghost" data-gv="print">Print</button><button type="button" class="btn gold" data-gv="download">Download file</button>'
    });
    m.el.querySelector('[data-gv=print]').addEventListener('click', () => { const f = m.el.querySelector('#guestFrame'); f.contentWindow.focus(); f.contentWindow.print(); });
    m.el.querySelector('[data-gv=download]').addEventListener('click', App.actions.downloadInvitation);
  };
  App.actions.downloadInvitation = () => {
    App.download('boo-boo-70th-invitation.html', App.buildInvitationHTML(), 'text/html');
    App.toast('Invitation file downloaded. It contains only the public invitation details.');
  };
  App.actions.printInvitation = () => {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.setAttribute('sandbox', 'allow-same-origin allow-modals');
    f.srcdoc = App.buildInvitationHTML();
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { App.toast('Printing is blocked. Use Download invitation file, then print it.', 'error'); } setTimeout(() => f.remove(), 2000); };
    document.body.appendChild(f);
  };

  App.registerSection('comms', 'Invitations & messages', 'Create', { render }, null);
})();
