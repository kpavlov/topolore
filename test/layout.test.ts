import { test } from "node:test";
import assert from "node:assert/strict";
import { interpolatePlate, layout } from "../src/lib/layout.ts";
import { normalize } from "../src/lib/model.ts";

test("plates grow and shrink smoothly between topology layouts", async () => {
  const infra = (count: number) =>
    normalize({ groups: [{ id: "pool", label: "Pool" }], nodes: Array.from({ length: count }, (_, i) => ({ id: `n${i}`, parent: "pool" })) });
  const small = (await layout(infra(1))).groups.get("pool")!;
  const large = (await layout(infra(4))).groups.get("pool")!;
  assert.ok(large.w * large.d > small.w * small.d);
  assert.deepEqual(interpolatePlate(small, large, 0), { x: small.x, z: small.z, w: small.w, d: small.d });
  assert.deepEqual(interpolatePlate(large, small, 1), { x: small.x, z: small.z, w: small.w, d: small.d });
  const middle = interpolatePlate(small, large, 0.5);
  assert.equal(middle.w, (small.w + large.w) / 2);
  assert.equal(middle.d, (small.d + large.d) / 2);
});

test("a topology without links is packed, not stacked in a column", async () => {
  const nodes = Array.from({ length: 24 }, (_, i) => ({ id: `n${i}`, parent: i < 12 ? "a" : undefined }));
  for (const groups of [[{ id: "a" }], [{ id: "outer" }, { id: "a", parent: "outer" }]]) {
    const placed = await layout(normalize({ groups, nodes }));
    for (const box of [...placed.groups.values()]) assert.ok(Math.max(box.w / box.d, box.d / box.w) < 3, `${box.w}×${box.d}`);
    const xs = new Set([...placed.nodes.values()].map((n) => Math.round(n.x)));
    assert.ok(xs.size > 3, `${xs.size} columns`);
  }
});
