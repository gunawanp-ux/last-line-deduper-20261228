# Last-Line Deduper: fastest Node 22 dedup

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

![Rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/gunawanp-ux/last-line-deduper-20261228/rank.svg) ![Reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/gunawanp-ux/last-line-deduper-20261228/reward.svg)

Reads the one file in `/input`, writes `/output/<id>.out` keeping each
distinct line once, at its last occurrence, in the order of those last
occurrences, byte-exact with a single trailing LF.

The file is walked backwards over raw bytes (first sighting on that walk is
a line's last occurrence) with an open-addressing hash table: FNV-1a seeded
with line length picks the slot, and hash+length matches are confirmed by
comparing every byte, so planted hash collisions cannot merge distinct
lines. Kept lines are copied into one output buffer in reverse.

Run: `node main.ts` (Node 22, built-in modules only).
