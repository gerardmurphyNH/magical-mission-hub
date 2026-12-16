/**
 * The qualities a tooth can hold, and the small good each might do. One list
 * for the letter maker and the "your tooth" picker on the teeth page.
 *
 * Every `uses` line completes "I used a little of it to help ___", so it drops
 * straight into a letter: lowercase, no full stop, small everyday moments.
 */
export interface Quality {
  name: string;
  /** "It grew every time you ___." */
  grew: string;
  uses: [string, string, string];
}

export const QUALITIES: Quality[] = [
  {
    name: "Bravery",
    grew: "did something while you were still a little scared",
    uses: [
      "a shy kid raise their hand when the whole class is looking",
      "someone tell the truth when it would be easier not to",
      "a nervous swimmer let go of the side of the pool",
    ],
  },
  {
    name: "Kindness",
    grew: "noticed how someone else was feeling",
    uses: [
      "someone notice the kid sitting alone at lunch",
      "a stranger hold the door on somebody's hardest day",
      "two friends find their way back after an argument",
    ],
  },
  {
    name: "Creativity",
    grew: "made something that wasn't there before",
    uses: [
      "a bored kid turn an empty box into a ship",
      "a songwriter find the last line of a song",
      "a scientist look at an old problem a new way",
    ],
  },
  {
    name: "Patience",
    grew: "waited, even when waiting was hard",
    uses: [
      "a tired parent take one more slow breath",
      "a new reader sound out one more word",
      "a gardener wait for a seed nobody else believes in",
    ],
  },
  {
    name: "Curiosity",
    grew: "asked one more question",
    uses: [
      "a child ask the question the whole class was wondering about",
      "someone look under one more rock and find something new",
      "a busy grown-up stop and look at the stars again",
    ],
  },
  {
    name: "Generosity",
    grew: "shared something you wanted to keep",
    uses: [
      "someone share the last cookie without being asked",
      "a family set one more place at the table",
      "a kid pass on a toy that someone else will love",
    ],
  },
  {
    name: "Honesty",
    grew: "told the truth when nobody would have known",
    uses: [
      "someone own up to a mistake nobody saw",
      "a good friend say a hard thing gently",
      "a worried child tell someone what is wrong",
    ],
  },
  {
    name: "Perseverance",
    grew: "tried again after it went wrong",
    uses: [
      "a kid get back on the bike after the third fall",
      "someone try the hard part of the piano piece one more time",
      "a team keep going when they are losing",
    ],
  },
  {
    name: "Joy",
    grew: "laughed so hard that someone else started laughing too",
    uses: [
      "someone laugh on a day they didn't expect to",
      "a quiet house fill up with singing",
      "a grandparent dance in the kitchen",
    ],
  },
];

/** Same shape, for a quality the visitor types themselves (pass it tidied). */
export const usesForCustom = (quality: string): Quality["uses"] => [
  `someone find a little ${quality} on a day they were running low`,
  `a child far away feel ${quality} for the first time`,
  `a grown-up remember what ${quality} feels like`,
];

export const findQuality = (name: string): Quality | undefined =>
  QUALITIES.find((q) => q.name.toLowerCase() === name.trim().toLowerCase());
