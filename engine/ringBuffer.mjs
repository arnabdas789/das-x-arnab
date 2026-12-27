export class EventRingBuffer {
  constructor(capacity = 512) {
    this.capacity = capacity;
    this.buffer = new Array(capacity);
    this.head = 0;
    this.size = 0;
    this.seq = 0;
  }

  push(event) {
    const entry = { seq: ++this.seq, ts: Date.now(), ...event };
    this.buffer[this.head] = entry;
    this.head = (this.head + 1) % this.capacity;
    if (this.size < this.capacity) this.size++;
    return entry;
  }

  since(lastSeq = 0) {
    const out = [];
    const start = (this.head - this.size + this.capacity) % this.capacity;
    for (let i = 0; i < this.size; i++) {
      const item = this.buffer[(start + i) % this.capacity];
      if (item && item.seq > lastSeq) out.push(item);
    }
    return out;
  }

  snapshot() {
    return this.since(0);
  }
}
