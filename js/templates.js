/* Message templates and token filling. */
(function () {
  'use strict';
  const App = window.App;

  App.TEMPLATE_ORDER = ['invitation', 'rsvp', 'final', 'contribution', 'vendor', 'setup', 'cleanup', 'thanks'];

  App.defaultTemplates = () => ({
    invitation: {
      title: 'Surprise birthday invitation',
      text: `\u2726 YOU ARE INVITED \u2726

A surprise celebration for {{honoree}}'s 70th birthday
"70 Years of Love, Life & Legacy"

Date: {{date}}
Party: {{partyTime}}
Please arrive by: {{arriveBy}} (she arrives at about {{honoreeArrival}}, so please be in place and quiet before then)
Location: {{venue}}
Theme: {{theme}}. Black, gold and silver attire is welcome.
Drinks: {{alcohol}}. Please bring your own beverages. Dinner, cake and music are provided.

Please RSVP by {{rsvpBy}} to {{rsvpContact}}. Include the number of people in your party.

Shhh! This is a surprise. Please do not post about it, tag {{honoree}}, or mention it to her.

With love,
{{planner}}`
    },
    rsvp: {
      title: 'RSVP reminder',
      text: `Hello! This is a friendly reminder about {{honoree}}'s surprise 70th birthday celebration on {{date}}, {{partyTime}}.

We still need your RSVP. Please let {{rsvpContact}} know by {{rsvpBy}} whether you can join us, and how many will be in your party. A final headcount helps us plan food and seating.

Please keep it a surprise. No social media posts, no tagging, and please do not mention it to {{honoree}}.

Thank you!
{{planner}}`
    },
    final: {
      title: 'Final guest instructions',
      text: `The celebration for {{honoree}} is almost here!

When: {{date}}, {{partyTime}}
Be in place by: {{arriveBy}}. {{honoree}} arrives at about {{honoreeArrival}}.
Where: {{venue}}
Parking and entry: please follow the signs and enter quietly.
Drinks: {{alcohol}}. Bring your own beverages. Label your bottles. Water, soda, ice and cups will be provided.
Attire: {{theme}} colors are welcome.

Reminders for the surprise:
- Please do not post on social media or tag {{honoree}}.
- Do not mention the party to her before the event.
- Silence your phone when we get the signal that she is arriving.
- Cards and gifts go on the gift and card table by the entrance.

The venue must be completely cleared by {{departureTime}}, so please plan to help us wrap up after closing remarks.

See you there!
{{planner}}`
    },
    contribution: {
      title: 'Family contribution request',
      text: `Hello family,

We are planning a surprise 70th birthday celebration for {{honoree}} on {{date}}. We are keeping costs low and the celebration elegant: black, gold and silver, with family-prepared dishes and a few purchased items.

If you would like to help, you can contribute in any of these ways:
- Money toward the venue, cake, banner and supplies
- A dish or dessert for the buffet
- Supplies (plates, cups, napkins, ice, coolers, serving utensils)
- A service (setup, cleanup, music, photography, decorations)

Please reply to {{rsvpContact}} with what you would like to give, and we will confirm it so nothing is doubled up. This is a surprise, so please keep it private.

Thank you for loving her the way you do!
{{planner}}`
    },
    vendor: {
      title: 'Vendor confirmation',
      text: `Hello,

Thank you for helping with {{honoree}}'s surprise 70th birthday celebration. I would like to confirm the details:

Service/item: ________________
Date: {{date}}
Arrival/setup time: {{setupTime}}
Event: {{partyTime}}
Breakdown: {{breakdownTime}}. Everything must be cleared by {{departureTime}}.
Location: {{venue}}
Cost: ________________ (please confirm whether this is a gift or a charge, and the amount)
Payment deadline: ________________

Please reply to confirm. This is a surprise, so please keep it private.

Thank you,
{{planner}}`
    },
    setup: {
      title: 'Setup volunteer instructions',
      text: `Thank you for helping set up for {{honoree}}'s surprise celebration!

Arrive: {{setupTime}} sharp at {{venue}}
Setup window: {{setupTime}} to 6:40 PM (decorations, tables, food, DJ and photo booth)
Final checks: 6:40 PM to 7:00 PM, while guests begin arriving
Wear: comfortable shoes. Black, gold or silver if you can.

Bring: your assigned items, tape, scissors and extension cords if you have them.

Please check in with {{planner}} when you arrive for your station assignment. Please keep the surprise private.`
    },
    cleanup: {
      title: 'Cleanup volunteer instructions',
      text: `Thank you for staying to help with cleanup!

Breakdown begins at {{breakdownTime}}, right after closing remarks.
The venue must be completely cleared by {{departureTime}}.

Please:
- Check in with the person leading your station (decorations, tables and linens, food, beverage, entertainment, entrance display)
- Pack your own items and leftovers first
- Bag all trash and recycling
- Wipe tables and counters
- Return tables and chairs to the venue layout
- Make sure all gifts and cards go with a family member

{{planner}} will do a final walkthrough before we leave.`
    },
    thanks: {
      title: 'Post-event thank-you message',
      text: `Thank you so much for celebrating {{honoree}}'s 70th birthday with us! Your love, laughter and presence made the night unforgettable.

Thank you to everyone who cooked, decorated, set up, played music, took photos, contributed and cleaned up. It truly took a family and a community.

If you took photos or video, please send them to {{rsvpContact}} so we can share them with {{honoree}}.

70 Years of Love, Life & Legacy,
{{planner}}`
    }
  });

  App.tokenValues = () => {
    const e = App.state.event, inv = App.state.invitation, s = App.state.surprise;
    const venue = e.venueConfirmed && e.venueName && e.venueName !== 'TBD'
      ? e.venueName + (e.venueAddress ? ', ' + e.venueAddress : '')
      : 'Location to be announced once the venue is confirmed';
    const contact = [inv.rsvpContact, inv.rsvpPhone].filter(Boolean).join(' at ') || '[RSVP contact]';
    return {
      honoree: e.honoree, date: App.fmtDate(e.date, 'long'),
      partyTime: App.fmtTime(e.partyStart) + ' \u2013 ' + App.fmtTime(e.partyEnd),
      arriveBy: App.fmtTime(s.guestDeadline) || '[arrival time]', honoreeArrival: App.fmtTime(s.estArrival) || '[arrival time]',
      setupTime: App.fmtTime(e.setup), breakdownTime: App.fmtTime(e.breakdown), departureTime: App.fmtTime(e.departure),
      venue, theme: e.theme, alcohol: e.alcohol, planner: e.planner || '[Your name]',
      rsvpBy: inv.rsvpBy ? App.fmtDate(inv.rsvpBy, 'long') : '[RSVP date]', rsvpContact: contact
    };
  };
  App.fillTemplate = (text) => {
    const v = App.tokenValues();
    return String(text).replace(/\{\{(\w+)\}\}/g, (m, k) => (v[k] != null ? v[k] : m));
  };
})();
