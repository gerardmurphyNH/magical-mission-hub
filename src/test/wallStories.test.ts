import { describe, expect, it } from "vitest";
import { buildAnonymizedBody, EXAMPLE_STORIES, storyParts, storySegments, tidyHelp, tidyQuality, tidyReason } from "@/lib/wallStories";
import { QUALITIES } from "@/lib/qualities";

const own = (type: "to" | "from", body: string) => storySegments(type, body).filter((s) => s.own).map((s) => s.text);

describe("fill-in-the-blank answers", () => {
  it.each([
    ["A kid who needs a friend", "a kid who needs a friend"],
    ["Another child be brave through having a wobbly tooth.", "another child be brave through having a wobbly tooth"],
    ["People who are feeling down", "people who are feeling down"],
    ["To help a shy kid speak up", "a shy kid speak up"],
    ["help someone who is sad", "someone who is sad"],
    ["She used it to help a boy be brave!", "a boy be brave"],
    ["Please use it to help kids\nwho are sick", "kids who are sick"],
    ["Santa's elves make toys", "Santa's elves make toys"],
    ["helpless animals", "helpless animals"],
    ["Help", "help"],
  ])("help: %s", (raw, want) => expect(tidyHelp(raw)).toBe(want));

  it.each([
    ["Because I was scared but did it anyway.", "I was scared but did it anyway"],
    ["because of my brother", "of my brother"],
    ["i was brave and i'm proud", "I was brave and I'm proud"],
    ["I'm always kind", "I'm always kind"],
    ["She never gives up", "she never gives up"],
  ])("reason: %s", (raw, want) => expect(tidyReason(raw)).toBe(want));

  it("keeps the child's own name capitalised", () => {
    expect(tidyReason("Maya never gives up", "Maya")).toBe("Maya never gives up");
    expect(tidyReason("Will tried hard", "Will")).toBe("Will tried hard");
  });

  it("lowercases the quality mid-sentence", () => {
    expect(tidyQuality("Bravery")).toBe("bravery");
    expect(buildAnonymizedBody("to", "Bravery", "Because I tried", "A friend")).toContain(
      "is bravery - because I tried. Please use it to help a friend. I hope",
    );
  });
});

describe("Wall stories", () => {
  it("tidies answers stored before the form cleaned them up", () => {
    const body =
      "Thank you for the tooth - I found it safely. When I looked closely, I saw the quality growing inside it: Bravery. That's exactly what the world needs more of, so I used a little of it to help Another child be brave through having a wobbly tooth. - a small spark, passed along. I left a little something behind.";
    expect(own("from", body)).toEqual(["another child be brave through having a wobbly tooth"]);
    const text = storySegments("from", body).map((s) => s.text).join("");
    expect(text).toContain("inside it: bravery. That's");
    expect(text).toContain("wobbly tooth - a small spark");
  });

  it("still parses every story the form can build", () => {
    for (const s of EXAMPLE_STORIES) {
      expect(storyParts(s.letterType, s.body)).not.toBeNull();
      expect(own(s.letterType, s.body)).toHaveLength(s.letterType === "to" ? 2 : 1);
    }
  });

  it("shows anything unrecognised as it was stored", () => {
    expect(storySegments("to", "Something odd.")).toEqual([{ text: "Something odd.", own: false }]);
  });
});

describe("quality examples", () => {
  it("every example drops into a letter unchanged", () => {
    for (const q of QUALITIES) {
      expect(q.uses).toHaveLength(3);
      for (const use of q.uses) expect(tidyHelp(use)).toBe(use);
    }
  });
});
