import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EventRingBuffer } from '../engine/ringBuffer.mjs';
import { buildDependencyGraph } from '../engine/astGraph.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('EventRingBuffer wraps cleanly at capacity and filters by seq', () => {
  const rb = new EventRingBuffer(3);
  rb.push({ a: 1 });
  rb.push({ a: 2 });
  rb.push({ a: 3 });
  rb.push({ a: 4 });
  assert.equal(rb.snapshot().length, 3);
  assert.deepEqual(rb.since(2).map((x) => x.a), [3, 4]);
});

test('buildDependencyGraph computes transitive blast radius accurately', () => {
  const graph = buildDependencyGraph(ROOT);
  const impacted = graph.blastRadius('engine/ringBuffer.mjs');
  assert.ok(impacted.includes('engine/server.mjs'));
});
