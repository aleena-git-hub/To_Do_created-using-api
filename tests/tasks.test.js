const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const { resetTasks } = require('../src/store/taskStore');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

beforeEach(() => {
  resetTasks();
});

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  return { status: response.status, body };
}

describe('Tasks CRUD API with Pagination, Filtering & Sorting', () => {
  it('GET /tasks returns paginated structure initially', async () => {
    const res = await request('/tasks');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.tasks, []);
    assert.deepEqual(res.body.pagination, {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });

  it('POST /tasks creates a task and returns 201', async () => {
    const res = await request('/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Write documentation',
        description: 'Add README with curl examples',
      }),
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.id, 1);
    assert.equal(res.body.title, 'Write documentation');
    assert.equal(res.body.description, 'Add README with curl examples');
    assert.equal(res.body.completed, false);
    assert.ok(res.body.createdAt);
    assert.ok(res.body.updatedAt);
  });

  it('POST /tasks returns 400 when required fields are missing or invalid', async () => {
    const res = await request('/tasks', {
      method: 'POST',
      body: JSON.stringify({ title: '   ', completed: 'yes' }),
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Validation failed');
    assert.equal(res.body.details.length, 3);
  });

  it('GET /tasks/:id returns a specific task or 404 when not found', async () => {
    await request('/tasks', {
      method: 'POST',
      body: JSON.stringify({ title: 'Task 1', description: 'First task' }),
    });

    const found = await request('/tasks/1');
    assert.equal(found.status, 200);
    assert.equal(found.body.title, 'Task 1');

    const missing = await request('/tasks/999');
    assert.equal(missing.status, 404);
    assert.match(missing.body.error, /not found/i);
  });

  it('GET /tasks/:id returns 400 for non-numeric or zero ID', async () => {
    const nonNumeric = await request('/tasks/abc');
    assert.equal(nonNumeric.status, 400);

    const zeroId = await request('/tasks/0');
    assert.equal(zeroId.status, 400);
  });

  it('PUT /tasks/:id updates an existing task and returns 404 when missing', async () => {
    await request('/tasks', {
      method: 'POST',
      body: JSON.stringify({ title: 'Draft API', description: 'Initial version' }),
    });

    const updated = await request('/tasks/1', {
      method: 'PUT',
      body: JSON.stringify({
        title: 'Finalize API',
        description: 'Add pagination and sorting',
        completed: true,
      }),
    });

    assert.equal(updated.status, 200);
    assert.equal(updated.body.id, 1);
    assert.equal(updated.body.title, 'Finalize API');
    assert.equal(updated.body.completed, true);

    const missing = await request('/tasks/42', {
      method: 'PUT',
      body: JSON.stringify({ title: 'Test', description: 'Does not exist' }),
    });
    assert.equal(missing.status, 404);
  });

  it('DELETE /tasks/:id deletes a task and returns 404 on subsequent fetch', async () => {
    await request('/tasks', {
      method: 'POST',
      body: JSON.stringify({ title: 'Temp task', description: 'To be deleted' }),
    });

    const deleted = await request('/tasks/1', { method: 'DELETE' });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.task.id, 1);

    const afterDelete = await request('/tasks/1');
    assert.equal(afterDelete.status, 404);
  });

  it('supports pagination, filtering, sorting, and 404 on unmatched search', async () => {
    const samples = [
      { title: 'Charlie', description: 'Third alpha', completed: false },
      { title: 'Alpha', description: 'First alpha', completed: true },
      { title: 'Bravo', description: 'Second beta', completed: false },
      { title: 'Delta', description: 'Fourth beta', completed: true },
    ];

    for (const item of samples) {
      await request('/tasks', {
        method: 'POST',
        body: JSON.stringify(item),
      });
    }

    const page2 = await request('/tasks?page=2&limit=2&sortBy=title&order=asc');
    assert.equal(page2.status, 200);
    assert.deepEqual(
      page2.body.tasks.map((t) => t.title),
      ['Charlie', 'Delta']
    );
    assert.equal(page2.body.pagination.total, 4);
    assert.equal(page2.body.pagination.totalPages, 2);
    assert.equal(page2.body.pagination.hasPrevPage, true);
    assert.equal(page2.body.pagination.hasNextPage, false);

    const filtered = await request('/tasks?completed=false&search=beta&sortBy=id&order=desc');
    assert.equal(filtered.status, 200);
    assert.deepEqual(
      filtered.body.tasks.map((t) => t.title),
      ['Bravo']
    );

    const sortActiveFirst = await request('/tasks?sortBy=active&order=asc');
    assert.equal(sortActiveFirst.status, 200);
    assert.deepEqual(
      sortActiveFirst.body.tasks.map((t) => t.completed),
      [false, false, true, true]
    );

    const sortCompletedFirst = await request('/tasks?sortBy=completed&order=asc');
    assert.equal(sortCompletedFirst.status, 200);
    assert.deepEqual(
      sortCompletedFirst.body.tasks.map((t) => t.completed),
      [true, true, false, false]
    );

    const searchNotFound = await request('/tasks?search=nonexistent');
    assert.equal(searchNotFound.status, 404);
    assert.equal(searchNotFound.body.error, 'Not found');

    const badQuery = await request('/tasks?page=0&sortBy=unknown');
    assert.equal(badQuery.status, 400);
  });

  it('returns 400 for malformed JSON payloads and 404 for unknown routes', async () => {
    const badJson = await request('/tasks', {
      method: 'POST',
      body: '{bad json',
    });
    assert.equal(badJson.status, 400);
    assert.equal(badJson.body.error, 'Invalid JSON payload.');

    const unknownRoute = await request('/unknown');
    assert.equal(unknownRoute.status, 404);
  });

  it('serves the frontend at GET / and API metadata at GET /api', async () => {
    const htmlRes = await fetch(`${baseUrl}/`);
    const html = await htmlRes.text();
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type') || '', /text\/html/);
    assert.match(html, /<title>Task Manager/);
    assert.equal(html.includes('Per page'), false);

    const apiRes = await request('/api');
    assert.equal(apiRes.status, 200);
    assert.equal(apiRes.body.name, 'Task Manager REST API');
  });
});
