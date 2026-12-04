# Digital Village | Smart Village Digital Bridge

A rural digital empowerment web portal separated into clean HTML, CSS, JavaScript, and a zero-dependency Node.js REST backend with persistent JSON storage.

## Project Structure

- `index.html` — Responsive portal layout (Hero, Welfare Schemes, CSC Digital Services, Education & Skills, Rural Jobs / MGNREGA / SHG Haat, Village Bulletin & Mandi Rates)
- `style.css` — Tailwind CSS styles + interactive modal/form/toast styles
- `script.js` — Client-side interactivity connected to `/api/*` endpoints (with static fallback)
- `server.js` — Node.js HTTP server & REST API (`/api/*`)
- `data/` — JSON data stores:
  - `schemes.json` (12 government schemes + eligibility criteria + bookmarks)
  - `services.json` (8 CSC services, CSC kiosk directory, Bhulekh land records)
  - `courses.json` (6 rural skill courses, lesson outlines, quizzes)
  - `employment.json` (6 local jobs, MGNREGA job card records, Women SHG Haat products)
  - `village-board.json` (Mandi APMC rates, IMD weather advisory, Gram Sabha notices, emergency helplines)
  - `submissions.json` (Citizen applications, Gram Jansunwai grievances, e-Sanjeevani appointments, SHG orders, skill certificates)

## Run Locally

```bash
node server.js
```

Then open `http://localhost:3000`.

### Sample Test References
- **Track Status**: `GS-2026-1001`, `GS-2026-1002`, `GS-2026-1003`
- **Bhulekh Khasra Lookup**: `248/2`, `315/1`, `112`
- **MGNREGA Job Card**: `UP-04-112-001`, `UP-04-112-002`, `UP-04-112-003`
- **Utility Bill Payment**: `UPCL-101`, `UPCL-102`, `UPCL-103`
