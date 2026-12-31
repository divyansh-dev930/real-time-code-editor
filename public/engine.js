export const sample =
  "function distinct(values) {\n  return [...new Set(values)];\n}\n\nconsole.log(distinct([1, 2, 1]));";
export function transition(data = { text: sample, rev: 0 }, action) {
  if (action.op === "get") return { result: data };
  if (typeof action.text !== "string" || action.text.length > 12000)
    throw Error("Limit is 12,000 characters");
  if (action.rev !== data.rev) return { result: { ...data, conflict: true } };
  const state = { text: action.text, rev: data.rev + 1 };
  return { state, result: state };
}
export function diff(left, right) {
  const a = left.split("\n"),
    b = right.split("\n");
  let i = 0,
    j = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  while (
    j < Math.min(a.length, b.length) - i &&
    a[a.length - j - 1] === b[b.length - j - 1]
  )
    j++;
  return (
    [
      ...a.slice(i, a.length - j).map((l) => "- " + l),
      ...b.slice(i, b.length - j).map((l) => "+ " + l),
    ].join("\n") || "No changes"
  );
}

// Conservatively combine independent changes when line numbers stayed stable.
export function mergeLines(original, mine, remote) {
  const lines = original.split("\n"),
    a = mine.split("\n"),
    b = remote.split("\n");
  if (lines.length !== a.length || a.length !== b.length) return null;
  for (let i = 0; i < lines.length; i++) {
    if (a[i] !== lines[i] && b[i] !== lines[i] && a[i] !== b[i]) return null;
    if (a[i] === lines[i]) a[i] = b[i];
  }
  return a.join("\n");
}
