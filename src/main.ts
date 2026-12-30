import { Plugin } from "@organik/plugin-api";

interface Settings {
  unit: "words" | "characters";
  readingTime: boolean;
}

const DEFAULTS: Settings = { unit: "words", readingTime: false };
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

    await this.show();
  }

  private async show() {
    const { notes, ui, format } = this.app;
    let note;
    try {
      note = await notes.getActiveNote();
    } catch {
      // The user can say no to any permission.
      await ui.notice("Allow “Read the open note” to count it.");
      return;
    }
    if (!note) {
      await ui.notice("Open a note to count it.");
      return;
    }

    const words = note.text.split(/\s+/).filter(Boolean).length;
    const count = this.settings.unit === "words" ? words : [...note.text].length;
    let message = `${note.title}: ${await format.number(count)} ${this.settings.unit}`;
    if (this.settings.readingTime) {
      const minutes = Math.max(1, Math.round(words / WORDS_A_MINUTE));
      message += `, about ${await format.number(minutes)} min to read`;
    }
    await ui.notice(message);
  }
}
