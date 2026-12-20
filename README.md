# ApplyTrack: Job & Internship Application Tracker

A full-stack **MERN** app that helps students and job seekers keep track of every application they send: where they applied, what stage each one is at, upcoming deadlines, and how they are doing overall.

## The problem

During placement season, students apply to dozens of internships and jobs on many portals (LinkedIn, Internshala, company career pages, campus drives). The details end up scattered across emails, spreadsheets and memory, so deadlines get missed, follow-ups are forgotten, and there's no clear picture of progress.

ApplyTrack gives one place to record each application, move it through a hiring pipeline, and see what needs attention.

## Features

| Area | What it does |
|---|---|
| **Create / edit / delete** | Add an application with company, role, status, job type, priority, location, posting link, applied date, deadline and notes. Delete asks for confirmation first. |
| **Pipeline status** | Seven stages: Wishlist → Applied → Assessment → Interview → Offer / Rejected / Withdrawn. You can change status from the card in one click. |
| **Status history** | Every status change is saved with a timestamp (audit trail), shown on each card. |
| **Search, filter, sort** | Search across company/role/location as you type (debounced), filter by status and job type, and sort by newest, oldest, applied date, deadline or company. |
| **Pagination** | Server-side pagination (`page`, `limit`, max 50 per page). |
| **Dashboard stats** | Total, active, interviews, offers, **response rate**, and how many deadlines are due this week, all computed with a MongoDB aggregation. |
| **Deadline alerts** | Cards show "Due in 3 days", "Due today" or "Overdue". |
| **Validation** | The client checks input for instant feedback, and the server validates everything again on its own. Field errors from the API appear next to the matching input. |
| **Error handling** | Consistent JSON error format, 400/404/413/500 handling, malformed-JSON handling, a friendly "cannot reach server" message, and protection against out-of-order responses (stale requests are aborted). |
| **Responsive UI** | Works on desktop and mobile. |

## Tech stack

- **MongoDB** with **Mongoose**: schema, enum validation, indexes, pre-save hook, aggregation
- **Express.js**: REST API, layered into routes → middleware → controllers → models
- **React 18** (Vite): function components and hooks, no UI library
- **Node.js** 18+
- **Testing:** Jest, Supertest and mongodb-memory-server (API); Vitest (frontend utilities)

## Architecture

```
React (Vite, :5173)  ──/api (proxied in dev)──▶  Express (:5000)  ──Mongoose──▶  MongoDB
```

```
applytrack/
├── server/
│   ├── src/
│   │   ├── app.js                 # Express app factory (imported by tests, no port)
│   │   ├── server.js              # Connects to DB, starts the server, graceful shutdown
│   │   ├── constants.js           # Enums & limits shared by model and validator
│   │   ├── config/                # env loading, DB connection
│   │   ├── models/Application.js  # Mongoose schema + status-history hook + indexes
│   │   ├── validators/            # Pure validation/sanitising function (whitelists fields)
│   │   ├── middleware/            # validateBody, validateObjectId, notFound, errorHandler
│   │   ├── controllers/           # Request handlers (list/filter/paginate, stats, CRUD)
│   │   ├── routes/                # /api/applications routes
│   │   └── utils/                 # ApiError, asyncHandler
│   ├── scripts/seed.js            # Sample data
│   └── tests/                     # Unit + integration tests (in-memory MongoDB)
├── client/
│   └── src/
│       ├── api/applications.js    # fetch wrapper with typed errors
│       ├── components/            # StatsBar, Toolbar, ApplicationCard, ApplicationForm, Modal, ...
│       ├── hooks/useDebouncedValue.js
│       ├── utils/                 # formatting + form validation (+ tests)
│       └── App.jsx                # State, data loading, handlers
└── docs/screenshots/
```

**Design decisions**

- **`app.js` is separate from `server.js`**, so Supertest can test the real app against an in-memory database without opening a port.
- **Updates use `doc.set()` + `save()`** rather than `findByIdAndUpdate`, so schema validators and the status-history hook run on every update.
- **Validation is whitelist-based**: unknown fields such as `statusHistory` or `_id` are dropped, so clients can't overwrite them.
- **Search input is regex-escaped**, so typing `.*` searches for those characters literally instead of matching everything.
- **Sort fields are whitelisted**, so clients can only sort on known fields.

