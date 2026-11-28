// Automated API tests. Run with: npm test
// They start the real app on a random port and call it with fetch(), using a temporary
// copy of the data file, so your real data/posts.json is never changed.

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let server;
let baseUrl;
let tempDir;
let dataFile;

/** Send a request and return { status, headers, body } where body is the parsed JSON. */
const call = async (method, url, body, extraHeaders = {}) => {
  const headers = { ...extraHeaders };
  let payload;
  if (body !== undefined) {
    payload = typeof body === 'string' ? body : JSON.stringify(body);
    if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(baseUrl + url, { method, headers, body: payload });
  const text = await response.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = undefined;
  }
  return { status: response.status, headers: response.headers, body: json };
};

const ids = (response) => response.body.data.map((post) => post.id);
const savedPosts = () => JSON.parse(fs.readFileSync(dataFile, 'utf8'));

const validPost = {
  title: '  Learning Node.js  ',
  content: 'Node lets you run JavaScript on the server.',
  author: 'Test Author',
  category: 'Tutorial',
};

before(async () => {
  // Use a temporary copy of the sample data
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-api-test-'));
  dataFile = path.join(tempDir, 'posts.json');
  fs.copyFileSync(path.join(__dirname, '..', 'data', 'posts.json'), dataFile);
  process.env.DATA_FILE = dataFile;
  process.env.LOG = 'off';

  const app = require('../app');
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Basic routes', () => {
  it('GET / returns a welcome message', async () => {
    const res = await call('GET', '/');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.endpoints);
  });

  it('unknown URL returns 404 as JSON', async () => {
    const res = await call('GET', '/nope');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.match(res.body.error.message, /Route not found/);
  });

  it('unsupported method on a known URL returns 404 as JSON', async () => {
    const res = await call('POST', '/posts/1', {});
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});

describe('GET /posts (read all, search, filter, pagination)', () => {
  it('returns all posts, newest first, with pagination info', async () => {
    const res = await call('GET', '/posts');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.deepEqual(ids(res), [3, 2, 1]);
    assert.deepEqual(res.body.pagination, { page: 1, limit: 10, totalItems: 3, totalPages: 1 });
  });

  it('sort=oldest reverses the order', async () => {
    const res = await call('GET', '/posts?sort=oldest');
    assert.deepEqual(ids(res), [1, 2, 3]);
  });

  it('paginates with page and limit', async () => {
    const first = await call('GET', '/posts?limit=2');
    assert.deepEqual(ids(first), [3, 2]);
    assert.equal(first.body.pagination.totalPages, 2);

    const second = await call('GET', '/posts?limit=2&page=2');
    assert.deepEqual(ids(second), [1]);
  });

  it('a page beyond the last page returns an empty list', async () => {
    const res = await call('GET', '/posts?page=5');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, []);
  });

  it('filters by category (case-insensitive)', async () => {
    const res = await call('GET', '/posts?category=BACKEND');
    assert.deepEqual(ids(res), [3, 1]);
  });

  it('filters by author (case-insensitive)', async () => {
    const res = await call('GET', '/posts?author=meera%20iyer');
    assert.deepEqual(ids(res), [2]);
  });

  it('searches the title and content', async () => {
    const res = await call('GET', '/posts?search=Middleware');
    assert.deepEqual(ids(res), [3]);
  });

  it('combines filters', async () => {
    const res = await call('GET', '/posts?category=backend&search=express');
    assert.deepEqual(ids(res), [3, 1]);
  });

  for (const query of ['page=0', 'page=abc', 'limit=0', 'limit=101', 'sort=random', 'page=1&page=2']) {
    it(`rejects invalid query "${query}" with 400`, async () => {
      const res = await call('GET', `/posts?${query}`);
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.ok(res.body.error.details.length > 0);
    });
  }
});

describe('GET /posts/:id (read one)', () => {
  it('returns the post', async () => {
    const res = await call('GET', '/posts/1');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.id, 1);
    assert.equal(res.body.data.title, 'Getting Started with Express.js');
  });

  it('returns 404 when the post does not exist', async () => {
    const res = await call('GET', '/posts/999');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.match(res.body.error.message, /999/);
  });

  for (const id of ['abc', '0', '-1', '1.5']) {
    it(`returns 400 for invalid id "${id}"`, async () => {
      const res = await call('GET', `/posts/${id}`);
      assert.equal(res.status, 400);
    });
  }
});

