import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import StoryCard from "@/components/StoryCard";
import { fetchApprovedLetters } from "@/lib/letters";
import { withExamples, type WallStory } from "@/lib/wallStories";
import { trackEvent } from "@/lib/analytics";

const WALL_PAGE = "/letters-to-the-tooth-fairy";

/**
 * A few stories from the Wall of Stories, for pages other than the Wall's own,
 * so families find it (and add to it) from where they already are. Stories
 * load after mount, so the prerendered HTML has the heading and buttons only.
 */
const WallStrip = ({ from }: { from: string }) => {
  const [stories, setStories] = useState<WallStory[] | null>(null);

  useEffect(() => {
    fetchApprovedLetters(3)
      .then((letters) =>
        letters.map((l) => ({ key: l.id, letterType: l.letter_type, quality: l.quality, body: l.letter_body, cityState: l.city_state })),
      )
      .catch(() => [] as WallStory[])
      .then((real) => setStories(withExamples(real, 3)));
  }, []);

  const track = (destination: string) => trackEvent("wall_strip_click", { page: from, destination });

  return (
    <section className="py-16 md:py-20 bg-secondary/30" aria-labelledby="wall-strip-heading">
      <div className="container px-6 max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <h2 id="wall-strip-heading" className="font-display text-2xl md:text-3xl font-bold text-foreground mb-3">
            From the Wall of Stories
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            The good that lost teeth are doing, shared by families. Anonymous, no names ever, and read by a
            person before it goes up.
          </p>
        </div>

        {stories && (
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            {stories.map((s) => (
              <StoryCard key={s.key} story={s} compact />
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Button variant="magical" asChild>
            <a href={`${WALL_PAGE}#write`} onClick={() => track("add_story")}>
              <Sparkles className="w-4 h-4" /> Add your child&rsquo;s story
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href={`${WALL_PAGE}#wall`} onClick={() => track("read_wall")}>
              Read the Wall
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default WallStrip;
