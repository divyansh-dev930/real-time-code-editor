import test from "node:test";
import assert from "node:assert/strict";
import { build } from "./server.ts";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
async function start(t, filename = ":memory:") {
  const s = build(filename, { OWNER_KEY: "local-test" });
  s.listen(0, "127.0.0.1");
  await once(s, "listening");
  const url = "http://127.0.0.1:" + s.address().port;
  const close = async () => {
    if (!s.listening) return;
    const done = once(s, "close");
    s.close();
    s.closeAllConnections();
    await done;
  };
  t.after(close);
  async function post(id, body) {
    const r = await fetch(url + "/api/" + id, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const v = await r.json();
    if (!r.ok) throw Error(v.error);
    return v;
  }
  return { url, post, close };
}
test("serves UI, metrics and rejects malformed operations", async (t) => {
  const { url, post } = await start(t);
  assert.equal((await fetch(url)).status, 200);
  await assert.rejects(post("room", {}));
  assert.match(
    await (await fetch(url + "/metrics")).text(),
    /app_errors_total 1/,
  );
});
const room = "a".repeat(24);
test("one revision wins a concurrent write, history is room scoped", async (t) => {
  const { post } = await start(t);
  const writes = await Promise.all(
    ["one", "two"].map((text) => post(room, { op: "write", rev: 0, text })),
  );
  assert.equal(writes.filter((x) => x.conflict).length, 1);
  assert.equal((await post(room, { op: "history" })).length, 1);
  assert.deepEqual(await post("b".repeat(24), { op: "history" }), []);
});
test("push notification after commit", async (t) => {
  const { post, url } = await start(t);
  const r = await fetch(url + "/events/" + room, {
    signal: AbortSignal.timeout(3000),
  });
  const reader = r.body.getReader();
  assert.match(Buffer.from((await reader.read()).value).toString(), /presence/);
  await post(room, { op: "write", rev: 0, text: "a" });
  assert.match(Buffer.from((await reader.read()).value).toString(), /changed/);
  await reader.cancel();
});
