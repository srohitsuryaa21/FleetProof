const test = require("node:test");
const fs = require("node:fs");
const assert = require("node:assert/strict");

test("resolve local Azure Pipelines templates before packaging", () => {
  const pipeline = fs.readFileSync("azure-pipelines.yml", "utf8");
  for (const [, file] of pipeline.matchAll(/- template: (\S+)/g)) {
    assert.ok(fs.existsSync(file), "Missing pipeline template: " + file);
  }
});
test("static bundle includes all linked assets", () => {
  const html = fs.readFileSync("site/index.html", "utf8");
  for (const [, file] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(fs.existsSync("site/" + file), "Missing asset: " + file);
  }
});
