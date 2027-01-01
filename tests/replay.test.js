const { test } = require("node:test");
const assert = require("node:assert/strict");
const { validate, stats } = require("../site/app");
const data = JSON.parse(
  require("node:fs")
    .readFileSync("site/sample.js", "utf8")
    .split("=")[1]
    .trim()
    .slice(0, -1),
);
test("recorded scale cycle", () =>
  assert.deepEqual(stats(validate(data)), { peak: 3, first: 24, idle: true }));
test("reject duplicate timestamps and injected labels", () => {
  for (const row of [
    [0, 0, 0, 0],
    [1, 2, 1, 2],
    [1, "<html>", 0, 0],
  ])
    assert.throws(() => validate([[0, 0, 0, 0], row]));
});
test("idle alone is not proof of scaling", () =>
  assert.equal(
    stats([
      [0, 0, 0, 0],
      [1, 0, 0, 0],
    ]).idle,
    false,
  ));
