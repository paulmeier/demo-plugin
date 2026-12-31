import { Note, Plugin } from "@organik/plugin-api";

import { count } from "./count";

interface Settings {
  unit: "words" | "characters";
  readingTime: boolean;
}

const DEFAULTS: Settings = { unit: "words", readingTime: true };
const WORDS_A_MINUTE = 220;
const NOT_ALLOWED = "Allow “Read the open note” to count it.";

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

    // An organik from before commands doesn't have this. The label still works.
    await this.addCommand?.({
      id: "show-word-count",
      name: "Show word count",
      callback: () => this.tellWords(),
    });

    try {
      await this.on("note-open", () => this.show());
      await this.on("note-change", () => this.show());
    } catch {
      // The user can say no to any permission.
      await this.app.ui.notice(NOT_ALLOWED);
      return;
    }
    // A note that was open already.
    await this.show();
  }

  private async show() {
    const { notes, ui } = this.app;
    let note;
    try {
      note = await notes.getActiveNote();
    } catch {
      return;
    }
    if (note) await ui.statusItem(await this.describe(note, this.settings.unit));
  }

  /** The command. Always in words, whatever the label counts. */
  private async tellWords() {
    const { notes, ui } = this.app;
    let note;
    try {
      note = await notes.getActiveNote();
    } catch {
      await ui.notice(NOT_ALLOWED);
      return;
    }
    await ui.notice(note ? await this.describe(note, "words") : "Open a note to count it.");
  }

  private async describe(note: Note, counting: Settings["unit"]) {
    const { format } = this.app;
    const counted = count(note.text);
    const amount = counted[counting];
    // "1 word", "2 words"
    const unit = amount === 1 ? counting.slice(0, -1) : counting;
    let text = `${await format.number(amount)} ${unit}`;
    if (this.settings.readingTime && counted.words > 0) {
      const minutes = Math.max(1, Math.round(counted.words / WORDS_A_MINUTE));
      text += ` · ${await format.number(minutes)} min read`;
    }
    return text;
  }
}
