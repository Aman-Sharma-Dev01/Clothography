import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import express from "express";
import { Inquiry, Subscriber } from "../models/clientServiceModel.js";
import clientServices from "../routes/clientServiceRoutes.js";

let server;
let url;
before(async () => {
  const app = express();
  app.use(express.json(), clientServices);
  await new Promise((resolve) => { server = app.listen(0, "127.0.0.1", resolve); });
  url = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

async function post(path, body) {
  const response = await fetch(url + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

test("invalid inquiries and email addresses are rejected before storage", async () => {
  assert.equal((await post("/inquiries", { name: "A" })).status, 400);
  assert.equal((await post("/subscribers", { email: [] })).status, 400);
});

test("contact confirmation follows a successful write", async (t) => {
  const create = t.mock.method(Inquiry, "create", async () => ({}));
  const fields = { name: "Customer", subject: "Order", message: "Where is my order?", email: "name@example.org" };
  const result = await post("/inquiries", { ...fields, email: " NAME@EXAMPLE.ORG " });
  assert.equal(result.status, 201);
  assert.deepEqual(create.mock.calls[0].arguments[0], fields);
});

test("subscription retries use the same normalized upsert key", async (t) => {
  const update = t.mock.method(Subscriber, "updateOne", async () => ({}));
  for (const email of ["Example@Example.org", " example@example.org "]) {
    assert.equal((await post("/subscribers", { email })).data.success, true);
  }
  for (const call of update.mock.calls) {
    assert.deepEqual(call.arguments, [{ email: "example@example.org" }, { $setOnInsert: { email: "example@example.org" } }, { upsert: true }]);
  }
});

test("anonymous visitors cannot read inquiries or email subscriptions", async () => {
  for (const list of ["/inquiries", "/subscribers"]) {
    const response = await fetch(url + list);
    const data = await response.json();
    assert.equal(data.success, false);
    assert.equal(data.rows, undefined);
  }
});
