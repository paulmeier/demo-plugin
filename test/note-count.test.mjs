// Runs the built main.js the way organik does, against a made-up app.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const code = readFileSync(new URL("../main.js", import.meta.url), "utf8");

async function start({ text, saved = null, refuse = false }) {
  const notices = [];
  const shown = [];
  const handlers = {};
  let note = text === undefined ? null : { path: "a.org", title: "Garden", text };
  let tab;
  const read = async (value) => {
    if (refuse) throw new Error("not allowed");
    return value;
  };
  class Plugin {
    app = {
      notes: { getActiveNote: () => read(note) },
      ui: {
        notice: async (text) => void notices.push(text),
        statusItem: async (text) => void shown.push(text),
      },
      format: { number: async (n) => String(n) },
    };
    on = (event, handler) => read((handlers[event] = handler));
    loadData = async () => saved;
    addSettingTab = async (t) => void (tab = t);
  }
  const module = { exports: {} };
  new Function("module", "exports", "require", code)(module, module.exports, (name) => {
    assert.equal(name, "@organik/plugin-api");
    return { Plugin };
  });
  await new module.exports.default().onload();
  return {
    notices,
    shown,
    change: (key, value) => tab.onChange(key, value),
    event: (name, text) => {
      note = { path: "b.org", title: "Other", text };
      return handlers[name](note);
    },
  };
}

test("shows the words and reading time of the note that is open", async () => {
  const { shown, notices } = await start({ text: "Plant  the\ntomatoes 🍅" });
  assert.deepEqual(shown, ["3 words · 1 min read"]);
  assert.deepEqual(notices, []);
});

test("counts each note that opens, and again when it changes", async () => {
  const { shown, event } = await start({});
  assert.deepEqual(shown, []);
  await event("note-open", "word ".repeat(1000));
  await event("note-change", "One");
  await event("note-change", "");
  assert.deepEqual(shown, ["1000 words · 5 min read", "1 word · 1 min read", "0 words"]);
});

test("a changed setting shows at once, and saved ones are used", async () => {
  const { shown, change } = await start({ text: "Two words", saved: { unit: "characters" } });
  await change("readingTime", false);
  await change("unit", "words");
  assert.deepEqual(shown, ["9 characters · 1 min read", "9 characters", "2 words"]);
});

test("says what is missing without the permission", async () => {
  const { shown, notices } = await start({ refuse: true });
  assert.deepEqual(shown, []);
  assert.equal(notices.length, 1);
  assert.match(notices[0], /Allow/);
});

test("leaves out Org markup", async () => {
  const text = `#+title: Not counted
# nor this
* [#A] Buy */seeds/* :garden:shop:
SCHEDULED: <2027-01-05 Tue>
:PROPERTIES:
:ID: nope
:END:
- [ ] two [[https://example.org][nice links]]
1. [[denote:123]] —
| a | b |
|---+---|
庭の
`;
  // Buy seeds / two nice links / 123 — / a b / 庭の
  const { shown, change } = await start({ text });
  await change("unit", "characters");
  assert.deepEqual(shown, ["10 words · 1 min read", "33 characters · 1 min read"]);
});
