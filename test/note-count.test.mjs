// Runs the built main.js the way organik does, against a made-up app.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const code = readFileSync(new URL("../main.js", import.meta.url), "utf8");

async function start({ note, saved = null, refuse = false }) {
  const notices = [];
  let tab;
  class Plugin {
    app = {
      notes: {
        getActiveNote: async () => {
          if (refuse) throw new Error("not allowed");
          return note;
        },
      },
      ui: { notice: async (text) => void notices.push(text) },
      format: { number: async (n) => String(n) },
    };
    loadData = async () => saved;
    addSettingTab = async (t) => void (tab = t);
  }
  const module = { exports: {} };
  new Function("module", "exports", "require", code)(module, module.exports, (name) => {
    assert.equal(name, "@organik/plugin-api");
    return { Plugin };
  });
  await new module.exports.default().onload();
  return { notices, change: (key, value) => tab.onChange(key, value) };
}

const note = { path: "a.org", title: "Garden", text: "Plant  the\ntomatoes 🍅" };

test("counts words when it starts", async () => {
  assert.deepEqual((await start({ note })).notices, ["Garden: 4 words"]);
});

test("a changed setting shows the count again", async () => {
  const { notices, change } = await start({ note });
  await change("unit", "characters");
  await change("readingTime", true);
  assert.deepEqual(notices.slice(1), [
    "Garden: 21 characters",
    "Garden: 21 characters, about 1 min to read",
  ]);
});

test("uses saved settings", async () => {
  const { notices } = await start({ note, saved: { unit: "characters" } });
  assert.deepEqual(notices, ["Garden: 21 characters"]);
});

test("says what is missing without the permission or an open note", async () => {
  assert.match((await start({ refuse: true })).notices[0], /Allow/);
  assert.match((await start({ note: null })).notices[0], /Open a note/);
});
