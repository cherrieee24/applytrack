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
- **Optimistic concurrency** is on: if two requests update the same application at the same time, the second gets **409 Conflict** instead of silently overwriting the first.

## REST API

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/health` | API + DB status | 200 |
| GET | `/applications` | List. Query: `status`, `jobType`, `priority`, `search`, `sort` (e.g. `-createdAt`, `company`), `page`, `limit` | 200 |
| GET | `/applications/stats` | Counts by status, active, responseRate, upcomingDeadlines | 200 |
| GET | `/applications/:id` | Get one | 200 |
| POST | `/applications` | Create (`company`, `role` required) | 201 |
| PATCH | `/applications/:id` | Partial update (409 if the application changed during the update) | 200 |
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

The API tests cover: create (with defaults and history), validation failures saving nothing, malformed JSON, listing with filters (status, job type, priority)/search/sort/pagination, regex-safe search, invalid query params, invalid and missing IDs, partial updates (history only grows on a status change), protected fields being ignored, clearing a deadline, concurrent-update conflicts (409), delete, and the stats calculation. **32 tests in total.**

**Manual test checklist (major workflows):** add → appears in list and stats update · submit an empty form → inline errors · invalid URL → error · edit → saved · change status from the card → history entry added · search / filter / sort / paginate · delete → confirm → removed · stop the API → UI shows "Cannot reach the server" with a Try again button.

## Screenshots

| Dashboard | Form validation | Mobile |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Form](docs/screenshots/form-validation.png) | ![Mobile](docs/screenshots/mobile.png) |

<!-- Demo video: add a Loom / YouTube / Google Drive link here -->

## AI development experience: Code0

I used the **Code0 (CodeZero AI IDE) VS Code extension** by Frigga Labs during development. I indexed the `applytrack` repository locally and worked in Code0's Chat with the **Code-Zero agent**, in the default "asks first" mode, so it showed its plan before changing any files. For each activity below, I checked the result myself before committing.

### 1. Understanding the request flow for `PATCH /api/applications/:id`
- **What I asked Code0:** Trace what happens when the client sends `PATCH /api/applications/:id`: which files and functions run, in order, and why the update uses `doc.set()` + `save()` instead of `findByIdAndUpdate`.
- **How it helped:** It read the client and server code and traced the full path with file and line links:
  - **Client:** `App.jsx` → `api.updateApplication` → `request()`.
  - **Server:** CORS → `express.json` → the router → `validateObjectId` → `validateBody` → the controller: `findById` → `set()` → `save()`.
  - **Model:** schema validation → the `pre('save')` hook that records status history → the `toJSON` transform.

  It explained that `findByIdAndUpdate` would skip the status-history hook and full document validation. It also **found a real risk**: two PATCHes arriving at the same time could overwrite each other's change, because `optimisticConcurrency` was off.
- **What I verified independently:** I opened each linked file (`routes/applicationRoutes.js`, `middleware/validate.js`, `controllers/applicationController.js`, `models/Application.js`) and confirmed the order and the reasoning.
- **Outcome:** I understood the update path well enough to explain it, and I turned the concurrency risk into activity 3.
- **Screenshots:** [part 1](docs/screenshots/code0-1-trace-patch-a.png), [part 2](docs/screenshots/code0-1-trace-patch-b.png)

### 2. Adding a test for the priority filter
- **What I asked Code0:** Add a Jest test that checks `GET /api/applications?priority=High` returns only high-priority applications, following the existing test style.
- **How it helped:** It wrote a `filters by priority` test. The shared test data is all `Medium` priority, so the test creates its own `High` and `Low` records, which lets it prove the filter excludes something. It also sorts by company so the expected order is fixed. It installed the dependencies and ran the suite.
- **What I verified independently:** I read the test, then ran `npm test` myself: **31/31 passing**.
- **Outcome:** Committed as `Add priority filter test and lock server dependencies (Code0)`. I also committed the `package-lock.json` that the install created, so everyone gets the same dependency versions.
- **Screenshots:** [the test](docs/screenshots/code0-2-priority-test.png), [suite passing](docs/screenshots/code0-2-tests-pass.png)

### 3. Fixing lost updates with optimistic concurrency
- **What I asked Code0:** Fix the lost-update risk it found in activity 1: enable `optimisticConcurrency` on the `Application` schema, return **409 Conflict** with a clear message on a `VersionError`, and add a test.
- **How it helped:**
  - **Schema:** turned on `optimisticConcurrency: true`.
  - **Error handler:** maps `VersionError` to a 409 with the message *"This application was changed by another request. Reload it and try again."*
  - **Test:** simulates an update made with an out-of-date copy of an application. It checks for the 409, that the first change is kept, and that no extra status-history entry is added.
  - **Proof:** Code0 also ran the new test with the protection turned off to show it fails, then turned it back on.
- **What I verified independently:** I reviewed the diff (3 files, small and focused) and ran the full suite myself: **32/32 passing**. The frontend already shows API error messages, so users see the 409 message without any UI change.
- **Outcome:** Committed as `Return 409 on concurrent updates via optimistic concurrency (Code0)`.
- **Screenshot:** [the change and its summary](docs/screenshots/code0-3-optimistic-concurrency.png)

### What I took away
Code0 was most useful for **understanding the system before changing it**: its trace of the update path is what revealed the concurrency bug. I treated its output as a proposal, not a final answer. I read every diff, and nothing was committed until I had run the tests myself.

## Known limitations

- **Single user, no authentication.** All applications are shared. Next step: JWT auth with a `userId` on each document.
- **Enum values exist in two places** (`server/src/constants.js` and `client/src/constants.js`) and must be kept in sync by hand. A shared package would remove the duplication.
- **Search uses a case-insensitive regex**, which can't use an index. That's fine at personal scale; a MongoDB text index or Atlas Search would be better for large datasets.
- **Dates are stored as UTC.** The date inputs work in whole days, so in a timezone far from UTC a date could display one day off.
- **No end-to-end browser tests in the repo** (the major workflows were checked manually; see the checklist above).
- **Stats ignore active filters**: they always describe the whole collection.
- **Conflict protection only covers the server side.** Two overlapping requests are caught, but the client doesn't send a version number. So if one person loads the edit form and someone else changes the same application before they save, the later save still wins. Sending the version (for example via an `If-Match` header) would close this gap.
- **`npm audit` reports warnings** in packages the project depends on, mostly the test tools. I left them alone, because `npm audit fix --force` can upgrade packages to versions that break the project.
