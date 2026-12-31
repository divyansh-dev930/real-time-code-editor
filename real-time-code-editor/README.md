# Real-Time Collaborative Code Editor

A shared single-file editor with revision checks, line comparisons and restore points.

[Source on GitHub](https://github.com/divyansh-dev930/real-time-code-editor)

![Real-Time Collaborative Code Editor interface](docs/preview.png)

## Try it

Click Open tab. Edit a line and click Sync now. Switch tabs to see the change. Save a checkpoint, edit again, then restore. For a conflict, type different edits in two tabs before the first sync finishes.

## Run locally

Use Node.js 24 LTS and a current browser. From the directory containing package.json, run the following commands in Windows PowerShell. The first Wrangler run downloads its CLI from npm.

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
