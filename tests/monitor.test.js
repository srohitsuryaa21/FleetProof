const { test } = require("node:test");
const assert = require("node:assert/strict");
const { series } = require("../site/monitor");
const data = JSON.parse(
  require("node:fs")
    .readFileSync("site/metrics.js", "utf8")
    .split("=")[1]
    .trim()
    .slice(0, -1),
);

test("Prometheus recording preserves two complete cycles", () => {
  assert.equal(data.length, 105);
  const at = series(
    data.map((r, i) => [i * 2, ...r.slice(1)]),
    210,
  );
  for (const offset of [0, 105]) {
    assert.equal(at(offset)[3], 0);
    assert.equal(at(offset + 12)[1], 3);
    assert.equal(at(offset + 32)[2], 3);
    assert.equal(at(offset + 100)[3], 0);
  }
  assert.deepEqual(at(-1), at(209));
  assert.deepEqual(at(210), at(0));
});
test("local capture preserves transitions and final sample", () => {
  const at = series(
    [
      [0, 0, 0, 0],
      [3, 2, 0, 2],
      [6, 0, 2, 2],
      [9, 0, 0, 0],
    ],
    11,
  );
  assert.equal(at(3)[1], 2);
  assert.equal(at(8)[2], 2);
  assert.equal(at(10)[3], 0);
});
