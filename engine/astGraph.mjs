import fs from 'node:fs';
import path from 'node:path';

const IMPORT_RE = /(?:import\s+.*?\s+from\s+['"](.+?)['"]|require\(\s*['"](.+?)['"]\s*\))/g;

export function buildDependencyGraph(rootDir, ignoreDirs = new Set(['node_modules', '.git', 'dist'])) {
  const nodes = new Map();
  const edges = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ignoreDirs.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(mjs|js|jsx|ts|tsx)$/.test(entry.name)) {
        const rel = path.relative(rootDir, full);
        const src = fs.readFileSync(full, 'utf8');
        const loc = src.split('\n').length;
        nodes.set(rel, { id: rel, loc, imports: [], dependents: [] });

        let m;
        IMPORT_RE.lastIndex = 0;
        while ((m = IMPORT_RE.exec(src)) !== null) {
          const spec = m[1] || m[2];
          if (spec.startsWith('.')) {
            const resolved = path.normalize(path.join(path.dirname(rel), spec));
            edges.push({ from: rel, to: resolved });
          }
        }
      }
    }
  }

  walk(rootDir);

  for (const edge of edges) {
    const target = [...nodes.keys()].find(
      (k) => k === edge.to || k.replace(/\.[^.]+$/, '') === edge.to
    );
    if (target && nodes.has(edge.from)) {
      nodes.get(edge.from).imports.push(target);
      nodes.get(target).dependents.push(edge.from);
    }
  }

  return {
    nodes: [...nodes.values()],
    blastRadius(fileId) {
      const visited = new Set();
      const queue = [fileId];
      while (queue.length > 0) {
        const curr = queue.shift();
        const node = nodes.get(curr);
        if (!node) continue;
        for (const dep of node.dependents) {
          if (!visited.has(dep)) {
            visited.add(dep);
            queue.push(dep);
          }
        }
      }
      return [...visited];
    },
  };
}
