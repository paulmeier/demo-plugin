import { Plugin } from "@organik/plugin-api";

import { count } from "./count";

interface Settings {
  unit: "words" | "characters";
  readingTime: boolean;
}

const DEFAULTS: Settings = { unit: "words", readingTime: true };
const WORDS_A_MINUTE = 220;

export default class NoteCount extends Plugin {
  private settings = DEFAULTS;

  async onload() {
    // Only what the user changed is saved, so fill in the rest.
    this.settings = { ...DEFAULTS, ...((await this.loadData()) as Partial<Settings> | null) };

    await this.addSettingTab({
      settings: [
        {
          type: "choice",
          key: "unit",
          name: "Count in",
          default: DEFAULTS.unit,
          options: [
            { value: "words", name: "Words" },
            { value: "characters", name: "Characters" },
          ],
        },
        {
          type: "toggle",
          key: "readingTime",
          name: "Also show reading time",
          default: DEFAULTS.readingTime,
        },
      ],
      onChange: async (key, value) => {
        this.settings = { ...this.settings, [key]: value };
        await this.show();
      },
    });

    try {
      await this.on("note-open", () => this.show());
      await this.on("note-change", () => this.show());
    } catch {
      // The user can say no to any permission.
      await this.app.ui.notice("Allow “Read the open note” to count it.");
      return;
    }
    // A note that was open already.
    await this.show();
  }

  private async show() {
    const { notes, ui, format } = this.app;
    let note;
    try {
      note = await notes.getActiveNote();
    } catch {
      return;
    }
    if (!note) return;

    const counted = count(note.text);
    const amount = counted[this.settings.unit];
    // "1 word", "2 words"
    const unit = amount === 1 ? this.settings.unit.slice(0, -1) : this.settings.unit;
    let text = `${await format.number(amount)} ${unit}`;
    if (this.settings.readingTime && counted.words > 0) {
      const minutes = Math.max(1, Math.round(counted.words / WORDS_A_MINUTE));
      text += ` · ${await format.number(minutes)} min read`;
    }
    await ui.statusItem(text);
  }
}
