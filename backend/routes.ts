import { transition } from "../public/engine.js";
import type { Context } from "./context.ts";
export const features = "revisions";
export function handle({ db, id, data, action }: Context) {
  if (!/^[a-f0-9]{24}$/.test(id)) throw Error("Invalid room");
  if (action.op === "history")
    return {
      result: db
        .prepare(
          "SELECT ts,detail FROM events WHERE room=? ORDER BY seq DESC LIMIT 15",
        )
        .all(id)
        .map((row) => ({ time: row.ts, ...JSON.parse(String(row.detail)) })),
    };
  if (!["get", "write"].includes(action.op)) throw Error("Invalid operation");
  const out = transition(data, action);
  return { ...out, detail: out.state };
}
