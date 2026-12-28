// Last-line deduper: keep each distinct line once, at its last occurrence.
//
// The file is walked backwards byte by byte. The first time a line is met on
// that walk is its last occurrence in the file, so kept lines are collected
// in reverse order and written back reversed. Lines are identified by an
// open-addressing hash table over the raw bytes: a 32-bit FNV-1a hash of the
// line (seeded with its length) picks the slot, and any slot that matches on
// hash and length is confirmed by comparing every byte, so hash collisions
// (including planted ones) can never merge two different lines. Working on
// bytes keeps the comparison byte-exact for any UTF-8, byte-order marks and
// unusual line separators included; only LF ends a line.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const name = readdirSync('/input')[0];
const buf = readFileSync('/input/' + name);

// Table sized from the file: most lines are a few bytes, and the table
// doubles (rehashing the stored lines) if distinct lines ever fill it.
let cap = 1024;
while (cap < buf.length / 3) cap *= 2;
let starts = new Int32Array(cap).fill(-1);
let lens = new Int32Array(cap);
let hashes = new Uint32Array(cap);
let distinct = 0;
let growAt = cap * 0.7;

function grow() {
  const oldStarts = starts, oldLens = lens, oldHashes = hashes;
  cap *= 2;
  growAt = cap * 0.7;
  starts = new Int32Array(cap).fill(-1);
  lens = new Int32Array(cap);
  hashes = new Uint32Array(cap);
  const mask = cap - 1;
  for (let i = 0; i < oldStarts.length; i++) {
    if (oldStarts[i] < 0) continue;
    const h = oldHashes[i] | 0;
    let idx = (h ^ (h >>> 16)) & mask;
    while (starts[idx] >= 0) idx = (idx + 1) & mask;
    starts[idx] = oldStarts[i];
    lens[idx] = oldLens[i];
    hashes[idx] = oldHashes[i];
  }
}

const kept: number[] = []; // start, length pairs, in reverse output order
let keptBytes = 0;
let end = buf.length - 1; // index of the final LF; lines end just before it
while (end > 0) {
  const start = buf.lastIndexOf(10, end - 1) + 1;
  const len = end - start;
  let h = (0x811c9dc5 ^ len) | 0;
  for (let i = start; i < end; i++) h = Math.imul(h ^ buf[i], 0x01000193);
  if (distinct > growAt) grow();
  const mask = cap - 1;
  let idx = (h ^ (h >>> 16)) & mask;
  for (;;) {
    const s0 = starts[idx];
    if (s0 < 0) {
      starts[idx] = start;
      lens[idx] = len;
      hashes[idx] = h >>> 0;
      distinct++;
      kept.push(start, len);
      keptBytes += len + 1;
      break;
    }
    if (lens[idx] === len && hashes[idx] === (h >>> 0)) {
      let same = true;
      for (let j = 0; j < len; j++) {
        if (buf[s0 + j] !== buf[start + j]) { same = false; break; }
      }
      if (same) break; // an earlier copy of a line already kept
    }
    idx = (idx + 1) & mask;
  }
  end = start - 1;
}

const out = Buffer.allocUnsafe(keptBytes);
let o = 0;
for (let i = kept.length - 2; i >= 0; i -= 2) {
  const start = kept[i], len = kept[i + 1];
  buf.copy(out, o, start, start + len);
  o += len;
  out[o++] = 10;
}
writeFileSync('/output/' + name.replace(/in$/, 'out'), out);
