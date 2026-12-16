const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const swCode = fs.readFileSync(path.join(__dirname, '../public/appVideo/sw.js'), 'utf8');

function makeWorker(fetchImpl, cachedResponse = null) {
  const handlers = {};
  const stored = [];
  const cache = {
    put: async (request, response) => stored.push({ request, response }),
    match: async () => cachedResponse
  };
  const caches = {
    open: async () => cache,
    match: async () => cachedResponse
  };
  vm.runInNewContext(swCode, {
    self: { addEventListener: (name, handler) => { handlers[name] = handler; } },
    caches,
    fetch: fetchImpl,
    URL
  });
  return {
    stored,
    async request(url) {
      let responsePromise;
      handlers.fetch({
        request: { url, method: 'GET', mode: 'cors', destination: '', headers: new Headers() },
        respondWith: promise => { responsePromise = promise; }
      });
      return responsePromise;
    }
  };
}

test('video catalog uses fresh network response and caches it', async () => {
  const fresh = new Response('new catalog', { status: 200 });
  const worker = makeWorker(async () => fresh, new Response('old catalog'));
  const response = await worker.request('https://example.com/appVideo/videos.json?v=5.5.8');
  assert.equal(await response.text(), 'new catalog');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(worker.stored.length, 1);
});

test('video catalog falls back to cached copy on network error or server failure', async () => {
  for (const fetchImpl of [
    async () => { throw new Error('offline'); },
    async () => new Response('server error', { status: 503 })
  ]) {
    const worker = makeWorker(fetchImpl, new Response('old catalog'));
    const response = await worker.request('https://example.com/appVideo/videos.json?v=5.5.8');
    assert.equal(await response.text(), 'old catalog');
  }
});
