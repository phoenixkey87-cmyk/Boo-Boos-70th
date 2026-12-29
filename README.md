# Boo Boo's Surprise 70th Birthday Celebration: Event Planner

A private, offline event planning dashboard built with plain HTML, CSS and JavaScript. No server, account or install is needed. Your data stays in your browser.

**Tagline:** 70 Years of Love, Life & Legacy
**Event:** Friday, January 29, 2027, 7:00 to 10:00 PM (setup 6:00 PM, venue must be vacated by 11:00 PM)

## Launching

1. Open the `Mommas 70th` folder.
2. Double-click `index.html` (Chrome, Edge, Firefox or Safari).
3. Bookmark the page. Always open it from the same location and the same browser, because browser storage is tied to that location.

The page loads Google Fonts (Playfair Display, Cormorant Garamond, Lato) when you are online. Offline, it falls back to Georgia and system fonts, and everything still works. The banner export uses whichever font is showing, so export while online if you want the exact fonts.

## What is inside

| Section | What it does |
|---|---|
| Dashboard | Countdown (editable), all key metrics, items needing attention, upcoming deadlines, event details. Everything recalculates automatically. |
| Guests & RSVPs | The 73 guests from your PDF plus Boo Boo (74 total). Search, sort, filter, add, edit, delete, bulk add, CSV export, print. |
| Seating & floor plan | Drag-and-drop tables and stations, drag guests onto tables, overcrowding and unassigned flags, auto-assign. |
| Budget & expenses | Estimated, actual, paid, outstanding, deadline, responsible person, vendor. Budget warnings. Money contributions and donated items tracked separately. |
| Vendors & roles | Assignments (Janice, Craig, Sherry, Keydra, Charmaine, planner, guests), items already available, items outstanding. |
| Venue comparison | Enter venues you have verified, compare side by side, and get a 0 to 100 score. No venues are pre-filled. |
| Decor & supplies | Checklist by status (needed, ordered, purchased, owned, donated) with inexpensive and DIY ideas. |
| Food & beverages | Three affordable scenarios, quantities based on attendance, dish assignments, pickup times, BYOB beverage checklist, food safety plan. |
| Task manager | 29 tasks in five phases (Dec 28 to Jan 29) with owners, due dates, priorities, notes. |
| Event-day timeline | Editable run of show, setup assignments, cleanup checklists per station. |
| Surprise plan | Confidential: transport, cover story, lookout, reveal signal, backup plan, guest reminders. Has a privacy screen button. |
| Invitations & messages | Themed invitation plus 8 editable, copyable templates. |
| Banner designer | 36 x 72 inch printable banner with photo upload, PNG and PDF export. |
| Data & printing | JSON backup and restore, CSV exports, print pages, reset. |

## Guest list notes