describe('POST /posts (create)', () => {
  it('creates a post and returns 201 with a Location header', async () => {
    const res = await call('POST', '/posts', validPost);
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.id, 4);
    assert.equal(res.body.data.title, 'Learning Node.js'); // whitespace trimmed
    assert.equal(res.body.data.author, 'Test Author');
    assert.ok(!Number.isNaN(Date.parse(res.body.data.createdAt)));
    assert.equal(res.body.data.updatedAt, undefined);
    assert.equal(res.headers.get('location'), '/posts/4');
  });

  it('saves the post to the JSON file', async () => {
    assert.equal(savedPosts().length, 4);
    assert.equal(savedPosts()[3].title, 'Learning Node.js');
  });

  it('the new post can be read back', async () => {
    const res = await call('GET', '/posts/4');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.category, 'Tutorial');
  });

  it('accepts a Content-Type with a charset', async () => {
    const res = await call('POST', '/posts', validPost, { 'Content-Type': 'application/json; charset=utf-8' });
    assert.equal(res.status, 201);
    await call('DELETE', `/posts/${res.body.data.id}`);
  });

  it('rejects a body with missing fields and lists every problem', async () => {
    const res = await call('POST', '/posts', {});
    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, 'Validation failed');
    assert.deepEqual(res.body.error.details.map((d) => d.field).sort(), ['author', 'category', 'content', 'title']);
  });

  it('rejects fields that are not strings', async () => {
    const res = await call('POST', '/posts', { ...validPost, title: 123 });
    assert.equal(res.status, 400);
    assert.match(res.body.error.details[0].message, /must be a string/);
  });

  it('rejects empty or whitespace-only fields', async () => {
    const res = await call('POST', '/posts', { ...validPost, content: '   ' });
    assert.equal(res.status, 400);
    assert.match(res.body.error.details[0].message, /cannot be empty/);
  });

  it('rejects a title that is too long', async () => {
    const res = await call('POST', '/posts', { ...validPost, title: 'a'.repeat(151) });
    assert.equal(res.status, 400);
    assert.match(res.body.error.details[0].message, /at most 150/);
  });

  it('rejects unknown fields such as id', async () => {
    const res = await call('POST', '/posts', { ...validPost, id: 99 });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.details[0].field, 'id');
  });

  it('rejects a body that is not a JSON object', async () => {
    const res = await call('POST', '/posts', []);
    assert.equal(res.status, 400);
    assert.match(res.body.error.message, /JSON object/);
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await call('POST', '/posts', '{ "title": oops');
    assert.equal(res.status, 400);
    assert.match(res.body.error.message, /Invalid JSON/);
  });

  it('rejects a non-JSON Content-Type with 415', async () => {
    const res = await call('POST', '/posts', 'title=hello', { 'Content-Type': 'text/plain' });
    assert.equal(res.status, 415);
  });

  it('does not save anything when validation fails', async () => {
    assert.equal(savedPosts().length, 4);
  });
});

describe('PUT and PATCH /posts/:id (update)', () => {
  it('updates only the fields that were sent', async () => {
    const before = (await call('GET', '/posts/1')).body.data;
    const res = await call('PUT', '/posts/1', { title: 'Updated Title' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.title, 'Updated Title');
    assert.equal(res.body.data.author, before.author);
    assert.equal(res.body.data.createdAt, before.createdAt);
    assert.ok(res.body.data.updatedAt);
    assert.equal(savedPosts().find((p) => p.id === 1).title, 'Updated Title');
  });

  it('can update author and category together', async () => {
    const res = await call('PUT', '/posts/2', { author: 'New Author', category: 'Updated' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.author, 'New Author');
    assert.equal(res.body.data.category, 'Updated');
  });

  it('PATCH works the same way', async () => {
    const res = await call('PATCH', '/posts/3', { content: 'Edited content' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.content, 'Edited content');
  });

  it('rejects an empty body', async () => {
    const res = await call('PUT', '/posts/1', {});
    assert.equal(res.status, 400);
    assert.match(res.body.error.details[0].message, /at least one/);
  });

  it('rejects attempts to change id or createdAt', async () => {
    const res = await call('PUT', '/posts/1', { id: 50, createdAt: '2000-01-01' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.details.length, 2);
  });

  it('rejects an empty title', async () => {
    const res = await call('PUT', '/posts/1', { title: '' });
    assert.equal(res.status, 400);
  });

  it('returns 404 when the post does not exist', async () => {
    const res = await call('PUT', '/posts/999', { title: 'Nope' });
    assert.equal(res.status, 404);
  });

  it('returns 400 for an invalid id', async () => {
    const res = await call('PUT', '/posts/abc', { title: 'Nope' });
    assert.equal(res.status, 400);
  });
});

describe('DELETE /posts/:id', () => {
  it('deletes a post and returns it', async () => {
    const res = await call('DELETE', '/posts/4');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.id, 4);
  });

  it('the deleted post is gone', async () => {
    const res = await call('GET', '/posts/4');
    assert.equal(res.status, 404);
    assert.equal(savedPosts().length, 3);
  });

  it('deleting it again returns 404', async () => {
    const res = await call('DELETE', '/posts/4');
    assert.equal(res.status, 404);
  });

  it('returns 400 for an invalid id', async () => {
    const res = await call('DELETE', '/posts/abc');
    assert.equal(res.status, 400);
  });
});

describe('Concurrency', () => {
  it('simultaneous creates all succeed and get unique ids', async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, (_, i) => call('POST', '/posts', { ...validPost, title: `Parallel ${i}` }))
    );
    assert.ok(responses.every((r) => r.status === 201));

    const newIds = responses.map((r) => r.body.data.id);
    assert.equal(new Set(newIds).size, 5);
    assert.equal(savedPosts().length, 8);
  });
});
