/* Seed data for Boo Boo's Surprise 70th Birthday Celebration planner.
   Guest names are the 73 numbered entries from "Boo Boo's 70th Birthday Guest List" (PDF),
   plus Boo Boo as the honoree (74 total). Nothing here is removed automatically. */
(function () {
  'use strict';
  const App = (window.App = window.App || {});

  const GUEST_NAMES = [
    'Charmaine', 'Rob', 'Keisha', 'Kedrick', 'Mike', 'Caitlyn', 'Aunt Marsha', 'Uncle Charles', 'Jaden', 'Lakeisha',
    'Sheree', 'Craig', 'Anaya', 'Layla', 'JanJan', 'Jeff', 'Shirley', 'Nikki', 'Kelson', 'Sylvia',
    'Mikey', 'Felicia', 'Donna', 'Taylor', 'Teresa', 'Bruce', 'Kim', 'Linda', 'Vicki', 'Aunt Jen',
    'Lynn', 'Kim', 'Carmen', 'Jasmine', 'Nate', 'Jeannie', 'Arthur', 'Ton', 'Anthony', 'Ashley',
    'Church Lady 1', 'Church Lady 2', 'Church Lady 3', 'Church Lady 4', 'Church Lady 5',
    'Cousin Carla', 'Carla\u2019s husband', 'Cousin Cheryl', 'Cheryl\u2019s husband', 'Demp',
    'Chump', 'Cousin Pat', 'Michelle', 'Mike', 'Shawny', 'Rhonda', 'Bruce', 'Gwen', 'Brandon', 'Bruce',
    'Jasdreia', 'Other Cousin Cheryl', 'Marky', 'Marky\u2019s wife', 'Howie', 'Howie\u2019s wife', 'Keita', 'Alan',
    'Additional Plus-One', 'Additional Plus-One', 'Additional Plus-One', 'Additional Plus-One', 'Additional Plus-One'
  ];
  App.GUEST_NAMES = GUEST_NAMES;

  // listNo of spouse rows -> listNo of the person they are a plus-one of
  const PLUS_LINKS = { 47: 46, 49: 48, 64: 63, 66: 65 };

  App.seedGuests = function () {
    const guests = [{
      id: 'g0', listNo: 0, name: 'Boo Boo', phone: '', category: 'Honoree', invited: true, invitedDate: '',
      rsvp: 'Confirmed', plusOneCount: 0, plusOneName: '', plusOneOf: '', dietary: '', tableId: 'honoree',
      notes: 'Guest of honor. Included in the headcount of 74.', reviewed: false, honoree: true
    }];
    GUEST_NAMES.forEach((name, i) => {
      const n = i + 1;
      let category = 'Family & Friends';
      if (/^Church Lady/.test(name)) category = 'Church';
      else if (/^Additional Plus-One/.test(name)) category = 'Plus-One';
      else if (/^(Aunt|Uncle|Cousin|Other Cousin)\b/.test(name)) category = 'Family';
      const g = {
        id: 'g' + n, listNo: n, name, phone: '', category, invited: false, invitedDate: '', rsvp: 'Pending',
        plusOneCount: 0, plusOneName: '', plusOneOf: PLUS_LINKS[n] ? 'g' + PLUS_LINKS[n] : '', dietary: '',
        tableId: '', notes: '', reviewed: false, honoree: false
      };
      guests.push(g);
    });
    // Hosts with a spouse already on the list: record plus-one, which is NOT double counted
    [[46, 'Carla\u2019s husband'], [48, 'Cheryl\u2019s husband'], [63, 'Marky\u2019s wife'], [65, 'Howie\u2019s wife']].forEach(([n, nm]) => {
      const g = guests.find(x => x.listNo === n);
      g.plusOneCount = 1; g.plusOneName = nm;
    });
    return guests;
  };

  const L = (text) => ({ id: App.uid('i'), text, done: false });

  App.defaults = function () {
    const u = App.uid;
    const D = (id, name, cat, unit, perGuest, cost, temp, include, extra) => Object.assign({
      id, name, cat, unit, perGuest, cost, temp, include, assignedTo: '', pickupTime: '', dietary: '', equipment: '', notes: ''
    }, extra || {});

    const tables = [];
    for (let i = 0; i < 10; i++) {
      tables.push({
        id: 't' + (i + 1), kind: 'table', label: 'Table ' + (i + 1), seats: 8,
        x: 4 + (i % 5) * 18, y: i < 5 ? 18 : 40, w: 11, h: 0
      });
    }
    const fx = (id, label, x, y, w, h, color) => ({ id, kind: 'fixture', label, x, y, w, h, seats: 0, color: color || 'gold' });
    const floorEls = tables.concat([
      { id: 'honoree', kind: 'table', label: 'Honoree Seating', seats: 1, x: 6, y: 64, w: 11, h: 0, honoree: true },
      fx('f-buffet', 'Food Buffet Table', 4, 3, 24, 9),
      fx('f-bev', 'BYOB Beverage Station', 32, 3, 16, 9, 'silver'),
      fx('f-cake', 'Cake Table', 52, 3, 14, 9),
      fx('f-gift', 'Gift & Card Table', 70, 3, 16, 9, 'silver'),
      fx('f-dance', 'Dance Floor', 22, 64, 40, 28, 'silver'),
      fx('f-dj', 'DJ Station', 66, 64, 14, 10),
      fx('f-photo', 'Photo Booth', 84, 62, 14, 16, 'silver'),
      fx('f-balloon', 'Balloon Backdrop', 84, 82, 14, 12),
      fx('f-banner', 'Entryway Portrait Banner', 2, 84, 8, 12, 'silver')
    ]);

    const st = (id, name, setupOwner, arrival, setup, cleanup) => ({
      id, name, setupOwner, arrival, cleanupOwner: '',
      setup: setup.map(L), cleanup: cleanup.map(L)
    });

    const T = (phase, title, due, priority, owner, notes) => ({
      id: u('tk'), phase, title, due, priority, owner: owner || '', notes: notes || '', done: false
    });

    return {
      version: 1,
      event: {
        honoree: 'Boo Boo', occasion: 'Surprise 70th Birthday', date: '2027-01-29',
        partyStart: '19:00', partyEnd: '22:00', setup: '18:00', breakdown: '22:00', departure: '23:00',
        estimatedAttendance: 74, venueName: 'TBD', venueAddress: '', venueConfirmed: false,
        theme: 'Black, Gold & Silver', alcohol: 'BYOB', type: 'Private surprise celebration',
        tagline: '70 Years of Love, Life & Legacy', countdownLabel: 'Until the celebration begins', planner: ''
      },
      settings: {
        budgetMax: 1390, venueMinCap: 90, venueMaxCap: 100, lastBackup: null,
        phases: [
          { id: 'p1', label: 'Dec 28 \u2013 Jan 3', start: '2026-12-28', end: '2027-01-03' },
          { id: 'p2', label: 'Jan 4 \u2013 10', start: '2027-01-04', end: '2027-01-10' },
          { id: 'p3', label: 'Jan 11 \u2013 17', start: '2027-01-11', end: '2027-01-17' },
          { id: 'p4', label: 'Jan 18 \u2013 24', start: '2027-01-18', end: '2027-01-24' },
          { id: 'p5', label: 'Jan 25 \u2013 29', start: '2027-01-25', end: '2027-01-29' }
        ]
      },
      guests: App.seedGuests(),

      budget: [
        { cat: 'Venue', est: 500 }, { cat: 'Food', est: 450 }, { cat: 'Birthday cake', est: 100 },
        { cat: 'Portrait banner', est: 80 }, { cat: 'Centerpiece supplies', est: 60 },
        { cat: 'Disposable tableware', est: 75 }, { cat: 'Beverages, ice and mixers', est: 75 },
        { cat: 'Emergency fund', est: 50 }
      ].map(b => ({
        id: u('b'), category: b.cat, estimated: b.est, actual: null, paid: 0, deadline: '', responsible: '',
        vendor: '', notes: '', donation: 'none'
      })),
      contributions: [{
        id: u('c'), contributor: 'Charmaine', type: 'Money', description: 'Cash contribution toward the celebration',
        amount: 500, status: 'Pledged', dateReceived: '', notes: 'Pledged only. Mark Received after the money is confirmed in hand.'
      }],

      vendors: [
        ['Janice', 'Round table linens', 'Unconfirmed', '18:00'],
        ['Craig', 'DJ and music', 'Unconfirmed', '18:00'],
        ['Sherry', 'Photo booth', 'Unconfirmed', '18:00'],
        ['Keydra', 'Balloon decorations', 'Unconfirmed', '18:00'],
        ['Charmaine', '$500 contribution', 'N/A', ''],
        ['Event planner', 'Venue selection and overall coordination', 'N/A', ''],
        ['Guests', 'BYOB (bring their own beverages)', 'N/A', '']
      ].map(([person, role, costStatus, arrival]) => ({
        id: u('v'), person, role, contact: '', confirmation: person === 'Event planner' || person === 'Guests' ? 'Confirmed' : 'Awaiting confirmation',
        cost: null, costStatus, arrival, deadline: '', notes: person === 'Charmaine' ? 'Tracked in the Budget > Contributions list.' : ''
      })).concat([{
        id: 'v_dtfprint', person: 'DTF Print STL (banner printer option)', role: '3 x 6 ft portrait banner printing',
        contact: '(314) 942-3212. 450 Howdershell Rd, Florissant, MO. Open Mon-Sat 9 AM-7 PM. https://dtfprintstl.com/',
        confirmation: 'Not asked', cost: 68.17, costStatus: 'Quoted', arrival: '', deadline: '2027-01-10',
        notes: 'Published web prices for a 36 in x 72 in banner on 13 oz scrim vinyl with standard hems and grommets at no extra charge: $68.17 for 3-5 business days (shipped rolled, or pick up in Florissant), or $82.17 same day (store pickup only). Same-day banners cannot exceed 52 in on one side, and 36 in qualifies. Tax and shipping are not included. This is a printed vinyl banner, not fabric. Prices come from the product pages, not a written quote. Their 33 x 81 in retractable banner with stand is $150 ($170 same day), a different size from your 36 x 72 in design. Not checked: stand options for 36 x 72, accepted file types and resolution for banners (the 300 DPI note on their site is for DTF transfers), and bleed. Ask for those before uploading the file from the Banner designer. Source: dtfprintstl.com, checked 2026-12-29.'
      }]),
      readiness: [
        ['Round table linens (arranged through Janice)', 'Available', 'Janice', '', 'Confirm count, size and pickup.'],
        ['Mirror pieces for centerpieces', 'Available', '', '', 'Confirm how many mirrors are on hand.'],
        ['Venue', 'Outstanding', 'Event planner', '2027-01-03', ''],
        ['Food', 'Outstanding', '', '2027-01-10', ''],
        ['Birthday cake', 'Outstanding', '', '2027-01-10', ''],
        ['3 \u00d7 6-foot portrait banner', 'Outstanding', '', '2027-01-10', 'Use the Banner designer to create the print file.'],
        ['Banner stand or mounting equipment', 'Outstanding', '', '2027-01-24', ''],
        ['Centerpiece accessories', 'Outstanding', '', '2027-01-24', ''],
        ['Tableware', 'Outstanding', '', '2027-01-24', ''],
        ['Ice and nonalcoholic beverages', 'Outstanding', '', '2027-01-28', ''],
        ['Invitations', 'Outstanding', 'Event planner', '2027-01-03', ''],
        ['Setup volunteers', 'Outstanding', '', '2027-01-17', ''],
        ['Cleanup volunteers', 'Outstanding', '', '2027-01-17', ''],
        ['Surprise transportation', 'Outstanding', '', '2027-01-10', ''],
        ['MC or event host', 'Outstanding', '', '2027-01-15', '']
      ].map(([item, status, owner, deadline, notes]) => ({ id: u('r'), item, status, owner, deadline, cost: null, notes })),

      seedRev: 7,
      venueSearch: { city: 'St. Louis, MO' },
      // Verified from each venue's own website on 2026-12-28. Anything not published is left Unknown/blank.
      venues: [
        {
          id: 'vn_grandloft', name: 'Grand Loft Events (Grand Venues)', status: 'Researching',
          address: '10433 W Florissant Ave, Ferguson, MO 63136', website: 'https://grandvenuesstl.com/ourvenues/grand-loft-events',
          contact: '314-417-6480, events@grandvenuesstl.com',
          rental: 775, deposit: null, depositRefundable: 'unknown', cleaning: null, securityFee: null, otherFees: null,
          capacity: 100, available: 'unknown', accessWindow: 'yes', roundTables: 'yes', tableCount: 10, tableDiameter: 66, chairs: 'yes',
          byob: 'unknown', catering: 'unknown', kitchen: 'yes', fridge: 'yes', parking: 'yes', accessible: 'yes',
          restrictions: 'Rental hours are consecutive and include setup, event, cleanup and vendor breakdown. Guests, vendors, d\u00e9cor and personal items must be out by the contracted end time. Earliest start 7 AM, latest end 1 AM. Early access or day-before setup needs approval and an extra fee. No glitter, confetti, nails, fog or open flames. No smoking or vaping indoors. Music must stay within venue limits. Client removes personal items, trash and spills; no need to stack chairs or remove venue linens.',
          alcoholReq: 'Not published. Ask whether BYOB is allowed and whether a permit, insurance or bartender is required.',
          notes: 'Friday rate (Mon\u2013Fri, Sun) is $775 for up to 6 consecutive hours, so 6:00\u201311:00 PM fits. Extra hour is $80. $200 non-refundable booking retainer is due within 24 hours and applied to the balance. Balance due 14 days before the event, with a $50 late fee after that. The Loft page says a security deposit "may be required" and the booking policy says a damage deposit is required for all events; the amount is not published. Includes up to 10 round tables (66 in, seats up to 10), four 6 ft tables, clear ghost chairs, kitchenette (microwave, sink, fridge), Bluetooth speaker, parking, accessible entry and 2 private restrooms. Source: grandvenuesstl.com, checked 2026-12-28. To ask: Is Jan 29, 2027 open from 6 to 11 PM? Is BYOB allowed? Is outside food or a caterer allowed? What is the damage deposit? What size linen fits the 66 in rounds? Can the banner be hung without nails?'
        },
        {
          id: 'vn_showroom', name: 'The Showroom Event Center', status: 'Researching',
          address: '8348 Olive Blvd, St. Louis, MO 63132', website: 'https://www.theshowroomeventcenter.com/',
          contact: 'Venue inquiries: Damon Patterson, 314-359-7013, dpatterson@theshowroomeventcenter.com (quote issued under Gateway Linens Party Rentals, gwl@gatewaylinenspartyrentals.com). Vendors and d\u00e9cor: info@theshowroomeventcenter.com, 314-475-5700',
          rental: 1200, deposit: null, depositRefundable: 'no', cleaning: null, securityFee: null, otherFees: 186.26,
          capacity: 75, available: 'yes', accessWindow: 'unknown', roundTables: 'yes', tableCount: 8, tableDiameter: null, chairs: 'yes',
          byob: 'unknown', catering: 'unknown', kitchen: 'unknown', fridge: 'unknown', parking: 'unknown', accessible: 'unknown',
          restrictions: 'No smoking. A credit card on file is mandatory, and a minimum $150 fee applies for damaged or missing props. Credit card payments carry a processing fee. The venue can end service early for misuse or unruly behavior, and you provide crowd control. Cancellation: initial payments are non-refundable, and within 14 days of the event the fee is 75% of the contract total.',
          alcoholReq: 'Not stated. The quote includes a $250 cash bar add-on. Ask whether guest-brought alcohol (BYOB) is allowed and whether the cash bar is required.',
          notes: 'QUOTE EXPIRES Dec 30, 2026 at 2:00 PM CST if not signed. Written quote for Fri Jan 29, 2027, birthday for 75 people. Basic Package for 75 guests or below, $1,200: 8 round tables, 2 rectangular tables, white folding chairs, black polyester tablecloths, speaker and microphone, WiFi, 5 hours. Cash bar add-on $250. Subtotal $1,450, discount -$120, tax $56.26, TOTAL $1,386.26 (entered here as $1,200 rental plus $186.26 for the cash bar, discount and tax). Payment: 50% non-refundable deposit of $693.13 due on signature and the final $693.13 due Jan 9, 2027 (20 days before the event). That one total is almost your whole $1,390 budget. IMPORTANT: the quote lists the event as 4:00 PM to 10:00 PM, but your plan is setup at 6:00 PM, party 7:00 to 10:00 PM, out by 11:00 PM. Ask them to correct the time window before you sign. Round table diameter and linen fit are not stated, and the quote uses black polyester tablecloths, so ask about Janice\u2019s linens. Other add-ons are available at extra cost: extra rooms, VIP suite, upgraded chairs, photo booth or 360, fog and spark machines, catering, silverware, real plates, napkins, food prep station, uplighting, stage and more. Whether outside food is allowed is not stated. Source: written quote from Gateway Linens Party Rentals / The Showroom Event Center, dated 2026-12-29, plus theshowroomeventcenter.com. To ask: correct the event time to 6:00 to 11:00 PM; whether BYOB and outside food are allowed; whether the cash bar is optional; table size; whether the date is held while you decide.'
        },
        {
          id: 'vn_luxury', name: 'Luxury Events Venue (Laclede\u2019s Landing)', status: 'Researching',
          address: '810 Lumiere Place Blvd, St. Louis, MO 63102', website: 'https://luxuryeventsvenue.com/',
          contact: '(314) 904-0372, luxury.events.cateringllc@gmail.com',
          rental: 1150, deposit: null, depositRefundable: 'yes', cleaning: null, securityFee: null, otherFees: null,
          capacity: 80, available: 'unknown', accessWindow: 'unknown', roundTables: 'yes', tableCount: null, tableDiameter: null, chairs: 'yes',
          byob: 'no', catering: 'yes', kitchen: 'unknown', fridge: 'unknown', parking: 'yes', accessible: 'unknown',
          restrictions: 'Packages are subject to tax. A refundable security deposit applies to all bookings (amount not stated). Outside event planners and decorators are allowed. Payment processing fees may apply. The invoice does not state the event date or the rental start and end times.',
          alcoholReq: 'Outside alcohol is NOT permitted. The Platinum package includes a cash bar and a bartender, so guests buy their own drinks. Other bar options are priced in the venue proposal.',
          notes: 'Invoice price for the Platinum Package is $1,150 (6-hour venue rental). It seats up to 80 (the website lists a venue capacity of 85), which fits 74 guests but not the 90 target. Includes round guest tables and 2 food tables with linen, luxury acrylic chairs, table and chair setup, Bluetooth speaker system, microphone, free Wi-Fi, uplights, color lighting, a backdrop (circle arch with themed fabric, or hexagon), and a cash bar with bartender. Bring your own food or use their preferred caterer, so the $450 food line could still apply. The invoice shows a 9.69% tax rate but $0 tax, so confirm whether tax will be added. Does not allow BYOB. Parking is metered street parking on Lumiere Place Blvd or paid lots (801 N. 1st St and 699 N. 2nd St, $7 and up). The invoice does not say which date it covers: confirm it is Fri Jan 29, 2027 and that the 6 hours can run 5:00 to 11:00 PM (setup at 6:00 PM, out by 11:00 PM). To ask: tax; refundable security deposit amount; table size and linen color; whether the cash bar can be skipped or an exception made for guest-brought alcohol. Source: Luxury Events Venue invoice (Platinum Package) and luxuryeventsvenue.com, checked 2026-12-29.'
        },
        {
          id: 'vn_hgferguson', name: 'HG Events, Ferguson', status: 'Researching',
          address: '119 S Florissant Road, Ferguson, MO 63135', website: 'https://www.hgevents.co/ferguson',
          contact: '314-333-1536 or 314-943-2109, info@hgeventsstl.com (contact form at hgevents.co/contact)',
          rental: 2500, deposit: null, depositRefundable: 'unknown', cleaning: null, securityFee: null, otherFees: null,
          capacity: null, available: 'unknown', accessWindow: 'unknown', roundTables: 'yes', tableCount: null, tableDiameter: 60, chairs: 'yes',
          byob: 'unknown', catering: 'unknown', kitchen: 'unknown', fridge: 'unknown', parking: 'unknown', accessible: 'unknown',
          restrictions: 'All events must conclude by 11:00 PM, which includes cleaning and removing props or decor. Decor is not included but is available through the in-house decor team.',
          alcoholReq: 'Not published.',
          notes: 'The $2,500 package includes catering by HG Events (the page says "all meals are catered by HG Events"), so this price replaces the food budget as well as the venue. Package: 4-hour venue rental plus 1 hour for setup (5 hours, which would fit 6:00 to 11:00 PM), tables and chairs, black or white linen, house sound system and security. Extra hours are $250. Tables are 60 in round and seat 10. The page says catering packages are "priced per person" but lists a flat $2,500, so confirm what the number covers and whether the 18% gratuity mentioned for receptions applies. Capacity is not published. Source: hgevents.co/ferguson and /contact, checked 2026-12-28. To ask: capacity; whether the $2,500 is per person or flat; whether family-prepared food and BYOB are allowed; availability Fri Jan 29, 2027; deposit.'
        },
        {
          id: 'vn_infinite', name: 'Infinite Occasions Banquet and Conference Center (Camden Room)', status: 'Researching',
          address: '3515 N Lindbergh Blvd, Saint Louis, MO 63074', website: 'https://www.infiniteocc.com/',
          contact: '(314) 395-1407, sales@infiniteocc.com. Office hours Tue\u2013Thu 10:00 AM\u20134:00 PM (Mon, Fri, Sat, Sun listed as closed). Inquiry form on the website.',
          rental: 2071.26, deposit: null, depositRefundable: 'no', cleaning: null, securityFee: null, otherFees: null,
          capacity: 90, available: 'unknown', accessWindow: 'unknown', roundTables: 'unknown', tableCount: null, tableDiameter: null, chairs: 'unknown',
          byob: 'no', catering: 'yes', kitchen: 'yes', fridge: 'unknown', parking: 'yes', accessible: 'unknown',
          restrictions: 'Outside food is allowed in the Camden Room only; the Grand Ballroom allows only outside cakes, desserts and treats. Final guest count and entree choices are due 2 weeks before the event and become the minimum guarantee; any increase after that needs approval. The balance is due 2 weeks before the event (cash, certified check or credit card). Cancellation fees may apply based on food, beverage and rental totals, and a larger event may need an additional deposit. Security is required for guests aged 13 to 21. Extra parking is at the rear of the building.',
          alcoholReq: 'Outside alcohol is NOT allowed. Dinner packages Amber and Pearl offer a cash bar, Emerald includes a 2-hour open house bar, Ruby an open selected house bar and Diamond an open call bar. Bar service is arranged through the venue.',
          notes: 'Pricing from the "2025 Infinite Packages" PDF you attached (the website says packages are being updated, so confirm 2027 prices). All packages are per person and include food. The listed rental of $2,071.26 is the cheapest dinner package, Amber at $27.99 x 74 guests, and it scales with the guest count. Amber includes 3 hours of room rental, one protein, one starch and a vegetable, salad and rolls, water, tea and lemonade, black linen, napkins, tier-cylinder vases with flameless candles, plates and silverware. Pearl $32.99 (4 hrs, two proteins, two sides, choice of linen color, chargers, cash bar) = $2,441.26 for 74. Emerald $36.99 (4 hrs, 2-hour open house bar) = $2,737.26. Ruby $42.99 = $3,181.26. Diamond $75.99 = $5,623.26. Small bites are extra at $4.00 to $12.99 per person. Tax, gratuity and service charges are not stated. A $250 non-refundable deposit secures the date; the PDF does not say whether it is credited toward the balance, so it is not added to the total here. None of the packages covers a full 6:00 to 11:00 PM window (3 to 4 hours of rental), and extra-hour pricing is not listed. The Camden Room holds 90; the Grand Ballroom holds 200. This price replaces both the venue ($500) and food ($450) budget lines, which together are $950. To ask: price for extra rental hours or a 5-hour booking; whether a room-only rental without catering is offered; whether the $250 deposit is credited; tax and gratuity; any exception for guest-brought alcohol; round table size and linen fit.'
        }
      ],

      supplies: (function () {
        const S = (name, group, status, qty, perGuest, owner, diy, notes) => ({
          id: u('s'), name, group, status, qty, perGuest: perGuest || 0, unitCost: 0, owner: owner || '', diy: diy || '', notes: notes || ''
        });
        return [
          S('Black, gold and silver decorations (streamers, tinsel, fabric)', 'Decor', 'Needed', 1, 0, '', 'Dollar stores sell black, gold and silver streamers and tinsel curtains. Buy plain solid colors and mix them instead of paying for themed birthday packs.'),
          S('Round table linens', 'Tables', 'Donated', 10, 0, 'Janice', 'Arranged through Janice. Confirm count, color and size before you buy anything.', 'Confirm the linens fit the venue\u2019s table diameter.'),
          S('Centerpiece mirrors', 'Tables', 'Owned', 10, 0, '', 'Already on hand. Confirm the count against the number of tables.'),
          S('LED candles', 'Tables', 'Needed', 30, 0, '', 'Dollar-store flameless tea lights or pillar candles. Flameless is also safer if the venue bans open flames.'),
          S('Glass candle holders', 'Tables', 'Needed', 30, 0, '', 'Dollar-store votive holders, thrift-store glassware, or clean glass jars. Borrow from family before buying.'),
          S('Gold and silver table accents', 'Tables', 'Needed', 10, 0, '', 'Faux gems, beads, ribbon or metallic runners around the mirrors. Spray-paint thrifted items gold or silver. Skip glitter and confetti: Grand Loft does not allow either.'),
          S('Balloon garland', 'Decor', 'Needed', 1, 0, 'Keydra', 'Keydra is handling balloon decorations. Confirm whether balloons are donated or need to be paid for.'),
          S('Cake table decorations', 'Decor', 'Needed', 1, 0, '', 'Gold tinsel runner or a metallic cloth, a thrifted cake stand, and a few LED candles.'),
          S('Gift and card table', 'Decor', 'Needed', 1, 0, '', 'A spare folding table, a black linen, and a small sign. Borrow the table if the venue does not supply one.'),
          S('Birthday card box', 'Decor', 'Needed', 1, 0, '', 'Wrap a shoebox or gift box in metallic paper and cut a slot in the lid.'),
          S('Photo booth backdrop', 'Decor', 'Needed', 1, 0, 'Sherry', 'Gold or silver tinsel curtain, or black fabric with balloons. Confirm with Sherry what she is bringing.'),
          S('3 \u00d7 6-foot vertical portrait banner', 'Banner', 'Needed', 1, 0, '', 'Design it in the Banner designer. Compare prices from online banner printers and local print shops before ordering.'),
          S('Banner stand or mounting equipment', 'Banner', 'Needed', 1, 0, '', 'Borrow two light stands with a crossbar, or build a simple PVC frame. If the venue allows, hang from a wall with removable hooks or painter\u2019s tape.'),
          S('Disposable plates (dinner)', 'Tableware', 'Needed', 0, 1.2, '', 'Buy in bulk packs. Plain white, black or silver plates keep the look elegant at low cost.'),
          S('Dessert plates', 'Tableware', 'Needed', 0, 1.1, '', 'Smaller plates in the same color family.'),
          S('Cups', 'Tableware', 'Needed', 0, 3, '', 'Bulk clear or solid-color cups. Guests refill often, so plan for about 3 each.'),
          S('Napkins', 'Tableware', 'Needed', 0, 3, '', 'Bulk black or gold napkins from a warehouse club or dollar store.'),
          S('Utensils (forks, knives, spoons)', 'Tableware', 'Needed', 0, 1.2, '', 'Cutlery sets in bulk. Black or silver plastic matches the theme.'),
          S('Serving utensils', 'Food service', 'Needed', 12, 0, '', 'Ask family to bring serving spoons and tongs from home, and label them with masking tape.'),
          S('Food warming trays and fuel', 'Food service', 'Needed', 4, 0, '', 'Borrow chafing dishes or use slow cookers and electric roasters. Confirm outlets and fuel rules with the venue.'),
          S('Ice buckets', 'Beverage', 'Needed', 4, 0, '', 'Use clean plastic tubs or large bowls.'),
          S('Coolers', 'Beverage', 'Needed', 4, 0, '', 'Borrow from family. Label each one with the owner\u2019s name.'),
          S('Bottle openers', 'Beverage', 'Needed', 6, 0, '', 'Borrow from family or buy at a dollar store.'),
          S('Trash bags', 'Cleanup', 'Needed', 1, 0, '', 'One large box. Add a few recycling bags.'),
          S('Paper towels', 'Cleanup', 'Needed', 6, 0, '', 'Bring from home.'),
          S('Cleaning supplies', 'Cleanup', 'Needed', 1, 0, '', 'All-purpose spray, a broom and a mop if the venue does not provide them.'),
          S('Extension cords', 'Setup', 'Needed', 4, 0, '', 'Borrow from family. Confirm DJ and warming tray power needs.'),
          S('Tape and scissors', 'Setup', 'Needed', 1, 0, '', 'Masking tape, painter\u2019s tape, a roll of clear tape and two pairs of scissors.')
        ];
      })(),

      food: {
        scenario: 1,
        headcountMode: 'expected', // confirmed | expected | custom
        customHeadcount: 74,
        buffer: 10,
        serveTime: '19:35',
        scenarios: [
          {
            id: 1, name: 'Family-prepared buffet', blurb: 'Family members cook and bring the dishes. Lowest cost, most coordination.',
            dishes: [
              D(u('d'), 'Baked or fried chicken', 'Main', 'lb (raw)', 0.6, 2.0, 'hot', true, { equipment: 'Warming trays or roaster' }),
              D(u('d'), 'Baked pasta (ziti or spaghetti)', 'Main', 'half pans', 0.09, 9, 'hot', true, { equipment: 'Warming tray, serving spoon' }),
              D(u('d'), 'Meatballs', 'Main', 'lb', 0.17, 4.5, 'hot', false, { equipment: 'Slow cooker' }),
              D(u('d'), 'Green beans', 'Side', 'half pans', 0.08, 6, 'hot', true, { equipment: 'Warming tray, serving spoon' }),
              D(u('d'), 'Macaroni and cheese', 'Side', 'half pans', 0.08, 10, 'hot', true, { equipment: 'Warming tray, serving spoon' }),
              D(u('d'), 'Garden salad', 'Salad', 'large bowls', 0.05, 8, 'cold', true, { equipment: 'Large bowl on ice, tongs' }),
              D(u('d'), 'Dinner rolls', 'Bread', 'dozen', 0.1, 2.5, 'room', true, { equipment: 'Basket or tray' }),
              D(u('d'), 'Family desserts (besides the cake)', 'Dessert', 'servings', 0.5, 0.5, 'room', true, { equipment: 'Dessert plates, serving knife' })
            ]
          },
          {
            id: 2, name: 'Family dishes plus purchased party trays', blurb: 'Family covers a few dishes; one or two items come as ready-made party trays.',
            dishes: [
              D(u('d'), 'Baked or fried chicken', 'Main', 'lb (raw)', 0.6, 2.0, 'hot', true, { equipment: 'Warming trays or roaster' }),
              D(u('d'), 'Pasta party trays (purchased)', 'Main', 'trays (serve ~15)', 0.067, 30, 'hot', true, { equipment: 'Warming tray', notes: 'Pre-order and set a pickup time.' }),
              D(u('d'), 'Meatball party trays (purchased)', 'Main', 'trays (serve ~20)', 0.05, 40, 'hot', false, { equipment: 'Warming tray' }),
              D(u('d'), 'Green beans', 'Side', 'half pans', 0.08, 6, 'hot', true, { equipment: 'Warming tray, serving spoon' }),
              D(u('d'), 'Macaroni and cheese', 'Side', 'half pans', 0.08, 10, 'hot', true, { equipment: 'Warming tray, serving spoon' }),
              D(u('d'), 'Garden salad', 'Salad', 'large bowls', 0.05, 8, 'cold', true, { equipment: 'Large bowl on ice, tongs' }),
              D(u('d'), 'Dinner rolls', 'Bread', 'dozen', 0.1, 2.5, 'room', true, { equipment: 'Basket or tray' }),
              D(u('d'), 'Family desserts (besides the cake)', 'Dessert', 'servings', 0.5, 0.5, 'room', true, { equipment: 'Dessert plates, serving knife' })
            ]
          },
          {
            id: 3, name: 'Budget-friendly catering', blurb: 'A caterer supplies the main meal. Replace the per-person price with a real quote.',
            dishes: [
              D(u('d'), 'Catered buffet: entr\u00e9e, two sides and rolls', 'Main', 'person', 1, 7.5, 'hot', true, { equipment: 'Caterer to confirm chafing dishes and fuel', notes: 'Planning estimate only. Get written quotes.' }),
              D(u('d'), 'Garden salad (family-prepared)', 'Salad', 'large bowls', 0.05, 8, 'cold', true, { equipment: 'Large bowl on ice, tongs' }),
              D(u('d'), 'Family desserts (besides the cake)', 'Dessert', 'servings', 0.5, 0.5, 'room', true, { equipment: 'Dessert plates, serving knife' })
            ]
          }
        ]
      },
      beverages: [
        { id: u('bv'), name: 'Bottled water', unit: 'bottles', perGuest: 1, unitCost: 0.15, qty: 0, owner: '', status: 'Needed', notes: '' },
        { id: u('bv'), name: 'Soda and sparkling drinks', unit: 'cans', perGuest: 1, unitCost: 0.3, qty: 0, owner: '', status: 'Needed', notes: '' },
        { id: u('bv'), name: 'Mixers (juice, ginger ale, tonic)', unit: 'liters', perGuest: 0.08, unitCost: 1.75, qty: 0, owner: '', status: 'Needed', notes: 'Guests bring their own alcohol.' },
        { id: u('bv'), name: 'Ice', unit: 'lb', perGuest: 1, unitCost: 0.22, qty: 0, owner: '', status: 'Needed', notes: 'Add extra to chill bottles and keep cold food cold.' },
        { id: u('bv'), name: 'Cups (counted in Supplies)', unit: 'cups', perGuest: 0, unitCost: 0, qty: 0, owner: '', status: 'Needed', notes: 'Budgeted under Supplies > Cups.' },
        { id: u('bv'), name: 'Beverage station table, linen and sign ("BYOB: please label your bottles")', unit: '', perGuest: 0, unitCost: 0, qty: 0, owner: '', status: 'Needed', notes: '' },
        { id: u('bv'), name: 'Coolers, ice buckets and bottle openers', unit: '', perGuest: 0, unitCost: 0, qty: 0, owner: '', status: 'Needed', notes: 'See Supplies.' },
        { id: u('bv'), name: 'Trash and recycling bin near the beverage station', unit: '', perGuest: 0, unitCost: 0, qty: 0, owner: '', status: 'Needed', notes: '' },
        { id: u('bv'), name: 'Designated host to watch the beverage station', unit: '', perGuest: 0, unitCost: 0, qty: 0, owner: '', status: 'Needed', notes: 'Confirm venue alcohol rules before the event.' }
      ],
      foodSafety: [
        'Keep hot food at 135\u00b0F or hotter (warming trays, roasters, slow cookers on warm).',
        'Keep cold food at 41\u00b0F or colder (set bowls in ice, hold extra in coolers, serve in small batches).',
        'Bring a food thermometer and check dishes when they arrive and again before serving.',
        'Reheat cooked food to 165\u00b0F before it goes into the warming trays.',
        'Do not leave perishable food out more than 2 hours (1 hour if the room is over 90\u00b0F).',
        'Transport hot dishes in insulated carriers or wrapped in towels; transport cold dishes in coolers with ice packs.',
        'Give every dish its own serving utensil and label common allergens (nuts, dairy, gluten, shellfish).',
        'Confirm with the venue whether open flame fuel (such as Sterno) is allowed. If not, use electric warmers.',
        'Check the number and location of electrical outlets so warming trays do not overload a circuit.',
        'Provide handwashing access or hand sanitizer at the start of the buffet line.',
        'Set aside containers and bags for leftovers, and discard anything held out too long.'
      ].map((text) => ({ id: u('fs'), text, done: false })),

      tasks: [
        T('p1', 'Establish budget', '2026-12-28', 'High', 'Event planner', 'Approved maximum is $1,390. Confirm in the Budget section.'),
        T('p1', 'Review guest list (Mike, Kim and Bruce)', '2026-12-30', 'High', 'Event planner', 'Decide whether the repeated names are different people.'),
        T('p1', 'Reserve venue', '2027-01-03', 'High', 'Event planner', 'Book earlier if the venue allows. Needs 90\u2013100 capacity, 6\u201311 PM access, BYOB and outside food.'),
        T('p1', 'Confirm BYOB and outside catering policies', '2027-01-03', 'High', 'Event planner', 'Get the policy in writing from the venue.'),
        T('p1', 'Confirm vendors and contributions', '2027-01-03', 'Medium', 'Event planner', 'Janice, Craig, Sherry, Keydra and Charmaine.'),
        T('p1', 'Send invitations', '2027-01-03', 'High', 'Event planner', 'Do not include a venue address until it is confirmed.'),
        T('p2', 'Finalize food options', '2027-01-08', 'Medium', '', ''),
        T('p2', 'Order birthday cake', '2027-01-10', 'High', '', ''),
        T('p2', 'Select and order portrait banner', '2027-01-08', 'High', '', 'Allow print and shipping time.'),
        T('p2', 'Confirm balloon decorations', '2027-01-10', 'Medium', 'Keydra', ''),
        T('p2', 'Plan centerpieces', '2027-01-10', 'Medium', '', ''),
        T('p2', 'Arrange honoree transportation', '2027-01-10', 'High', '', 'See the Surprise section.'),
        T('p3', 'Follow up on RSVPs', '2027-01-14', 'Medium', 'Event planner', ''),
        T('p3', 'Confirm DJ, linens and photo booth', '2027-01-15', 'High', 'Event planner', 'Craig, Janice and Sherry.'),
        T('p3', 'Assign MC', '2027-01-15', 'Medium', '', ''),
        T('p3', 'Collect photographs for optional slideshow', '2027-01-17', 'Low', '', ''),
        T('p3', 'Assign setup and cleanup volunteers', '2027-01-17', 'Medium', '', ''),
        T('p4', 'Finalize guest count', '2027-01-18', 'High', 'Event planner', ''),
        T('p4', 'Finalize food quantities', '2027-01-20', 'High', '', ''),
        T('p4', 'Complete seating and floor plan', '2027-01-22', 'Medium', 'Event planner', ''),
        T('p4', 'Purchase remaining supplies', '2027-01-24', 'Medium', '', ''),
        T('p4', 'Confirm payments and contributions', '2027-01-24', 'High', 'Event planner', 'Mark Charmaine\u2019s $500 as Received only after it is in hand.'),
        T('p5', 'Send final guest instructions', '2027-01-25', 'High', 'Event planner', ''),
        T('p5', 'Organize decorations', '2027-01-27', 'Medium', '', ''),
        T('p5', 'Confirm venue access', '2027-01-27', 'High', 'Event planner', 'Confirm 6:00 PM access and who has the key.'),
        T('p5', 'Pick up cake and banner', '2027-01-28', 'High', '', ''),
        T('p5', 'Purchase beverages and ice', '2027-01-28', 'Medium', '', ''),
        T('p5', 'Confirm surprise arrival', '2027-01-28', 'High', '', ''),
        T('p5', 'Conduct final vendor check-in', '2027-01-28', 'High', 'Event planner', '')
      ],

      floor: { elements: floorEls },

      timeline: [
        ['18:00', '', 'Setup team arrives', 'Event planner'],
        ['18:00', '18:40', 'Decorations, food, DJ and photo booth setup', 'Setup team'],
        ['18:40', '19:00', 'Final checks and guest arrival', 'Event planner'],
        ['19:15', '', 'Honoree arrives for surprise reveal', 'Transport lead'],
        ['19:25', '', 'Welcome and prayer', 'MC'],
        ['19:35', '', 'Dinner', 'Food team'],
        ['20:15', '', 'Birthday tributes', 'MC'],
        ['20:35', '', 'Cake and birthday toast', 'MC'],
        ['20:45', '', 'Dancing and photographs', 'DJ'],
        ['21:45', '', 'Closing remarks', 'MC'],
        ['22:00', '', 'Breakdown begins', 'Cleanup team'],
        ['23:00', '', 'Venue completely vacated', 'Event planner']
      ].map(([start, end, title, owner]) => ({ id: u('tl'), start, end, title, owner, notes: '', done: false })),

      stations: [
        st('st1', 'Decorations', 'Keydra', '18:00',
          ['Hang balloon garland and backdrop', 'Place black, gold and silver accents', 'Set cake table decorations'],
          ['Take down balloons and decorations', 'Pack reusable decor and the cake stand', 'Check walls and ceiling for tape residue']),
        st('st2', 'Tables & linens', 'Janice', '18:00',
          ['Set up round tables and chairs per floor plan', 'Place linens, mirrors and LED candles', 'Place table numbers and place cards'],
          ['Collect linens and mirrors', 'Return tables and chairs to the venue layout', 'Wipe down tables']),
        st('st3', 'Food & buffet', '', '18:00',
          ['Set up buffet table and warming trays', 'Place serving utensils and labels', 'Set out plates, napkins and utensils', 'Check food temperatures'],
          ['Pack leftovers in containers', 'Return borrowed warming trays and pans', 'Clear and wipe the buffet table and kitchen counters']),
        st('st4', 'BYOB beverage station', '', '18:15',
          ['Set up table, coolers and ice', 'Place cups, openers and the BYOB sign', 'Set trash and recycling bin'],
          ['Return coolers and buckets', 'Empty ice and clean the table', 'Remind guests to take their own bottles']),
        st('st5', 'Entertainment (DJ & photo booth)', 'Craig', '18:00',
          ['DJ sets up sound, cords and music playlist', 'Photo booth backdrop and props set up', 'Test microphone for the MC'],
          ['Pack DJ equipment and cords', 'Pack photo booth backdrop and props', 'Check floor for cables and props']),
        st('st6', 'Entrance display (banner & guest book)', '', '18:00',
          ['Install portrait banner and stand', 'Set gift and card table and card box', 'Place welcome sign'],
          ['Take down banner and stand', 'Collect cards and gifts for Boo Boo', 'Confirm gifts are loaded into a family vehicle'])
      ],

      surprise: {
        transporter: '', coverStory: '', estArrival: '19:15', guestDeadline: '18:45', lookout: '',
        comms: 'Use one private group chat for the setup team and lookout only, not the full guest list. The lookout texts "Leaving" when Boo Boo leaves, and "Two minutes" when the car is close.',
        signal: 'On the lookout\u2019s signal, the DJ pauses the music and lights go low. When Boo Boo steps in, the MC counts down and everyone shouts "Surprise!"',
        backup: 'If Boo Boo arrives early: the transporter stalls (parking, a phone call, a stop) and texts the lookout. Guests already inside stay quiet and away from the windows and doors. If she walks in early, go ahead with the reveal.',
        reminders: [
          'Guests must not post about the party publicly or on social media.',
          'Guests must not tag Boo Boo in any post, photo or message.',
          'Guests must not discuss the party with Boo Boo before the event.',
          'Guests should arrive before the arrival deadline and park away from the entrance if possible.',
          'Guests should silence phones when the honoree is about to arrive.'
        ].map((text) => ({ id: u('rm'), text, done: false })),
        notes: ''
      },

      invitation: {
        headline: 'A Surprise Celebration',
        message: 'Join us as we celebrate Boo Boo\u2019s 70th birthday. Please keep it a secret!',
        rsvpBy: '2027-01-15', rsvpContact: '', rsvpPhone: '', dressNote: 'Black, gold and silver attire is welcome.',
        extra: 'Light dinner, cake and music provided. This is a BYOB event.'
      },

      templates: App.defaultTemplates ? App.defaultTemplates() : {},

      banner: {
        widthIn: 36, heightIn: 72, dpi: 100, bleed: false, guides: true,
        badge: true,
        frame: { x: 5, y: 22, w: 26, h: 30, shape: 'arch' },
        photo: { zoom: 1, ox: 0, oy: 0 },
        texts: [
          { id: 'bt1', text: 'Happy 70th Birthday, Boo Boo!', x: 18, y: 4.2, w: 26.5, size: 4.2, color: 'gold', font: 'Playfair Display' },
          { id: 'bt2', text: '70 Years of Love, Life & Legacy', x: 18, y: 55.5, w: 24, size: 3, color: 'silver', font: 'Cormorant Garamond' },
          { id: 'bt3', text: 'January 29, 2027', x: 18, y: 65.5, w: 28, size: 2.4, color: 'gold', font: 'Playfair Display' }
        ]
      }
    };
  };
})();
