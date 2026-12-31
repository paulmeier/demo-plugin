// Counts what a reader sees and leaves out the Org markup. These are the rules
// of organik's own word count, so that the two agree.

const SKIPPED = /^(#\+|#$|# |(SCHEDULED|DEADLINE|CLOSED):|\|[-+|: ]*$)/;
const DRAWER = /^:[A-Za-z][\w-]*:$/;
const HEADING = /^\*+\s+(\[#[A-Za-z0-9]\]\s*)?/;
const TAGS = /\s+:([\w@#%]+:)+\s*$/;
const LIST_MARKER = /^\s*([-+]|\d+[.)]|\s+\*)\s+(\[[ xX-]\]\s*)?/;
const LINK = /\[\[([^\]]*)\](?:\[([^\]]*)\])?\]/g;
const LINK_TYPE = /^[a-z][a-z0-9+.-]*:(\/\/)?/;
const EMPHASIS = /(^|[\s({"'])([*/_=~+])(\S(?:.*?\S)?)\2(?=$|[\s.,;:!?)}"'-])/g;

// Each of these characters counts as a word.
const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/g;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

export function count(orgText: string): { words: number; characters: number } {
  let words = 0;
  let characters = 0;
  let inDrawer = false;
  for (const line of orgText.split("\n")) {
    const trimmed = line.trim();
    if (inDrawer) {
      inDrawer = trimmed.toUpperCase() !== ":END:";
    } else if (DRAWER.test(trimmed)) {
      inDrawer = true;
    } else if (trimmed && !SKIPPED.test(trimmed)) {
      const text = visible(line);
      characters += [...text].length;
      words += wordsIn(text);
    }
  }
  return { words, characters };
}

function visible(line: string): string {
  let text = HEADING.test(line)
    ? line.replace(HEADING, "").replace(TAGS, "")
    : line.replace(LIST_MARKER, "");
  if (text.trimStart().startsWith("|")) text = text.replaceAll("|", " ");
  text = text.replace(LINK, (_, target: string, name?: string) =>
    name ?? target.replace(LINK_TYPE, ""),
  );
  // Emphasis can hold more of it: */both/*.
  for (let before = ""; before !== text; ) {
    before = text;
    text = text.replace(EMPHASIS, "$1$3");
  }
  return text.trim().replace(/\s+/g, " ");
}

function wordsIn(text: string): number {
  let words = 0;
  const rest = text.replace(CJK, () => {
    words++;
    return " ";
  });
  for (const part of rest.split(" ")) {
    if (LETTER_OR_DIGIT.test(part)) words++;
  }
  return words;
}
