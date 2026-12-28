/* Dashboard */
(function () {
  'use strict';
  const App = window.App, E = App.esc;

  const eventFields = [
    { k: 'honoree', label: 'Honoree', required: true },
    { k: 'occasion', label: 'Occasion' },
    { k: 'date', label: 'Event date', type: 'date', required: true },
    { k: 'partyStart', label: 'Party start', type: 'time' },
    { k: 'partyEnd', label: 'Party end', type: 'time' },
    { k: 'setup', label: 'Setup time', type: 'time' },
    { k: 'breakdown', label: 'Breakdown time', type: 'time' },
    { k: 'departure', label: 'Mandatory venue departure', type: 'time' },
    { k: 'estimatedAttendance', label: 'Estimated attendance (including honoree)', type: 'number', min: 0 },
    { k: 'venueName', label: 'Venue name', hint: 'Leave as TBD until booked.' },
    { k: 'venueAddress', label: 'Venue address', full: true },
    { k: 'venueConfirmed', label: 'Venue is confirmed (allows the name and address to appear in invitations)', type: 'checkbox', full: true },
    { k: 'theme', label: 'Theme' },
    { k: 'alcohol', label: 'Alcohol policy' },
    { k: 'type', label: 'Event type' },
    { k: 'planner', label: 'Your name (used as the sender in messages)' },
    { k: 'tagline', label: 'Celebration tagline', full: true },
    { k: 'countdownLabel', label: 'Countdown caption', full: true }
  ];

  const metric = (label, value, sub, o) => {
    o = o || {};
    return `<${o.go ? 'a href="#/' + o.go + '" data-action="go" data-go="' + o.go + '"' : 'div'} class="metric ${o.cls || ''}">
      <div class="m-label">${label}${o.tag ? ` <span class="tag ${o.tag.toLowerCase()}">${E(o.tag)}</span>` : ''}</div>
      <div class="m-value">${value}</div>${sub ? `<div class="m-sub">${sub}</div>` : ''}</${o.go ? 'a' : 'div'}>`;
  };

  function render() {
    const s = App.state, e = s.event, d = App.Calc.dashboard(), g = d.guests, b = d.budget, t = d.tasks, c = b.contrib;
    const daysTxt = d.days == null ? '\u2014' : d.days < 0 ? 'Past' : String(d.days);
    const remKind = b.remaining < 0 ? 'bad' : b.remaining < b.max * 0.1 ? 'warn' : '';
    const dl = d.deadlines;
    const dlRows = dl.overdue.slice(-5).map((x) => ({ x, over: true })).concat(dl.upcoming.slice(0, 8).map((x) => ({ x, over: false })));
    const alerts = d.alerts;
    return `
    <section class="hero">
      <div class="hero-orn" aria-hidden="true">\u2726 \u25C6 \u2726</div>
      <h1>${E(e.honoree)}\u2019s Surprise 70th Birthday Celebration</h1>
      <p class="tagline">${E(e.tagline)}</p>
      <p class="hero-meta">${E(App.fmtDate(e.date, 'long'))} &bull; ${E(App.fmtTime(e.partyStart))} \u2013 ${E(App.fmtTime(e.partyEnd))} &bull; Venue: ${E(e.venueConfirmed ? e.venueName : 'TBD')}</p>
      <div class="hero-count"><div data-countdown="big">${App.countdownHTML(true)}</div><p class="muted small">${E(e.countdownLabel)}</p>
      <button class="btn ghost sm" data-action="editCountdown">Edit date &amp; time</button></div>
    </section>

    ${alerts.length ? `<section class="card alert-card"><h3>Needs attention</h3><ul class="alerts">${alerts.map((a) => `<li class="al ${a.kind}"><a href="#/${a.go}" data-action="go" data-go="${a.go}">${E(a.text)}</a></li>`).join('')}</ul></section>` : '<section class="card"><p class="ok-line">Nothing needs attention right now.</p></section>'}

    <h3 class="grp">Guests</h3>
    <div class="metrics">
      ${metric('Days until event', daysTxt, d.days != null && d.days >= 0 ? E(App.fmtDate(e.date)) : 'Event date has passed', { go: null })}
      ${metric('Total invited guests', g.heads, `Headcount incl. honoree &bull; ${g.nonHonoree} list entries`, { go: 'guests', tag: 'Count' })}
      ${metric('Confirmed guests', g.confirmed, `Includes the honoree`, { go: 'guests', tag: 'Confirmed', cls: 'good' })}
      ${metric('Pending RSVPs', g.pending, `Expected attendance: ${g.expected}`, { go: 'guests', cls: g.pending ? 'warn' : '' })}
      ${metric('Declined invitations', g.declined, `${g.invitedSent} of ${g.nonHonoree} invitations sent`, { go: 'guests' })}
    </div>

    <h3 class="grp">Money <span class="muted small">Labels show whether each number is an estimate, an actual cost, pledged or received.</span></h3>
    <div class="metrics">
      ${metric('Estimated event cost', App.money(b.estimated), `Approved maximum ${App.money(b.max)}`, { go: 'budget', tag: 'Estimated' })}
      ${metric('Actual event cost', App.money(b.actual), `${b.actualRows} categor${b.actualRows === 1 ? 'y' : 'ies'} with actuals`, { go: 'budget', tag: 'Actual' })}
      ${metric('Pledged contributions', App.money(c.moneyPledged), `Not yet received`, { go: 'budget', tag: 'Pledged' })}
      ${metric('Received contributions', App.money(c.moneyReceived), `Money confirmed in hand`, { go: 'budget', tag: 'Received', cls: c.moneyReceived ? 'good' : '' })}
      ${metric('Outstanding expenses', App.money(b.outstanding), `Cost minus paid; uses estimates where no actual is entered`, { go: 'budget', tag: 'Unpaid' })}
      ${metric('Remaining budget', App.money(b.remaining), `Maximum minus projected cost (${b.usedPct}% used)`, { go: 'budget', cls: remKind })}
    </div>

    <h3 class="grp">Planning progress</h3>
    <div class="metrics">
      ${metric('Completed tasks', `${t.done}<small> / ${t.total}</small>`, `${t.pct}% done &bull; ${t.highOpen} high priority open`, { go: 'tasks' })}
      ${metric('Overdue tasks', t.overdueCount, t.overdueCount ? 'Needs action' : 'On track', { go: 'tasks', cls: t.overdueCount ? 'bad' : 'good' })}
      ${metric('Venue booking status', `<span class="m-text">${E(d.venue.label)}</span>`, 'See the venue comparison', { go: 'venues', cls: d.venue.kind })}
      ${metric('Overall planning completion', d.completion.pct + '%', `<div class="bar"><i style="width:${d.completion.pct}%"></i></div>`, { cls: 'ring' })}
    </div>

    <div class="two-col">
      <section class="card">
        <h3>Upcoming deadlines <span class="muted small">next 14 days, plus recent overdue</span></h3>
        ${dlRows.length ? `<ul class="dl-list">${dlRows.map(({ x, over }) => `<li class="${over ? 'over' : ''}"><span class="dl-date">${E(App.fmtDate(x.date, 'short'))}</span><span class="dl-text"><a href="#/${x.go}" data-action="go" data-go="${x.go}">${E(x.text)}</a>${x.owner ? ` <em>${E(x.owner)}</em>` : ''}</span>${App.badge(over ? 'Overdue' : x.kind, over ? 'bad' : '')}</li>`).join('')}</ul>` : '<p class="muted">No deadlines in the next 14 days.</p>'}
      </section>
      <section class="card">
        <h3>How completion is calculated</h3>
        <ul class="parts">${d.completion.parts.map((p) => `<li><span>${E(p.k)} <small>(weight ${p.w})</small></span><div class="bar sm"><i style="width:${p.pct}%"></i></div><b>${p.pct}%</b></li>`).join('')}</ul>
      </section>
    </div>

    <section class="card">
      <div class="card-head"><h3>Event details</h3><button class="btn gold sm" data-action="editEvent">Edit event details</button></div>
      <dl class="details">
        <div><dt>Honoree</dt><dd>${E(e.honoree)}</dd></div>
        <div><dt>Occasion</dt><dd>${E(e.occasion)}</dd></div>
        <div><dt>Date</dt><dd>${E(App.fmtDate(e.date, 'long'))}</dd></div>
        <div><dt>Party</dt><dd>${E(App.fmtTime(e.partyStart))} \u2013 ${E(App.fmtTime(e.partyEnd))}</dd></div>
        <div><dt>Setup</dt><dd>${E(App.fmtTime(e.setup))}</dd></div>
        <div><dt>Breakdown</dt><dd>${E(App.fmtTime(e.breakdown))}</dd></div>
        <div><dt>Mandatory venue departure</dt><dd>${E(App.fmtTime(e.departure))}</dd></div>
        <div><dt>Estimated attendance</dt><dd>${E(e.estimatedAttendance)} <small class="muted">(guest list shows ${g.heads})</small></dd></div>
        <div><dt>Venue</dt><dd>${E(e.venueName)}${e.venueConfirmed ? '' : ' <small class="muted">(not confirmed)</small>'}</dd></div>
        <div><dt>Theme</dt><dd>${E(e.theme)}</dd></div>
        <div><dt>Alcohol policy</dt><dd>${E(e.alcohol)}</dd></div>
        <div><dt>Event type</dt><dd>${E(e.type)}</dd></div>
      </dl>
    </section>`;
  }

  App.registerSection('dashboard', 'Dashboard', 'Overview', { render }, () => {
    const n = App.Calc.alerts().filter((a) => a.kind === 'bad').length;
    return n ? { text: String(n), kind: 'bad' } : null;
  });

  // The event is a single object, so it uses a dedicated form opener.
  App.actions.editEvent = () => openEventForm(eventFields, 'Event details');
  App.actions.editCountdown = () => openEventForm(eventFields.filter((f) => ['date', 'partyStart', 'countdownLabel'].includes(f.k)), 'Edit countdown');

  function openEventForm(fields, title) {
    const e = App.state.event;
    const m = App.modal({
      title, wide: fields.length > 4,
      footer: '<button type="button" class="btn ghost" data-modal-close>Cancel</button><button type="submit" form="evForm" class="btn gold">Save</button>',
      html: `<form id="evForm" novalidate>${App.formHTML(fields, e)}</form>`
    });
    m.el.querySelector('#evForm').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const vals = App.readForm(ev.target, fields);
      if (!vals.date && fields.some((f) => f.k === 'date')) { App.toast('Event date is required.', 'error'); return; }
      Object.assign(e, vals);
      m.close();
      App.commitNow();
      App.toast('Event details saved.');
    });
  }
})();
