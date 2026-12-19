const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../model");

test("dates use the local calendar and handle leap years", () => {
  assert.equal(model.day(1, new Date(2024, 1, 28, 23)), "2024-02-29");
  assert.equal(model.day(-1, new Date(2026, 0, 1)), "2025-12-31");
});
test("queue sorts open work by date and omits won, lost and undated leads", () => {
  const leads = ["New", "Lost", "Won", "Contacted", "Site visit"].map(
    (stage, i) => ({ stage, due: i === 4 ? "" : model.day(-i) }),
  );
  assert.deepEqual(model.queue(leads), [leads[3], leads[0]]);
});
test("demo data survives a backup round trip", () => {
  const data = model.demo();
  assert.deepEqual(model.validate(JSON.parse(JSON.stringify(data))), data);
});
test("removing a property only detaches its links", () => {
  const data = model.demo();
  const before = data.leads.length;
  model.unlink(data, "p1");
  assert.equal(data.leads.length, before);
  assert.equal(data.leads[0].property, "");
  assert.equal(data.leads[1].property, "p2");
  model.validate(data);
});
test("rejects invalid dates, unexpected stages, duplicate IDs and broken links", () => {
  for (const patch of [
    { due: "2026-02-30" },
    { stage: "Unknown" },
    { id: "p1" },
    { property: "p999" },
    { name: " " },
    { id: 'bad"id' },
    { amount: "-1" },
    { extra: "unexpected" },
  ]) {
    const data = model.demo();
    Object.assign(data.leads[0], patch);
    assert.throws(() => model.validate(data));
  }
  assert.throws(() =>
    model.validate({ version: 2, leads: [], properties: [] }),
  );
});