- All 73 numbered entries were imported from "Boo Boo's 70th Birthday Guest List" and Boo Boo was added as the honoree (74 rows, headcount 74).
- Nothing is removed automatically. **Mike** (#5, #54), **Kim** (#27, #32) and **Bruce** (#26, #57, #60) are flagged. Click **Reviewed** on a row once you have decided it is correct, or delete the duplicate yourself.
- The five Church Lady rows and five Additional Plus-One rows stay until you rename them (click the name and type). They show a "Name TBD" badge until then.
- **Plus-ones are not double counted.** The "Plus-ones" box adds seats only for people who do not already have their own row. Carla's husband, Cheryl's husband, Marky's wife and Howie's wife already have rows, so their hosts show 1 seat. You can also set "This guest is the plus-one of" in the edit form. If a host's plus-one name matches another row's name, the app counts it once.
- Pending and Maybe guests count as "expected". Declined guests drop out of seating and food counts.

## Budget notes

- Initial estimates total $1,390, which is also the approved maximum. Both are editable.
- Charmaine's $500 is **Pledged**. It becomes **Received** only when you change its status and confirm the prompt.
- "Who pays" on an expense can be a paid expense, a donation offered (still counted as a cost), or a confirmed donation (cash cost drops to $0). Arranged services (linens, DJ, photo booth, balloons) show a warning until you confirm the cost.
- Projected cost uses the actual cost when you enter one, and the estimate otherwise.
- You will see a warning toast and a dashboard alert when projected cost passes the maximum.

## Venues

The app does not invent venue names, prices or availability. Enter a city in the Venue comparison page to get map-search links for community centers, VFW halls, American Legion halls, church fellowship halls and recreation centers. Call each venue, then add only what you have verified. The score is based on affordability (35), fit (40) and amenities (25). Unknown answers earn partial credit, so confirm them.

When a venue is booked, click **Use as event venue**. Its name and address appear in invitations only after the venue is marked confirmed (status Booked or Deposit paid).

## Editing your data

- Most fields in tables are editable in place. Type a value and press Tab or Enter.
- Use **Edit** on a row for all fields, and **+ Add** buttons to create items.
- Change event date, times, names and the countdown from the Dashboard (**Edit event details**, **Edit date & time**).
- Changes are saved automatically in this browser (localStorage). The banner photo is saved in IndexedDB.

## Backing up

Browser data can be lost if you clear site data, use private browsing or switch computers.

1. Go to **Data & printing** (or click **Backup** at the top).
2. **Download backup** saves a `.json` file. Tick the photo option to include the banner photo.
3. To restore, choose **Restore from backup** and select the file. This replaces everything in the browser.

Backups contain private guest and surprise details. Keep them private. Back up after major changes and at least weekly.

You can also move the planner to another computer by copying the folder, then restoring a backup there.

## Exports and printing

- CSV: guests, expenses (with contributions) and tasks. They open in Excel, Numbers and Google Sheets.
- **Print / PDF on every page.** The **Print / PDF** button in the top bar prints whichever page you are on, and anyone who opens the app can use it. Choose "Save as PDF" as the printer to make a PDF. The Venue comparison prints sideways on one wide table; the Banner page prints a one-page preview (use Download PDF or PNG there for the print file). Ctrl+P (Cmd+P) and the browser's own print menu give the same clean, light, ink-saving layout instead of the dark screen.
- Pages with their own printout: guest list, budget, tasks, timeline and checklists, seating, venues, vendors, supplies and food.

## Private view and guest view

The planner is the **private view**. The **Guest view** button (top bar) shows only the invitation: names, date, time, arrival time, theme, BYOB note and RSVP contact. It never includes guests, budget, tasks or the surprise plan. The venue address is hidden until the venue is confirmed.

**Download invitation file** saves a single HTML file containing only the public invitation. Send or print that file. **Do not upload this planner, its backups or its guest list to a public website.**

## Banner designer

1. Open **Banner designer** and click **Upload photograph** (PNG, JPEG or WebP). Use the highest-resolution original you have.
2. Drag on the preview to move the photo inside the frame, or choose "The frame itself" to move the frame. Drag text to move it. Use the sliders for zoom, size and position. The photo is scaled evenly and never stretched.
3. The panel shows the effective resolution of the photo at the current crop. Aim for 100 ppi or more.
4. Choose a resolution and optional 0.5 inch bleed, then **Download PNG** or **Download PDF**.
   - PNG includes the DPI so print software opens it at 36 x 72 inches.
   - PDF has a 36 x 72 inch page with the artwork embedded as a high-quality JPEG.
5. Ask your printer which dpi and bleed they want. 100 dpi gives a 3600 x 7200 pixel file. Phones and tablets may not be able to create the largest sizes. Use a computer for final export.

## Testing

The app has a built-in self-test (calculations, persistence, filters, CRUD flows, venue scoring, seating, exports, PDF/PNG structure, and a check that every button has a working action). It uses a separate storage key and never touches your data.

- In a browser: open `index.html?selftest` and read the results panel.
- From PowerShell: `powershell -ExecutionPolicy Bypass -File .\run-tests.ps1` (uses Edge or Chrome headless).

Responsive layout was checked at desktop, tablet (820 px) and phone (390 px) widths. Below 960 px the sidebar becomes a menu, and below 760 px tables become stacked cards.

## Files

```
index.html          App shell
css/styles.css      Black, gold and silver theme, responsive and print styles
js/core.js          State, storage, helpers, modals, routing
js/data.js          Starting data (guest list, budget, tasks, etc.)
js/calc.js          All calculations
js/*.js             One file per section
js/selftest.js      Self-test (loaded only with ?selftest)
run-tests.ps1       Headless test runner
```

## Known limits

- Data lives in one browser on one device. There is no cloud sync. Use backups to move or share.
- Venue research is manual. The app does not look up venues.
- Prices in the food plan are planning estimates, not quotes. Replace them with real prices.
- Dragging works with mouse and touch. Guests can also be seated by tapping a guest and then a table.
