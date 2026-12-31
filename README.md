# Real-Time Collaborative Code Editor

Edit one document across tabs, detect stale revisions and restore earlier versions without silently overwriting another writer.

![Application walkthrough](docs/system.png)

## Try concurrent edits

Open the local API and use **Open tab** to join the same room. The presence counter tracks connected tabs. Edit one tab and sync. Select **Load history** in the other tab and restore an earlier version. Restore submits a fresh revision with a version check. **Merge lines** can combine disjoint changes where line positions are stable.

A successful write commits the document and history in the same SQLite transaction. A server-sent event then invalidates the cached view. Clients refetch the document and use periodic polling to recover after a missed notification. The API retains 100 events per room and exposes the latest 15 for restoration. Tabs with unsaved edits use the conflict path. This is optimistic concurrency, with no character-level CRDT or user authentication.

Tests race two edits from the same base revision and check push delivery. The benchmark times reading a short document, excluding network fan-out to subscribers.

## Run the integrated service

Use Node.js 24.12 or newer. There are no application packages to install. Run the commands from the repository root.

```powershell
npm.cmd test
npm.cmd run bench
npm.cmd start
```

Open http://127.0.0.1:8080/ locally. Inspect /health and /metrics for status and Prometheus-format process counters. Alternatively, run `docker compose up --build` with Docker running. Use one project at a time on port 8080. Docker stores SQLite state on a named volume, separate from the Node application's local.sqlite file.

The TypeScript API uses Node's built-in SQLite with write-ahead logging. All requests in one process share a synchronous connection. Run only on a trusted development machine. Key limitations include a single coordinator and no tenant isolation, public rate controls or global storage cap. The benchmark uses a temporary database, 10 warm-ups and 320 checked requests across eight clients. It reports throughput and p50/p95/p99 latency. Reproduce locally before citing any numbers.

## Browser and Cloudflare edition

The existing Worker deployment is separate. It does not host the Node process, SQLite file or Docker containers. The following sections describe that edition.

## Try it

Click Open tab. Edit a line and click Sync now. Switch tabs to see the change. Save a checkpoint, edit again, then restore. For a conflict, type different edits in two tabs before the first sync finishes.

## Run the web edition locally

Use Node.js 24.12 or newer and a current browser. From the directory containing package.json, run the following commands in Windows PowerShell. The first Wrangler run downloads its CLI from npm.

```powershell
npm.cmd test
npm.cmd run dev
```

Open the localhost URL printed in the terminal. Stop with Ctrl+C. For a static-only preview use `py -m http.server 8080 --directory public` and open http://localhost:8080/ instead. Use a separate port for each project when previewing multiple sites. Avoid opening the HTML file directly.

## How it works

A room has a random 96-bit ID. The editor submits the last observed revision with each write. The server rejects stale writes and returns the latest text for explicit conflict resolution. Merge lines combines disjoint edits when the line count is unchanged and refuses overlapping changes. The comparison removes matching prefixes and suffixes. Connected tabs poll every three seconds while visible. Local mode serializes tab writes using Web Locks.

## Deploy

Use Cloudflare Workers Free. Review the unique service name in wrangler.toml before deploying. Sign in with `npx.cmd wrangler@4 login`, verify your account with `npx.cmd wrangler@4 whoami`, then run `npm.cmd run deploy`. Only deploy to an unused service name or this project's previous deployment.

Use Copy room URL for cross-device collaboration only in connected mode. Sharing the bare deployment URL creates a fresh room.

Copy the printed HTTPS URL to the GitHub About website field and add it above the Try it section after checking it on another device. Keep the same Worker name and account for updates. Pushing changes to GitHub alone does not refresh a CLI deployment.

## Boundaries

No user authentication, collaborative cursor tracking or automatic character-level merging. Anyone with a room URL can overwrite it. Keep private data out. Maximum 12,000 characters, with an additional request byte limit. Checkpoints stay on one device. Wait for Synced before closing.

Free hosting has quotas. Monitor usage and retain the source archive. No external analytics or third-party application code is required at runtime.
