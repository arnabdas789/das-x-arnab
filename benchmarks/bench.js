const N = 250000;
let a = 0.70710678, b = 0.70710678;
const inv = 0.7071067811865475;
const t0 = performance.now();
for (let i = 0; i < N; i++) {
  const na = (a + b) * inv;
  const nb = (a - b) * inv;
  a = na; b = nb;
}
const ms = Math.max(0.01, performance.now() - t0);
console.log(JSON.stringify({ ops: Math.round(N / (ms / 1000)), ms: +ms.toFixed(2), norm: +(a*a + b*b).toFixed(4) }));
