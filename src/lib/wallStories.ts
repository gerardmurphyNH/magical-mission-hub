import type { LetterType } from "@/lib/letters";

// First words that stay capitalised mid-sentence. Not exhaustive: the form
// shows the finished sentence as people type, so they can reword the rest.
const KEEP_CAPITAL =
  /^(Santa|Rudolph|Christmas|Easter|Halloween|Thanksgiving|God|Jesus|Mr|Mrs|Ms|Dr|Mom|Mum|Mommy|Mummy|Dad|Daddy|Grandma|Grandpa|Grandad|Nana|Papa|January|February|April|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/;

/**
 * Tidies a parent's typed answer so it reads inside a sentence:
 * "Another child be brave." -> "another child be brave". Drops trailing
 * punctuation (the templates add their own), lowercases a capitalised first
 * word and fixes a lone "i". Leaves "I", acronyms, the names above and the
 * child's own name (pass it as `name`) alone.
 */
export function tidyClause(raw: string, name = ""): string {
  let s = raw.trim().replace(/\s+/g, " ").replace(/[\s.!?…]+$/u, "");
  s = s.replace(/(^|\s)i(?=$|[\s,]|['’](?:m|ve|ll|d)\b)/g, "$1I");
  const first = s.split(/[\s,'’]/)[0];
  const isName = KEEP_CAPITAL.test(s) || (!!name && first === name.trim().split(/\s/)[0]);
  if (/^(?:[A-Z][a-z]|A\s)/.test(s) && !isName) s = s[0].toLowerCase() + s.slice(1);
  return s;
}

/** Drops a retyped lead-in, unless it's the whole answer. */
const dropLeadIn = (raw: string, leadIn: RegExp) => {
  const s = raw.trim();
  return s.replace(leadIn, "").trim() || s;
};

/** The blank after "because ___". People often retype the "because". */
export const tidyReason = (raw: string, name?: string): string =>
  tidyClause(dropLeadIn(raw, /^[\s.…]*because\b[\s,:]*/i), name);

/** The blank after "to help ___". People often retype "to help" or "she used it to help". */
export const tidyHelp = (raw: string, name?: string): string =>
  tidyClause(
    dropLeadIn(raw, /^[\s.…]*(?:please\s+)?(?:(?:she|I)\s+)?(?:used?\s+(?:it|my tooth|a little of it)\s+)?(?:to\s+)?help(?:ed|s)?\b[\s,:]*/i),
    name,
  );

/** "Bravery" -> "bravery", for the middle of a sentence. */
export const tidyQuality = (raw: string): string => tidyClause(raw);

// Builds the CORE story only - no name, ever. This is what's stored and shown
// on the public wall. `name` is only used to spot the child's name inside an
// answer and leave its capital alone, so a moderator can see it; it is never added.
export const buildAnonymizedBody = (type: LetterType, quality: string, reason: string, helpText: string, name?: string): string =>
  type === "to"
    ? `I lost a tooth today. I think the quality inside it is ${tidyQuality(quality)} - because ${tidyReason(reason, name)}. Please use it to help ${tidyHelp(helpText, name)}. I hope it does some good in the world.`
    : `Thank you for the tooth - I found it safely. When I looked closely, I saw the quality growing inside it: ${tidyQuality(quality)}. That's exactly what the world needs more of, so I used a little of it to help ${tidyHelp(helpText, name)} - a small spark, passed along. I left a little something behind. Not to buy the tooth, but to say thank you, and to keep the good going.`;

export interface StoryParts {
  /** TO letters: why the child thinks the quality is there. */
  reason?: string;
  /** What the quality is (or was) used to help. */
  help: string;
}

/**
 * Pulls the family's own words back out of a stored story. Every story is
 * built from the same two templates above, so showing the whole thing on
 * each card repeats the same sentences over and over; the cards show just
 * the parts that are unique. Returns null for anything that doesn't match,
 * and the card falls back to the full text.
 */
export function storyParts(type: LetterType, body: string): StoryParts | null {
  if (type === "to") {
    const m = body.match(/I think the quality inside it is .+? - because (.+?)\. Please use it to help (.+?)\. I hope it does some good/s);
    return m ? { reason: tidyReason(m[1]), help: tidyHelp(m[2]) } : null;
  }
  const m = body.match(/so I used a little of it to help (.+?) - a small spark, passed along/s);
  return m ? { help: tidyHelp(m[1]) } : null;
}

export interface StorySegment {
  text: string;
  /** The family's own words, as opposed to the template around them. */
  own: boolean;
}

/**
 * The whole stored story, split so the family's own words can be highlighted.
 * Answers are tidied on the way out, because older stories were stored as
 * typed. Falls back to one plain segment for anything that doesn't match a
 * template.
 */
export function storySegments(type: LetterType, body: string): StorySegment[] {
  const m =
    type === "to"
      ? body.match(/^(.*? - because )(.+?)(\. Please use it to help )(.+?)(\. I hope it does some good.*)$/s)
      : body.match(/^(.*?so I used a little of it to help )(.+?)( - a small spark, passed along.*)$/s);
  if (!m) return [{ text: body, own: false }];
  return m.slice(1).map((text, i) => {
    if (i % 2 === 1) return { text: type === "to" && i === 1 ? tidyReason(text) : tidyHelp(text), own: true };
    // The quality sits mid-sentence in the opening part: "inside it: Bravery."
    return { text: text.replace(/(inside it(?::| is) )([A-Z])(?=[a-z])/, (_, lead, c) => lead + c.toLowerCase()), own: false };
  });
}

export interface WallStory {
  key: string;
  letterType: LetterType;
  quality: string;
  body: string;
  cityState?: string | null;
  example?: boolean;
}

// Example wall entries, shown (labelled "Example") so the wall never looks
// empty until enough real, moderated stories arrive.
export const EXAMPLE_STORIES: WallStory[] = [
  { key: "example-0", example: true, letterType: "to", quality: "Bravery", cityState: "Nashua, NH", body: buildAnonymizedBody("to", "bravery", "I lost my tooth at school and wasn't even scared", "someone who feels nervous") },
  { key: "example-1", example: true, letterType: "to", quality: "Kindness", cityState: "Dedham, MA", body: buildAnonymizedBody("to", "kindness", "I helped my little sister when she was sad", "someone who needs a friend today") },
  { key: "example-2", example: true, letterType: "from", quality: "Perseverance", body: buildAnonymizedBody("from", "perseverance", "", "someone keep trying instead of giving up") },
  { key: "example-3", example: true, letterType: "to", quality: "Curiosity", cityState: "Portland, ME", body: buildAnonymizedBody("to", "curiosity", "I always ask a hundred questions", "someone who wants to learn something new") },
];

/** Real stories first, topped up with examples to reach `min` cards. */
export function withExamples(real: WallStory[], min: number): WallStory[] {
  return [...real, ...EXAMPLE_STORIES.slice(0, Math.max(0, min - real.length))];
}
