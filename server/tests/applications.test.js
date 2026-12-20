const request = require('supertest');
const createApp = require('../src/app');
const Application = require('../src/models/Application');
const { startTestDB, clearTestDB, stopTestDB } = require('./setup');

const app = createApp();
const api = '/api/applications';

beforeAll(startTestDB);
afterEach(clearTestDB);
afterAll(stopTestDB);

const create = (body) => request(app).post(api).send(body);

describe('POST /api/applications', () => {
  test('creates an application with defaults and an initial status-history entry', async () => {
    const res = await create({ company: 'Acme', role: 'SDE Intern' }).expect(201);

    expect(res.body.data).toMatchObject({
      company: 'Acme',
      role: 'SDE Intern',
      status: 'Applied',
      jobType: 'Internship',
      priority: 'Medium',
    });
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data._id).toBeUndefined();
    expect(res.body.data.statusHistory).toHaveLength(1);

    // Verify it was actually persisted.
    expect(await Application.countDocuments()).toBe(1);
  });

  test('returns 400 with field details for invalid input and saves nothing', async () => {
    const res = await create({ company: '', status: 'Hired' }).expect(400);

    expect(res.body.error.message).toBe('Validation failed');
    expect(res.body.error.details).toHaveProperty('company');
    expect(res.body.error.details).toHaveProperty('role');
    expect(res.body.error.details).toHaveProperty('status');
    expect(await Application.countDocuments()).toBe(0);
  });

  test('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post(api)
      .set('Content-Type', 'application/json')
      .send('{"company": "Acme",')
      .expect(400);
    expect(res.body.error.message).toMatch(/Malformed JSON/);
  });
});

