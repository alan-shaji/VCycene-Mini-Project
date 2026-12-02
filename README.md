# LILA Customer Support Queue

A rule-based customer support triage and operations dashboard built for the **VCycene Product Operations Engineer** take-home exercise (scenario date: **Monday, October 5, 2026**).

- **Live Demo:** alan-shaji.github.io/VCycene-Mini-Project/
- **Source Code:** https://github.com/alan-shaji/VCycene-Mini-Project.git

---

## Core Capabilities

1. **Automated Priority Triage & Explainability (`src/utils/triageEngine.js`):**
   - Evaluates tickets against **LILA's 4 House Rules**:
     - **1-Business-Day Reply SLA:** Flags tickets waiting on support beyond 1 business day.
     - **30-Day Refund Window:** Checks days since delivery to distinguish standard return eligibility from post-window escalations.
     - **14-Day Shipping Damage Window:** Surfaces urgent carrier claims before the 14-day window closes (e.g., `T-104` closing Oct 6).
     - **Warehouse-Verified Refunds:** Holds refund release until warehouse receipt is confirmed (e.g., `T-105`).
   - Displays plain-English explanations (_"Why This Ticket Is Here"_) for every ticket's ranking.

2. **Firmware 2.4.1 Cluster Detection:**
   - Groups tickets sharing the mid-cycle stop/pause regression on Firmware `2.4.1` (`T-101`, `T-102`, `T-103`, `T-109`) so support avoids repetitive basic troubleshooting loops and coordinates engineering escalation.

3. **Workflow Controls & Persistence:**
   - **Quick-Filter Tags & Search:** Filter by `All Tickets`, `Urgent (P1)`, `1-Day Reply SLA`, `30-Day Refund Window`, `14-Day Damage Window`, `Warehouse Refund Check`, or `Firmware 2.4.1 Cluster`.
   - **Ticket Actions:** Update status (`open`, `waiting on us`, `waiting on warehouse`, `waiting on manager`, `resolved`), flag exceptions with **Send to Manager for Approval**, track/log customer acknowledgments, copy tailored draft replies, and record timestamped internal notes.
   - **Persistent Storage & CSV I/O:** Saves changes to `localStorage` across refreshes, exports current state to `.csv`, imports new `.csv` batches (`Replace Queue` or `Append / Update`), and resets cleanly to the 12 sample tickets.

---

## Project Structure

- `src/data/ticketsData.js` — Initial 12-ticket dataset and `localStorage` key
- `src/utils/triageEngine.js` — Scenario date, house-rule evaluation, and priority scoring
- `src/utils/actionHelper.js` — Rule-aware next-step guidance and customer draft replies
- `src/utils/tagFilters.js` — Quick-filter tab and rule predicates
- `src/utils/dataIO.js` — CSV import/export and merge utilities
- `src/components/` — Modular UI components (`HeaderBar`, `ClusterBanner`, `StatsStrip`, `VisualCharts`, `FilterBar`, `TicketList`, `TicketDetail`)

---

## Build Notes & AI Tools Used

- **Stack:** React, Vite, Lucide Icons, plain CSS, hosted on GitHub Pages.
- **AI Tools Used:** Gemini (for architecture planning, rule-engine modularization, UI/CSS iteration, and copy refinement).
- **Approximate Build Time:** ~3 hours (including triage logic, interactive workflow states, CSV import/export, and GitHub Pages deployment).

---

## Running Locally

```bash
npm install
npm run dev
```
