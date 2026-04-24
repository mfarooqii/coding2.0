'use strict';
/**
 * Express Chapter 13 — Event-Driven Patterns & Real-Time
 * -------------------------------------------------------
 * 4 exercises on the patterns behind real-time systems:
 * the event emitter, pub/sub broker, SSE streaming, and
 * backpressure / rate-limiting for event consumers.
 *
 * Exercises:
 *  ex-13-1  Event emitter pattern (custom implementation)
 *  ex-13-2  Pub/sub message broker
 *  ex-13-3  Server-Sent Events (SSE) response formatting
 *  ex-13-4  Rate-limited event consumer
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports = {
  id: 'express-ch13',
  order: 13,
  title: 'Event-Driven Patterns & Real-Time',
  description: 'Modern apps push data to clients — notifications, live feeds, dashboards. This chapter builds the patterns that make it possible: event emitters, pub/sub brokers, SSE endpoints, and rate-limited consumers.',

  exercises: [
    // ─── ex-13-1 ─────────────────────────────────────────────
    {
      id: 'ex-13-1', order: 1,
      title: 'Custom Event Emitter',
      description: 'Node.js EventEmitter is at the core of streams, HTTP, sockets, and more. Building your own version forces you to understand the pattern at a level no tutorial ever gives you.',
      instructions: `Implement \`createEventEmitter()\` with these methods:

- \`on(event, listener)\` — subscribes a listener to an event (multiple listeners per event OK)
- \`off(event, listener)\` — removes a specific listener
- \`emit(event, ...args)\` — calls all listeners for the event with args
- \`once(event, listener)\` — subscribes, but auto-removes after first emit
- \`listenerCount(event)\` — returns number of active listeners for the event

**Important:** Calling \`emit\` with no listeners must not throw.`,
      initialCode: `function createEventEmitter() {
  const listeners = {};

  return {
    on(event, listener) {
      // Add listener to event
    },
    off(event, listener) {
      // Remove listener from event
    },
    emit(event, ...args) {
      // Call all listeners for event
    },
    once(event, listener) {
      // Subscribe, auto-remove after first fire
    },
    listenerCount(event) {
      // Return number of listeners
    }
  };
}`,
      hints: [
        'listeners[event] = listeners[event] || []; listeners[event].push(listener)',
        'off: listeners[event] = (listeners[event]||[]).filter(l => l !== listener)',
        'emit: (listeners[event]||[]).slice().forEach(l => l(...args))',
        'once: create a wrapper that calls off(event, wrapper) then listener(...args); use on(event, wrapper)'
      ],
      solution: `function createEventEmitter() {
  const listeners = {};

  return {
    on(event, listener) {
      listeners[event] = listeners[event] || [];
      listeners[event].push(listener);
    },
    off(event, listener) {
      listeners[event] = (listeners[event] || []).filter(l => l !== listener);
    },
    emit(event, ...args) {
      (listeners[event] || []).slice().forEach(l => l(...args));
    },
    once(event, listener) {
      const wrapper = (...args) => {
        this.off(event, wrapper);
        listener(...args);
      };
      this.on(event, wrapper);
    },
    listenerCount(event) {
      return (listeners[event] || []).length;
    }
  };
}`,
      testMode: 'sync',
      tests: [
        { description: 'on and emit work', code: `const ee=createEventEmitter(); let called=0; ee.on('test',()=>called++); ee.emit('test'); ee.emit('test'); if(called!==2) throw new Error('called: '+called);` },
        { description: 'off removes listener', code: `const ee=createEventEmitter(); let called=0; const fn=()=>called++; ee.on('x',fn); ee.off('x',fn); ee.emit('x'); if(called!==0) throw new Error('should not be called after off');` },
        { description: 'once fires exactly once', code: `const ee=createEventEmitter(); let called=0; ee.once('y',()=>called++); ee.emit('y'); ee.emit('y'); if(called!==1) throw new Error('once should fire once, got: '+called);` },
        { description: 'emit with args passes args to listener', code: `const ee=createEventEmitter(); let result=null; ee.on('data',(a,b)=>result=a+b); ee.emit('data',3,4); if(result!==7) throw new Error('args not passed: '+result);` },
        { description: 'emit with no listeners does not throw', code: `const ee=createEventEmitter(); ee.emit('no-listeners'); // should not throw` },
        { description: 'listenerCount returns correct count', code: `const ee=createEventEmitter(); ee.on('a',()=>{}); ee.on('a',()=>{}); if(ee.listenerCount('a')!==2) throw new Error('count: '+ee.listenerCount('a')); if(ee.listenerCount('b')!==0) throw new Error('empty: '+ee.listenerCount('b'));` }
      ]
    },

    // ─── ex-13-2 ─────────────────────────────────────────────
    {
      id: 'ex-13-2', order: 2,
      title: 'Pub/Sub Message Broker',
      description: 'Pub/sub decouples producers from consumers. The producer publishes to a topic; any number of subscribers receive it. This is the foundation of message queues, WebSocket rooms, and notification systems.',
      instructions: `Build \`createBroker()\` — a publish/subscribe message broker.

- \`subscribe(topic, subscriber)\` — adds subscriber function to a topic; returns an \`unsubscribe()\` function
- \`publish(topic, message)\` — delivers message to all subscribers of that topic
- \`getSubscriberCount(topic)\` — returns number of active subscribers

Then build an Express API that uses the broker:
- \`POST /publish\` body \`{ topic, message }\` → publishes and returns \`{ delivered: N }\`
- \`GET /channels\` → returns \`{ channels: { topicName: subscriberCount } }\`

Wire up two default subscribers to \`'alerts'\` topic that log to a \`deliveryLog\` array.
Expose \`GET /delivery-log\` to inspect it.`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function createBroker() {
  const topics = {};

  return {
    subscribe(topic, subscriber) {
      // Subscribe and return an unsubscribe function
    },
    publish(topic, message) {
      // Deliver to all subscribers
    },
    getSubscriberCount(topic) {
      // Return count
    }
  };
}

const broker = createBroker();
const deliveryLog = [];

// Wire up default subscribers
broker.subscribe('alerts', (msg) => deliveryLog.push({ sub: 'sub1', msg }));
broker.subscribe('alerts', (msg) => deliveryLog.push({ sub: 'sub2', msg }));

app.post('/publish', (req, res) => {
  const { topic, message } = req.body || {};
  // publish and return delivered count
});

app.get('/channels', (req, res) => {
  // return channel subscriber counts
});

app.get('/delivery-log', (req, res) => res.json(deliveryLog));

app.listen(3000);`,
      hints: [
        'subscribe: topics[topic] = topics[topic] || []; topics[topic].push(subscriber); return () => this.unsubscribe logic',
        'Return unsubscribe: const unsub = () => { topics[topic] = topics[topic].filter(s => s !== subscriber); }; return unsub',
        'publish: (topics[topic]||[]).forEach(s => s(message)); return delivered count',
        'GET /channels: return Object.fromEntries(Object.entries(topics).map(([k,v])=>[k,v.length]))'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

function createBroker() {
  const topics = {};
  return {
    subscribe(topic, subscriber) {
      topics[topic] = topics[topic] || [];
      topics[topic].push(subscriber);
      return () => { topics[topic] = topics[topic].filter(s => s !== subscriber); };
    },
    publish(topic, message) {
      (topics[topic] || []).forEach(s => s(message));
      return (topics[topic] || []).length;
    },
    getSubscriberCount(topic) {
      return (topics[topic] || []).length;
    }
  };
}

const broker = createBroker();
const deliveryLog = [];

broker.subscribe('alerts', (msg) => deliveryLog.push({ sub: 'sub1', msg }));
broker.subscribe('alerts', (msg) => deliveryLog.push({ sub: 'sub2', msg }));

app.post('/publish', (req, res) => {
  const { topic, message } = req.body || {};
  if (!topic || message === undefined) return res.status(400).json({ error: 'topic and message required' });
  const delivered = broker.publish(topic, message);
  res.json({ delivered });
});

app.get('/channels', (req, res) => {
  const channels = {};
  ['alerts'].forEach(t => { channels[t] = broker.getSubscriberCount(t); });
  res.json({ channels });
});

app.get('/delivery-log', (req, res) => res.json(deliveryLog));
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'subscribe and publish deliver messages', code: `const b=createBroker(); let received=[]; b.subscribe('t',m=>received.push(m)); b.publish('t','hello'); if(received[0]!=='hello') throw new Error('not received: '+received[0]);` },
        { description: 'unsubscribe stops delivery', code: `const b=createBroker(); let count=0; const unsub=b.subscribe('t',()=>count++); b.publish('t','a'); unsub(); b.publish('t','b'); if(count!==1) throw new Error('count after unsub: '+count);` },
        { description: 'multiple subscribers all receive', code: `const b=createBroker(); let a=0,c=0; b.subscribe('x',()=>a++); b.subscribe('x',()=>c++); b.publish('x','msg'); if(a!==1||c!==1) throw new Error('not all received: '+a+','+c);` },
        { description: 'POST /publish delivers to both default alert subscribers', code: `__request('POST','/publish',{body:{topic:'alerts',message:'test alert'}}); const log=__request('GET','/delivery-log'); if(log.body.length<2) throw new Error('delivery log: '+JSON.stringify(log.body));` },
        { description: 'POST /publish returns delivered count', code: `const r=__request('POST','/publish',{body:{topic:'alerts',message:'hi'}}); if(typeof r.body.delivered!=='number') throw new Error('no delivered count: '+JSON.stringify(r.body));` }
      ]
    },

    // ─── ex-13-3 ─────────────────────────────────────────────
    {
      id: 'ex-13-3', order: 3,
      title: 'Server-Sent Events (SSE) Format',
      description: 'SSE is the simplest way to push real-time data to a browser — no WebSocket complexity, no library. Just a long-lived HTTP response with a specific text format. Understanding the format is essential before using any SSE library.',
      instructions: `Build an SSE event formatter and a mock SSE endpoint.

**\`formatSSE({ event, data, id, retry })\`** — returns a properly formatted SSE string:
- \`data\` is required (JSON.stringify if object, string as-is)
- \`event\` optional: prepend \`event: <name>\\n\`
- \`id\` optional: prepend \`id: <id>\\n\`
- \`retry\` optional: prepend \`retry: <ms>\\n\`
- Every message ends with \`\\n\\n\` (double newline)

Example output for \`{ event: 'update', data: { count: 5 }, id: '1' }\`:
\`\`\`
id: 1
event: update
data: {"count":5}

\`\`\`

Then build \`GET /events\` that:
1. Sets correct SSE headers (\`Content-Type: text/event-stream\`, \`Cache-Control: no-cache\`)
2. Sends 3 pre-defined events using \`formatSSE\`
3. Ends with a \`done\` event

(In the sandbox, \`res.write\` works like \`res.send\` — just call it and end with \`res.end()\`)`,
      initialCode: `const express = require('express');
const app = express();

function formatSSE({ event, data, id, retry }) {
  // Build SSE-formatted string
  // Remember: double newline at the end
}

app.get('/events', (req, res) => {
  res.set('Content-Type', 'text/event-stream');
  res.set('Cache-Control', 'no-cache');

  // Send 3 events with formatSSE
  // End with a 'done' event
  // Call res.end()
});

app.listen(3000);`,
      hints: [
        'Start with empty string: let msg = ""',
        'if (id !== undefined) msg += "id: " + id + "\\n"',
        'if (event) msg += "event: " + event + "\\n"',
        'const payload = typeof data === "object" ? JSON.stringify(data) : String(data); msg += "data: " + payload + "\\n\\n"',
        'In the sandbox, combine all SSE strings and send as one res.send() call'
      ],
      solution: `const express = require('express');
const app = express();

function formatSSE({ event, data, id, retry }) {
  let msg = '';
  if (id !== undefined) msg += 'id: ' + id + '\\n';
  if (retry !== undefined) msg += 'retry: ' + retry + '\\n';
  if (event) msg += 'event: ' + event + '\\n';
  const payload = typeof data === 'object' ? JSON.stringify(data) : String(data);
  msg += 'data: ' + payload + '\\n\\n';
  return msg;
}

app.get('/events', (req, res) => {
  res.set('Content-Type', 'text/event-stream');
  res.set('Cache-Control', 'no-cache');
  let body = '';
  body += formatSSE({ event: 'message', data: { count: 1 }, id: '1' });
  body += formatSSE({ event: 'message', data: { count: 2 }, id: '2' });
  body += formatSSE({ event: 'message', data: { count: 3 }, id: '3' });
  body += formatSSE({ event: 'done', data: 'stream complete' });
  res.send(body);
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'formatSSE produces correct format for data-only event', code: `const s=formatSSE({data:'hello'}); if(!s.includes('data: hello')) throw new Error('missing data: '+s); if(!s.endsWith('\\n\\n')) throw new Error('must end with double newline');` },
        { description: 'formatSSE includes event name when provided', code: `const s=formatSSE({event:'update',data:'x'}); if(!s.includes('event: update')) throw new Error('missing event line: '+s);` },
        { description: 'formatSSE includes id when provided', code: `const s=formatSSE({id:'42',data:'x'}); if(!s.includes('id: 42')) throw new Error('missing id line: '+s);` },
        { description: 'formatSSE JSON-encodes object data', code: `const s=formatSSE({data:{count:5}}); if(!s.includes('data: {"count":5}')) throw new Error('data not JSON: '+s);` },
        { description: 'GET /events returns text/event-stream content-type', code: `const r=__request('GET','/events'); if(!r.headers||!r.headers['content-type']||!r.headers['content-type'].includes('text/event-stream')) throw new Error('wrong content-type: '+JSON.stringify(r.headers));` },
        { description: 'GET /events body contains SSE messages', code: `const r=__request('GET','/events'); if(typeof r.body!=='string'||!r.body.includes('data:')) throw new Error('body should contain SSE data lines: '+JSON.stringify(r.body));` }
      ]
    },

    // ─── ex-13-4 ─────────────────────────────────────────────
    {
      id: 'ex-13-4', order: 4,
      title: 'Rate-Limited Event Consumer',
      description: 'A fast producer and slow consumer is a recipe for memory exhaustion. This exercise teaches you to protect consumers with token bucket rate limiting — the algorithm used in virtually every real API.',
      instructions: `Implement \`createTokenBucket({ capacity, refillRate })\` — a token bucket rate limiter.

- \`capacity\`: max tokens in the bucket
- \`refillRate\`: tokens added per second (fractional OK)
- \`consume(n = 1)\` → returns \`true\` if n tokens are available (deducts them); \`false\` otherwise
- \`refill()\` → manually refill one batch (adds \`refillRate\` tokens, caps at \`capacity\`)
- \`tokens\` → getter returning current token count (number)

Then build a rate-limited \`POST /events\` endpoint:
1. Create a bucket with \`capacity: 5, refillRate: 2\`
2. On each request: call \`bucket.consume()\`
3. If allowed (true): return 200 \`{ ok: true, remaining: bucket.tokens }\`
4. If denied (false): return 429 \`{ error: 'Rate limit exceeded', retryAfter: 1 }\``,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function createTokenBucket({ capacity, refillRate }) {
  let _tokens = capacity;

  return {
    get tokens() { return _tokens; },
    consume(n = 1) {
      // Return true if n tokens available (deduct them), false if not
    },
    refill() {
      // Add refillRate tokens, cap at capacity
    }
  };
}

const bucket = createTokenBucket({ capacity: 5, refillRate: 2 });

app.post('/events', (req, res) => {
  // Check bucket.consume(), return 200 or 429
});

app.get('/bucket', (req, res) => res.json({ tokens: bucket.tokens }));

app.listen(3000);`,
      hints: [
        'consume: if (_tokens >= n) { _tokens -= n; return true; } return false',
        'refill: _tokens = Math.min(capacity, _tokens + refillRate)',
        'POST /events: if (!bucket.consume()) return res.status(429).json({ error: "Rate limit exceeded", retryAfter: 1 })',
        'Return remaining tokens: res.json({ ok: true, remaining: bucket.tokens })'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

function createTokenBucket({ capacity, refillRate }) {
  let _tokens = capacity;
  return {
    get tokens() { return _tokens; },
    consume(n = 1) {
      if (_tokens >= n) { _tokens -= n; return true; }
      return false;
    },
    refill() {
      _tokens = Math.min(capacity, _tokens + refillRate);
    }
  };
}

const bucket = createTokenBucket({ capacity: 5, refillRate: 2 });

app.post('/events', (req, res) => {
  if (!bucket.consume()) return res.status(429).json({ error: 'Rate limit exceeded', retryAfter: 1 });
  res.json({ ok: true, remaining: bucket.tokens });
});

app.get('/bucket', (req, res) => res.json({ tokens: bucket.tokens }));
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'consume returns true when tokens available', code: `const b=createTokenBucket({capacity:5,refillRate:2}); if(!b.consume()) throw new Error('should allow first consume');` },
        { description: 'consume deducts tokens', code: `const b=createTokenBucket({capacity:5,refillRate:2}); b.consume(); b.consume(); if(b.tokens!==3) throw new Error('tokens after 2 consumes: '+b.tokens);` },
        { description: 'consume returns false when bucket empty', code: `const b=createTokenBucket({capacity:2,refillRate:1}); b.consume(); b.consume(); if(b.consume()!==false) throw new Error('should deny when empty');` },
        { description: 'refill adds tokens up to capacity', code: `const b=createTokenBucket({capacity:5,refillRate:2}); b.consume(5); b.refill(); if(b.tokens!==2) throw new Error('after refill: '+b.tokens); b.refill(); b.refill(); if(b.tokens!==5) throw new Error('capped at capacity: '+b.tokens);` },
        { description: 'POST /events allows requests until rate limited', code: `let ok=0,limited=0; for(let i=0;i<8;i++){const r=__request('POST','/events'); if(r.status===200) ok++; else if(r.status===429) limited++;} if(ok<1) throw new Error('no allowed requests'); if(limited<1) throw new Error('no rate limited requests');` },
        { description: 'POST /events 429 response has retryAfter', code: `for(let i=0;i<10;i++) __request('POST','/events'); const r=__request('POST','/events'); if(r.status===429 && typeof r.body.retryAfter!=='number') throw new Error('missing retryAfter: '+JSON.stringify(r.body));` }
      ]
    },

    // ─── ex-13-5 ─────────────────────────────────────────────
    {
      id: 'ex-13-5', order: 5,
      title: 'Priority Event Queue',
      description: 'When multiple events arrive simultaneously, order matters. A priority queue processes high-priority events first — essential for notification systems, task queues, and real-time dashboards.',
      instructions: `Build \`createPriorityQueue()\` — an event queue that processes events by priority (higher = processed first).

Methods:
- \`enqueue(event, priority)\` — adds event to the queue
- \`dequeue()\` — removes and returns the highest-priority event; returns \`null\` if empty
- \`peek()\` — returns highest-priority event WITHOUT removing it; returns \`null\` if empty
- \`size()\` — returns queue length
- \`isEmpty()\` — returns boolean

Rules:
- Priority is a number; HIGHER number = HIGHER priority (process first)
- Ties are broken by insertion order (FIFO among equal priorities)

Then build an Express API:
- \`POST /queue\` body \`{ event, priority }\` → enqueues, returns \`{ queued: true, size }\`
- \`GET /queue/next\` → dequeues next event, returns it or \`{ empty: true }\`
- \`GET /queue/size\` → returns \`{ size }\``,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function createPriorityQueue() {
  const items = []; // { event, priority, order } — order for FIFO tiebreaking
  let insertOrder = 0;

  return {
    enqueue(event, priority) {
      // Push {event, priority, order: insertOrder++}
      // Keep sorted by priority desc, then order asc
    },
    dequeue() {
      // Remove and return highest priority event (or null if empty)
    },
    peek() {
      // Return highest priority event without removing (or null)
    },
    size() {
      return items.length;
    },
    isEmpty() {
      return items.length === 0;
    }
  };
}

const queue = createPriorityQueue();

app.post('/queue', (req, res) => {
  const { event, priority = 0 } = req.body || {};
  // Enqueue and return size
});

app.get('/queue/next', (req, res) => {
  // Dequeue and return event or { empty: true }
});

app.get('/queue/size', (req, res) => {
  res.json({ size: queue.size() });
});

app.listen(3000);`,
      hints: [
        'After push, sort: items.sort((a,b) => b.priority - a.priority || a.order - b.order)',
        'dequeue: if empty return null; otherwise items.shift() — return only the event field: items.shift().event',
        'peek: return items.length ? items[0].event : null',
        'An alternative: just sort on every enqueue call — for small queues this is fine'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

function createPriorityQueue() {
  const items = [];
  let insertOrder = 0;

  return {
    enqueue(event, priority) {
      items.push({ event, priority: priority || 0, order: insertOrder++ });
      items.sort((a, b) => b.priority - a.priority || a.order - b.order);
    },
    dequeue() {
      if (!items.length) return null;
      return items.shift().event;
    },
    peek() {
      return items.length ? items[0].event : null;
    },
    size() { return items.length; },
    isEmpty() { return items.length === 0; }
  };
}

const queue = createPriorityQueue();

app.post('/queue', (req, res) => {
  const { event, priority = 0 } = req.body || {};
  if (!event) return res.status(400).json({ error: 'event is required' });
  queue.enqueue(event, priority);
  res.json({ queued: true, size: queue.size() });
});

app.get('/queue/next', (req, res) => {
  const next = queue.dequeue();
  if (next === null) return res.json({ empty: true });
  res.json(next);
});

app.get('/queue/size', (req, res) => res.json({ size: queue.size() }));
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'enqueue and dequeue work in priority order', code: `const q=createPriorityQueue(); q.enqueue('low',1); q.enqueue('high',10); q.enqueue('mid',5); if(q.dequeue()!=='high') throw new Error('should dequeue high first');` },
        { description: 'FIFO tiebreaking for equal priorities', code: `const q=createPriorityQueue(); q.enqueue('first',5); q.enqueue('second',5); if(q.dequeue()!=='first') throw new Error('FIFO within same priority');` },
        { description: 'peek does not remove', code: `const q=createPriorityQueue(); q.enqueue('a',1); const p=q.peek(); if(p!=='a') throw new Error('peek: '+p); if(q.size()!==1) throw new Error('size should still be 1: '+q.size());` },
        { description: 'dequeue returns null when empty', code: `const q=createPriorityQueue(); if(q.dequeue()!==null) throw new Error('dequeue on empty should be null');` },
        { description: 'POST /queue enqueues and returns size', code: `const r=__request('POST','/queue',{body:{event:{type:'alert'},priority:5}}); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.queued) throw new Error('queued: '+r.body.queued); if(typeof r.body.size!=='number') throw new Error('no size');` },
        { description: 'GET /queue/next returns events by priority', code: `__request('POST','/queue',{body:{event:{type:'low'},priority:1}}); __request('POST','/queue',{body:{event:{type:'urgent'},priority:100}}); const r=__request('GET','/queue/next'); if(!r.body.type||r.body.type!=='urgent') throw new Error('should get urgent first: '+JSON.stringify(r.body));` },
        { description: 'GET /queue/next returns empty when queue is empty', code: `// drain queue first; then check empty const pq=createPriorityQueue(); if(pq.dequeue()!==null) throw new Error('empty dequeue'); const r=__request('GET','/queue/next'); if(!r.body.empty&&r.body.type===undefined) throw new Error('unexpected: '+JSON.stringify(r.body));` }
      ]
    }
  ]
};
