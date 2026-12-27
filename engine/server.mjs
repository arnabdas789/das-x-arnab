import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EventRingBuffer } from './ringBuffer.mjs';
import { buildDependencyGraph } from './astGraph.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ring = new EventRingBuffer(1024);
const sseClients = new Set();

function broadcast(payload) {
  const entry = ring.push(payload);
  const frame = `id: ${entry.seq}\ndata: ${JSON.stringify(entry)}\n\n`;
  for (const res of sseClients) res.write(frame);
  return entry;
}

export function createServer(targetDir = ROOT) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/api/graph') {
      const graph = buildDependencyGraph(targetDir);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ nodes: graph.nodes }));
    }

    if (req.method === 'GET' && url.pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      for (const ev of ring.snapshot()) {
        res.write(`id: ${ev.seq}\ndata: ${JSON.stringify(ev)}\n\n`);
      }
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/ingest') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        try {
          const data = JSON.parse(body || '{}');
          const graph = buildDependencyGraph(targetDir);
          const impacted = data.file ? graph.blastRadius(data.file) : [];
          const entry = broadcast({ ...data, impacted });
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(entry));
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
        }
      });
      return;
    }

    const html = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4321);
  createServer().listen(port, () => {
    console.log(`DAS x ARNAB War Room running on http://localhost:${port}`);
  });
}
