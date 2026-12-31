// The parts of organik's plugin API that this plugin uses. Organik supplies the
// module itself. Until its types are on npm, they are written out here.
declare module "@organik/plugin-api" {
  export interface Note {
    path: string;
    title: string;
    text: string;
  }

  export type Setting =
    | { type: "toggle"; key: string; name: string; description?: string; default?: boolean }
    | {
        type: "choice";
        key: string;
        name: string;
        description?: string;
        default?: string;
        options: { value: string; name: string }[];
      };

  export interface SettingTab {
    settings: Setting[];
    onChange?(key: string, value: unknown): void | Promise<void>;
  }

  export interface Command {
    id: string;
    name: string;
    callback(): void | Promise<void>;
  }

  export abstract class Plugin {
    readonly app: {
      notes: { getActiveNote(): Promise<Note | null> };
      ui: {
        notice(text: string): Promise<void>;
        /** Shows a small label with the open note, until the next one opens. */
        statusItem(text: string): Promise<void>;
      };
      format: { number(value: number): Promise<string> };
    };
    /** `note-change` comes once typing pauses. */
    on(event: "note-open" | "note-change", handler: () => void | Promise<void>): Promise<void>;
    /** In the command palette and the slash menu. Missing in older versions of organik. */
    addCommand?(command: Command): Promise<void>;
    loadData(): Promise<unknown>;
    saveData(data: unknown): Promise<void>;
    addSettingTab(tab: SettingTab): Promise<void>;
    onload(): Promise<void>;
    onunload(): Promise<void>;
  }
}