describe('GET /api/applications', () => {
  beforeEach(async () => {
    await create({ company: 'Acme', role: 'Frontend Intern', status: 'Applied' });
    await create({ company: 'Globex', role: 'Backend Intern', status: 'Interview', location: 'Remote' });
    await create({ company: 'Initech', role: 'QA Intern', status: 'Rejected', jobType: 'Full-time' });
  });

  test('lists all applications with pagination metadata', async () => {
    const res = await request(app).get(api).expect(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.pagination).toEqual({ page: 1, limit: 10, total: 3, totalPages: 1 });
  });

  test('filters by status and jobType', async () => {
    const byStatus = await request(app).get(`${api}?status=Interview`).expect(200);
    expect(byStatus.body.data.map((a) => a.company)).toEqual(['Globex']);

    const byType = await request(app).get(`${api}?jobType=Full-time`).expect(200);
    expect(byType.body.data.map((a) => a.company)).toEqual(['Initech']);
  });

  test('filters by priority', async () => {
    await create({ company: 'Umbrella', role: 'ML Intern', priority: 'High' });
    await create({ company: 'Hooli', role: 'SRE Intern', priority: 'High' });
    await create({ company: 'Vandelay', role: 'Ops Intern', priority: 'Low' });

    const res = await request(app).get(`${api}?priority=High&sort=company`).expect(200);
    expect(res.body.data.map((a) => a.company)).toEqual(['Hooli', 'Umbrella']);
    expect(res.body.data.every((a) => a.priority === 'High')).toBe(true);
    expect(res.body.pagination.total).toBe(2);
  });

  test('searches company, role and location case-insensitively', async () => {
    const res = await request(app).get(`${api}?search=remote`).expect(200);
    expect(res.body.data.map((a) => a.company)).toEqual(['Globex']);
  });

  test('treats regex characters in search as plain text', async () => {
    const res = await request(app).get(`${api}?search=.*`).expect(200);
    expect(res.body.data).toHaveLength(0);
  });

  test('sorts by company ascending', async () => {
    const res = await request(app).get(`${api}?sort=company`).expect(200);
    expect(res.body.data.map((a) => a.company)).toEqual(['Acme', 'Globex', 'Initech']);
  });

  test('paginates results', async () => {
    const res = await request(app).get(`${api}?sort=company&limit=2&page=2`).expect(200);
    expect(res.body.data.map((a) => a.company)).toEqual(['Initech']);
    expect(res.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  test('rejects invalid filter and sort values', async () => {
    const res = await request(app).get(`${api}?status=Hired&sort=password`).expect(400);
    expect(res.body.error.details).toHaveProperty('status');
    expect(res.body.error.details).toHaveProperty('sort');
  });
});

describe('GET /api/applications/:id', () => {
  test('returns one application', async () => {
    const { body } = await create({ company: 'Acme', role: 'Intern' });
    const res = await request(app).get(`${api}/${body.data.id}`).expect(200);
    expect(res.body.data.company).toBe('Acme');
  });

  test('returns 400 for a malformed id and 404 for a missing one', async () => {
    await request(app).get(`${api}/not-an-id`).expect(400);
    await request(app).get(`${api}/507f1f77bcf86cd799439011`).expect(404);
  });
});

describe('PATCH /api/applications/:id', () => {
  test('updates fields and appends to status history only when status changes', async () => {
    const { body } = await create({ company: 'Acme', role: 'Intern' });
    const url = `${api}/${body.data.id}`;

    const notesOnly = await request(app).patch(url).send({ notes: 'Called HR' }).expect(200);
    expect(notesOnly.body.data.notes).toBe('Called HR');
    expect(notesOnly.body.data.statusHistory).toHaveLength(1);

    const moved = await request(app).patch(url).send({ status: 'Interview' }).expect(200);
    expect(moved.body.data.status).toBe('Interview');
    expect(moved.body.data.statusHistory.map((h) => h.status)).toEqual(['Applied', 'Interview']);

    const saved = await Application.findById(body.data.id);
    expect(saved.status).toBe('Interview');
  });

  test('ignores attempts to overwrite protected fields', async () => {
    const { body } = await create({ company: 'Acme', role: 'Intern' });
    const res = await request(app)
      .patch(`${api}/${body.data.id}`)
      .send({ priority: 'High', statusHistory: [] })
      .expect(200);
    expect(res.body.data.priority).toBe('High');
    expect(res.body.data.statusHistory).toHaveLength(1);
  });

  test('can clear a deadline', async () => {
    const { body } = await create({ company: 'Acme', role: 'Intern', deadline: '2030-01-01' });
    const res = await request(app).patch(`${api}/${body.data.id}`).send({ deadline: null }).expect(200);
    expect(res.body.data.deadline).toBeNull();
  });

  test('returns 409 instead of overwriting when the application changed since it was loaded', async () => {
    const { body } = await create({ company: 'Acme', role: 'Intern' });
    const url = `${api}/${body.data.id}`;

    // Simulate two overlapping PATCHes: request B loads the document, request A saves first.
    const stale = await Application.findById(body.data.id);
    await request(app).patch(url).send({ status: 'Interview' }).expect(200);

    const findById = jest.spyOn(Application, 'findById').mockResolvedValueOnce(stale);
    const res = await request(app).patch(url).send({ status: 'Rejected' }).expect(409);
    findById.mockRestore();

    expect(res.body.error.message).toMatch(/changed by another request/);
    const saved = await Application.findById(body.data.id);
    expect(saved.status).toBe('Interview');
    expect(saved.statusHistory.map((h) => h.status)).toEqual(['Applied', 'Interview']);
  });

  test('returns 400 for an empty or invalid update and 404 for a missing id', async () => {
    const { body } = await create({ company: 'Acme', role: 'Intern' });
    await request(app).patch(`${api}/${body.data.id}`).send({}).expect(400);
    await request(app).patch(`${api}/${body.data.id}`).send({ status: 'Hired' }).expect(400);
    await request(app).patch(`${api}/507f1f77bcf86cd799439011`).send({ notes: 'x' }).expect(404);
  });
});

describe('DELETE /api/applications/:id', () => {
  test('deletes an application, then 404s on repeat', async () => {
    const { body } = await create({ company: 'Acme', role: 'Intern' });
    await request(app).delete(`${api}/${body.data.id}`).expect(204);
    expect(await Application.countDocuments()).toBe(0);
    await request(app).delete(`${api}/${body.data.id}`).expect(404);
  });
});

describe('GET /api/applications/stats', () => {
  test('returns zeroed stats for an empty database', async () => {
    const res = await request(app).get(`${api}/stats`).expect(200);
    expect(res.body.data.total).toBe(0);
    expect(res.body.data.responseRate).toBe(0);
    expect(res.body.data.byStatus.Offer).toBe(0);
  });

  test('computes counts, active total, response rate and upcoming deadlines', async () => {
    const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    await create({ company: 'A', role: 'R', status: 'Wishlist', deadline: soon });
    await create({ company: 'B', role: 'R', status: 'Applied' });
    await create({ company: 'C', role: 'R', status: 'Interview' });
    await create({ company: 'D', role: 'R', status: 'Offer' });
    await create({ company: 'E', role: 'R', status: 'Rejected' });

    const { data } = (await request(app).get(`${api}/stats`).expect(200)).body;
    expect(data.total).toBe(5);
    expect(data.byStatus).toMatchObject({ Wishlist: 1, Applied: 1, Interview: 1, Offer: 1, Rejected: 1 });
    expect(data.active).toBe(2); // Applied + Interview
    expect(data.responseRate).toBe(50); // (Interview + Offer) / 4 submitted
    expect(data.upcomingDeadlines).toBe(1);
  });
});

describe('misc', () => {
  test('health check and unknown routes', async () => {
    const health = await request(app).get('/api/health').expect(200);
    expect(health.body.status).toBe('ok');
    const missing = await request(app).get('/api/nope').expect(404);
    expect(missing.body.error.message).toMatch(/Route not found/);
  });
});
