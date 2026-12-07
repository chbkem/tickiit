const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const { batchDeleteTicketsSchema } = require("./ticketSchemas");

const validId = "00000000-0000-4000-8000-000000000000";
const otherId = "00000000-0000-4000-8000-000000000001";

describe("batchDeleteTicketsSchema", () => {
  test("accepts a valid ids array", () => {
    const result = batchDeleteTicketsSchema.safeParse({
      body: { ids: [validId, otherId] },
    });

    assert.equal(result.success, true);
    assert.deepEqual(result.data.body.ids, [validId, otherId]);
  });

  test("rejects an empty ids array", () => {
    const result = batchDeleteTicketsSchema.safeParse({
      body: { ids: [] },
    });

    assert.equal(result.success, false);
  });

  test("rejects invalid UUIDs", () => {
    const result = batchDeleteTicketsSchema.safeParse({
      body: { ids: ["not-a-uuid"] },
    });

    assert.equal(result.success, false);
  });

  test("rejects more than 100 ids", () => {
    const ids = Array.from({ length: 101 }, (_, index) =>
      `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`
    );

    const result = batchDeleteTicketsSchema.safeParse({
      body: { ids },
    });

    assert.equal(result.success, false);
  });

  test("rejects unknown fields", () => {
    const result = batchDeleteTicketsSchema.safeParse({
      body: { ids: [validId], force: true },
    });

    assert.equal(result.success, false);
  });
});