## REST API

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/health` | API + DB status | 200 |
| GET | `/applications` | List. Query: `status`, `jobType`, `priority`, `search`, `sort` (e.g. `-createdAt`, `company`), `page`, `limit` | 200 |
| GET | `/applications/stats` | Counts by status, active, responseRate, upcomingDeadlines | 200 |
| GET | `/applications/:id` | Get one | 200 |
| POST | `/applications` | Create (`company`, `role` required) | 201 |
| PATCH | `/applications/:id` | Partial update | 200 |
| DELETE | `/applications/:id` | Delete | 204 |

Every error response looks like this:

```json
{ "error": { "message": "Validation failed", "details": { "role": "role is required" } } }
```

## Setup & installation

**Prerequisites:** Node.js 18+ and MongoDB, either running locally (`mongodb://127.0.0.1:27017`) or a free MongoDB Atlas cluster.

```bash
git clone <your-repo-url>
cd applytrack

# Backend
cd server
cp .env.example .env        # set MONGODB_URI if you use Atlas
npm install

# Frontend
cd ../client
npm install
```

## Running the application

In two terminals:

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run seed      # optional: loads sample applications
npm run dev

# Terminal 2: UI on http://localhost:5173
cd client
npm run dev
```

Open **http://localhost:5173**. In development, Vite forwards `/api` to the Express server, so no CORS setup is needed. For a deployment where the two run on separate hosts, set `VITE_API_URL` in the client and `CLIENT_ORIGIN` in the server.

## Testing

```bash
cd server && npm test     # validator unit tests + API integration tests (in-memory MongoDB)
cd client && npm test     # form validation & date formatting tests
```

The API tests cover: create (with defaults and history), validation failures saving nothing, malformed JSON, listing with filters/search/sort/pagination, regex-safe search, invalid query params, invalid and missing IDs, partial updates (history only grows on a status change), protected fields being ignored, clearing a deadline, delete, and the stats calculation.

**Manual test checklist (major workflows):** add → appears in list and stats update · submit an empty form → inline errors · invalid URL → error · edit → saved · change status from the card → history entry added · search / filter / sort / paginate · delete → confirm → removed · stop the API → UI shows "Cannot reach the server" with a Try again button.

## Screenshots

| Dashboard | Form validation | Mobile |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Form](docs/screenshots/form-validation.png) | ![Mobile](docs/screenshots/mobile.png) |

<!-- Demo video: add a Loom / YouTube / Google Drive link here -->

## AI development experience: Code0

<!--
  Fill this section in with what you ACTUALLY did in Code0 while building or working on the project.
  Reviewers will compare it with your commits and may ask you about it.
  For each activity: what you asked, what Code0 produced, what you checked or changed yourself, and the outcome.
-->

I used the **Code0 VS Code extension** during development for the activities below.

### 1. _<Activity title, e.g. "Understanding the request flow">_
- **What I asked Code0:** …
- **How it helped:** …
- **What I verified independently:** …
- **Outcome:** …

### 2. _<Activity title>_
- **What I asked Code0:** …
- **How it helped:** …
- **What I verified independently:** …
- **Outcome:** …

### 3. _<Activity title>_
- **What I asked Code0:** …
- **How it helped:** …
- **What I verified independently:** …
- **Outcome:** …

<!-- Add 4 and 5 if you have them -->

## Known limitations

- **Single user, no authentication.** All applications are shared. Next step: JWT auth with a `userId` on each document.
- **Enum values exist in two places** (`server/src/constants.js` and `client/src/constants.js`) and must be kept in sync by hand. A shared package would remove the duplication.
- **Search uses a case-insensitive regex**, which can't use an index. That's fine at personal scale; a MongoDB text index or Atlas Search would be better for large datasets.
- **Dates are stored as UTC.** The date inputs work in whole days, so in a timezone far from UTC a date could display one day off.
- **No end-to-end browser tests in the repo** (the major workflows were checked manually; see the checklist above).
- **Stats ignore active filters**: they always describe the whole collection.
