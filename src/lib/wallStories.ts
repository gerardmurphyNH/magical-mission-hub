import type { LetterType } from "@/lib/letters";

/**
 * Tidies a parent's typed answer so it reads inside a sentence:
 * "Another child be brave." -> "another child be brave". Drops trailing
 * punctuation (the templates add their own) and lowercases a capitalised
 * first word, but leaves "I", acronyms and anything that isn't Capital+lower.
 */
export function tidyClause(raw: string): string {
  let s = raw.trim().replace(/[\s.!?…]+$/u, "");
  if (/^[A-Z][a-z]/.test(s) && !/^I\b/.test(s)) s = s[0].toLowerCase() + s.slice(1);
  return s;
}

// Builds the CORE story only - no name, ever. This is what's stored and shown
// on the public wall, so a child's name can never leak through the prose itself.
export const buildAnonymizedBody = (type: LetterType, quality: string, reason: string, helpText: string): string =>
  type === "to"
    ? `I lost a tooth today. I think the quality inside it is ${quality} - because ${tidyClause(reason)}. Please use it to help ${tidyClause(helpText)}. I hope it does some good in the world.`
    : `Thank you for the tooth - I found it safely. When I looked closely, I saw the quality growing inside it: ${quality}. That's exactly what the world needs more of, so I used a little of it to help ${tidyClause(helpText)} - a small spark, passed along. I left a little something behind. Not to buy the tooth, but to say thank you, and to keep the good going.`;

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
    return m ? { reason: tidyClause(m[1]), help: tidyClause(m[2]) } : null;
  }
  const m = body.match(/so I used a little of it to help (.+?) - a small spark, passed along/s);
  return m ? { help: tidyClause(m[1]) } : null;
}

export interface StorySegment {
  text: string;
  /** The family's own words, as opposed to the template around them. */
  own: boolean;
}

/**
 * The whole stored story, split so the family's own words can be highlighted.
 * Falls back to one plain segment for anything that doesn't match a template.
 */
export function storySegments(type: LetterType, body: string): StorySegment[] {
  const m =
    type === "to"
      ? body.match(/^(.*? - because )(.+?)(\. Please use it to help )(.+?)(\. I hope it does some good.*)$/s)
      : body.match(/^(.*?so I used a little of it to help )(.+?)( - a small spark, passed along.*)$/s);
  if (!m) return [{ text: body, own: false }];
  return m.slice(1).map((text, i) => ({ text, own: i % 2 === 1 }));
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
