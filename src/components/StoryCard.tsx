import { storyParts, type WallStory } from "@/lib/wallStories";

/**
 * One Wall of Stories card. Shows only what's unique to the family (the
 * child's reason and the good it did), not the full template letter, which
 * is identical from story to story.
 */
const StoryCard = ({ story }: { story: WallStory }) => {
  const parts = storyParts(story.letterType, story.body);
  const fromFairy = story.letterType === "from";

  return (
    <figure className="magical-card flex flex-col">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="inline-block text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
          {story.quality}
        </span>
        {story.example && (
          <span className="inline-block text-[0.625rem] font-semibold uppercase tracking-wide text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            Example
          </span>
        )}
      </div>

      {parts ? (
        <div className="flex-1 space-y-2">
          {parts.reason && (
            <blockquote className="font-display text-lg text-foreground leading-snug">
              &ldquo;It&rsquo;s in there because {parts.reason}.&rdquo;
            </blockquote>
          )}
          <p className={parts.reason ? "text-foreground/75 leading-relaxed" : "font-display text-lg text-foreground leading-snug"}>
            {fromFairy ? (
              <>&ldquo;I used a little of it to help {parts.help}.&rdquo;</>
            ) : (
              <>Please use it to help {parts.help}.</>
            )}
          </p>
        </div>
      ) : (
        <blockquote className="text-foreground/80 leading-relaxed flex-1">&ldquo;{story.body}&rdquo;</blockquote>
      )}

      <figcaption className="text-sm text-muted-foreground mt-3">
        {fromFairy ? "The Tooth Fairy, writing back" : "A child, to the Tooth Fairy"}
        {story.cityState && <span className="italic"> · {story.cityState}</span>}
      </figcaption>
    </figure>
  );
};

export default StoryCard;
