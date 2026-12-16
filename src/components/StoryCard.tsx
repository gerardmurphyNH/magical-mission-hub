import { storyParts, storySegments, type WallStory } from "@/lib/wallStories";

/**
 * One Wall of Stories card. By default it shows the whole letter (anonymous:
 * no name is ever stored), with the family's own words highlighted so they
 * stand out from the template text that every letter shares. `compact` shows
 * only those words, for the short Wall strip on other pages.
 */
const StoryCard = ({ story, compact = false }: { story: WallStory; compact?: boolean }) => {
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

      {compact ? (
        <>
          <CompactStory story={story} />
          <figcaption className="text-sm text-muted-foreground mt-3">
            {fromFairy ? "The Tooth Fairy, writing back" : "A child, to the Tooth Fairy"}
            {story.cityState && <span className="italic"> · {story.cityState}</span>}
          </figcaption>
        </>
      ) : (
        <FullLetter story={story} />
      )}
    </figure>
  );
};

const FullLetter = ({ story }: { story: WallStory }) => {
  const fromFairy = story.letterType === "from";
  const city = story.cityState ? <span className="italic">{story.cityState}</span> : null;
  return (
    <>
      <blockquote className="flex-1 text-foreground/80 leading-relaxed space-y-2">
        <p className="text-foreground">{fromFairy ? "Dear friend," : "Dear Tooth Fairy,"}</p>
        <p>
          {storySegments(story.letterType, story.body).map((seg, i) =>
            seg.own ? (
              <span key={i} className="text-foreground font-semibold">
                {seg.text}
              </span>
            ) : (
              <span key={i}>{seg.text}</span>
            ),
          )}
        </p>
        <p className="text-foreground">{fromFairy ? "With love, the Tooth Fairy" : "Love,"}</p>
      </blockquote>
      <figcaption className="text-sm text-muted-foreground mt-1">
        {fromFairy
          ? city ? <>Written to a child in {city}</> : "Written to a child who lost a tooth"
          : city ? <>A child in {city}</> : "A child who lost a tooth"}
      </figcaption>
    </>
  );
};

const CompactStory = ({ story }: { story: WallStory }) => {
  const parts = storyParts(story.letterType, story.body);
  if (!parts) return <blockquote className="text-foreground/80 leading-relaxed flex-1">&ldquo;{story.body}&rdquo;</blockquote>;
  return (
    <div className="flex-1 space-y-2">
      {parts.reason && (
        <blockquote className="font-display text-lg text-foreground leading-snug">
          &ldquo;It&rsquo;s in there because {parts.reason}.&rdquo;
        </blockquote>
      )}
      <p className={parts.reason ? "text-foreground/75 leading-relaxed" : "font-display text-lg text-foreground leading-snug"}>
        {story.letterType === "from" ? (
          <>&ldquo;I used a little of it to help {parts.help}.&rdquo;</>
        ) : (
          <>Please use it to help {parts.help}.</>
        )}
      </p>
    </div>
  );
};

export default StoryCard;
