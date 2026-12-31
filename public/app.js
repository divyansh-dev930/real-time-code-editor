import { $, show, read, save, post, online, item, download } from "./ui.js";
import { transition, diff, mergeLines } from "./engine.js";
if (!/^#[a-f0-9]{24}$/.test(location.hash))
  history.replaceState(
    null,
    "",
    "#" + crypto.randomUUID().replaceAll("-", "").slice(0, 24),
  );
const room = location.hash.slice(1),
  cloud = await online(),
  key = (cloud ? "shared" : "local") + room;
addEventListener("hashchange", () => location.reload());
$("app").innerHTML =
  `<div class="grid"><article><div class="row"><h2>main.js</h2><small id="rev"></small></div>
<textarea id="code" aria-label="Source editor" spellcheck="false" maxlength="12000" rows="14" disabled></textarea>
<div class="row"><button id="commit">Sync now</button><button id="checkpoint" class="alt">Checkpoint</button><button id="export" class="alt">Export</button></div><p id="info"></p></article>
<div><article><h2>Room · ${room.slice(0, 6)}</h2><p>${cloud ? "Anyone with the URL can read and edit. Never paste secrets." : "Local mode · join from another tab in this browser."}</p>
<div class="row"><button id="copy">Copy room URL</button><button id="tab" class="alt">Open tab</button><a href="./">New room</a></div>
<details open><summary>Compare with latest revision</summary><pre id="delta"></pre></details>
<div id="resolve" hidden><p>Remote changes detected. Copy any lines you need before choosing.</p><button id="merge">Merge lines</button> <button id="accept">Use remote</button> <button id="keep" class="alt">Keep mine</button></div></article>
<article><h2>Local checkpoints</h2><div id="history"></div></article></div></div>`;
const code = $("code");
let base,
  other,
  busy = false,
  last = 0;
async function send(action) {
  if (cloud) return post(room, action);
  return navigator.locks.request(key, () => {
    const { result, state } = transition(read(key, undefined), action);
    if (state) save(key, state);
    return result;
  });
}
function render() {
  $("rev").textContent = "Revision " + base.rev;
  $("info").textContent =
    code.value.split("\n").length +
    " lines · " +
    code.value.length +
    " characters";
  $("delta").textContent = diff((other || base).text, code.value);
  $("resolve").hidden = !other;
  show(
    (cloud ? "Connected" : "Local tabs") +
      " · " +
      (other
        ? "Conflict · minus lines are remote, plus lines are yours"
        : code.value === base.text
          ? "Synced"
          : "Unsaved edits"),
  );
}
function log() {
  $("history").replaceChildren();
  const snapshots = read("snap" + key, []);
  if (!snapshots.length)
    $("history").textContent = "Save up to 12 versions here.";
  for (const s of snapshots)
    item("history", s.time + " · r" + s.rev, {
      Restore: () => {
        code.value = s.text;
        code.oninput();
      },
    });
}
function backup() {
  save(
    "snap" + key,
    [
      { text: code.value, time: new Date().toLocaleString(), rev: base.rev },
      ...read("snap" + key, []),
    ].slice(0, 12),
  );
  log();
}
async function sync() {
  if (busy || other) return;
  busy = true;
  try {
    const submitted = code.value,
      write = base && submitted !== base.text;
    const next = await send(
      write ? { op: "write", rev: base.rev, text: submitted } : { op: "get" },
    );
    if (
      next.conflict ||
      (!write && base && next.rev !== base.rev && submitted !== code.value)
    ) {
      other = next;
      backup();
    } else {
      if (!base || (submitted === code.value && next.rev !== base.rev))
        code.value = next.text;
      base = next;
    }
    code.disabled = false;
    render();
  } catch (e) {
    show("Sync failed · " + e.message);
  } finally {
    busy = false;
  }
}
code.oninput = () => {
  last = Date.now();
  render();
};
$("merge").onclick = () => {
  const merged = mergeLines(base.text, code.value, other.text);
  if (merged === null || merged.length > 12000)
    return show(
      "Cannot safely combine these changes. Review both versions before choosing.",
    );
  backup();
  base = other;
  other = null;
  code.value = merged;
  render();
  sync();
};
$("accept").onclick = () => {
  backup();
  base = other;
  other = null;
  code.value = base.text;
  render();
};
$("keep").onclick = () => {
  base = other;
  other = null;
  sync();
};
$("commit").onclick = sync;
$("checkpoint").onclick = backup;
$("export").onclick = () =>
  download("session.json", {
    text: code.value,
    history: read("snap" + key, []),
  });
$("copy").onclick = async () => {
  await navigator.clipboard.writeText(location.href);
  show("Room URL copied");
};
$("tab").onclick = () => window.open(location.href, "_blank", "noopener");
log();
await sync();
setInterval(
  () => {
    if (!document.hidden && Date.now() - last > 450) sync();
  },
  cloud ? 3000 : 800,
);
addEventListener("focus", sync);
if (cloud && (await (await fetch("./api")).json()).features === "revisions") {
  const panel = document.createElement("article");
  panel.innerHTML =
    '<h2>Shared revisions</h2><p id="presence"></p><button id="versions">Load history</button><div id="shared"></div>';
  $("app").append(panel);
  const events = new EventSource("./events/" + room);
  events.addEventListener(
    "presence",
    (e) => ($("presence").textContent = "Connected tabs: " + e.data),
  );
  events.onmessage = () => {
    if (base && code.value === base.text && !document.hidden) sync();
  };
  events.onerror = () => {
    $("presence").textContent = "Reconnecting · polling remains active";
  };
  $("versions").onclick = async () => {
    const rows = await post(room, { op: "history" });
    $("shared").replaceChildren();
    if (!rows.length)
      $("shared").textContent = "Edit a line to create the first revision.";
    for (const r of rows)
      item(
        "shared",
        "r" + r.rev + " · " + new Date(r.time).toLocaleTimeString(),
        {
          Restore: () => {
            if (!base || other || busy || code.value !== base.text)
              return show("Sync or resolve local changes first.");
            backup();
            code.value = r.text;
            code.oninput();
            sync();
          },
        },
      );
  };
}
