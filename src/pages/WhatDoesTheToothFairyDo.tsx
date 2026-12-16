import { Link } from "react-router-dom";
import { Sparkles, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import RelatedPages from "@/components/RelatedPages";
import PageFaqs from "@/components/PageFaqs";
import PageSeo from "@/components/PageSeo";
import LiteYouTube from "@/components/LiteYouTube";
import YourToothPicker from "@/components/YourToothPicker";
import { YOUTUBE_CHANNEL_URL, YOUTUBE_VIDEO_URL } from "@/lib/config";
import { trackCTAClick, trackEvent } from "@/lib/analytics";

const SITE_URL = "https://wigglytoothworkshop.com/";
const SHORT_VIDEO_ID = "EKcMHucpQcU";

const faqs = [
  {
    question: "What does the Tooth Fairy do with the teeth she collects?",
    answer:
      "She draws out the quality that grew inside each tooth - courage, kindness, creativity, patience - and weaves it back into the world in small, quiet ways. The tooth is just the container; the quality is what she's really after.",
  },
  {
    question: "Why does the Tooth Fairy want teeth and not something else?",
    answer:
      "Because a baby tooth is with you for years, through first days of school and first brave moments, and then lets go at just the right time. A tooth that has been there for all of that holds all of that.",
  },
  {
    question: "Does the Tooth Fairy take adult teeth too?",
    answer:
      "No. Adult teeth are permanent; they're not meant to be collected. The baby teeth are the special ones: they fall away naturally at exactly the moment when a child is ready for something bigger. That timing isn't an accident.",
  },
  {
    question: "What happens to baby teeth after the Tooth Fairy takes them?",
    answer:
      "Each baby tooth is carried back to her workshop, where its quality is gently drawn out, logged, and catalogued by virtue and by year. Particularly rare teeth are kept in the archive; the rest are returned to the earth once their quality has been used. Nothing is wasted.",
  },
  {
    question: "Why does the Tooth Fairy keep and catalogue the teeth?",
    answer:
      "Because every tooth holds a record of a real moment a child grew through. Sorting them by virtue lets her find exactly the right quality when some corner of the world is running low on it.",
  },
  {
    question: "What if I want to keep my tooth?",
    answer:
      "The Tooth Fairy understands. Some families keep teeth as keepsakes, and she respects that. If there's no tooth under the pillow, she simply moves on. The qualities in a kept tooth stay with the family.",
  },
  {
    question: "Why does she leave money behind?",
    answer:
      "The coin or bill is a thank-you and an acknowledgment - the work you did while growing that tooth was real, it mattered, and it's going to help somebody.",
  },
  {
    question: "Is the exchange fair?",
    answer:
      "That depends on how you think about it. You give her something that took years to grow, packed with memories and qualities. She gives you some money in return. But the money isn't the point. The point is that what was in your tooth is now out in the world, doing something good. Most people would say that's more than fair.",
  },
];

const FilmCTA = () => (
  <div className="my-8 p-6 rounded-2xl bg-secondary/50 border border-border text-center">
    <Sparkles className="w-6 h-6 text-primary mx-auto mb-3" />
    <p className="font-display font-semibold text-foreground mb-2">
      Want to see this idea come to life?
    </p>
    <p className="text-muted-foreground text-sm mb-4">
      Watch <em>The Tooth Fairy's Secret Workshop</em> — the short film that answers this very question.
    </p>
    <div className="flex flex-col sm:flex-row gap-3 justify-center">
      <Button variant="magical" size="sm" asChild>
        <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer">
          Watch the Short Film
        </a>
      </Button>
      <Button variant="workshop" size="sm" asChild>
        <a href="/#signup" onClick={() => trackCTAClick("seo_page_what_tf_does")}>
          Join the Workshop
        </a>
      </Button>
    </div>
  </div>
);

const WhatDoesTheToothFairyDo = () => {
  return (
    <div className="min-h-screen bg-background">
      <PageSeo
        title="What Does the Tooth Fairy Do With Teeth? See What Yours Does"
        description="Choose the quality in your tooth, like bravery or kindness, and see what the Tooth Fairy might do with it. The mystery is revealed in a short video."
        canonical="https://wigglytoothworkshop.com/what-does-the-tooth-fairy-do-with-teeth"
        jsonLd={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Wiggly Tooth Workshop",
                  item: "https://wigglytoothworkshop.com/",
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "What Does the Tooth Fairy Do With Teeth?",
                  item: "https://wigglytoothworkshop.com/what-does-the-tooth-fairy-do-with-teeth",
                },
              ],
            },
            {
              "@type": "Article",
              datePublished: "2026-06-01",
              dateModified: "2026-12-16",
              author: { "@type": "Organization", name: "Wiggly Tooth Workshop", url: "https://wigglytoothworkshop.com/" },
              headline: "What Does the Tooth Fairy Do With Teeth?",
              description:
                "Inside the Tooth Fairy's workshop: why she wants teeth specifically, how baby teeth are collected, the qualities inside them drawn out, and what happens to the teeth afterward.",
              mainEntityOfPage:
                "https://wigglytoothworkshop.com/what-does-the-tooth-fairy-do-with-teeth",
              publisher: {
                "@type": "Organization",
                name: "Wiggly Tooth Workshop",
                url: "https://wigglytoothworkshop.com/",
              },
              // Ties this page to the film entity — the short film shows exactly
              // why she collects teeth and what she does with them.
              mentions: {
                "@type": "Movie",
                name: "The Tooth Fairy's Secret Workshop",
                url: "https://wigglytoothworkshop.com/watch",
                sameAs: [
                  "https://www.wikidata.org/wiki/Q140607725",
                  "https://www.imdb.com/title/tt43689600/",
                  "https://www.themoviedb.org/movie/1733539-the-tooth-fairy-s-secret-workshop",
                ],
              },
            },
            // No VideoObject here for the embedded short — GSC flagged it as
            // "video isn't on a watch page" (2026-07-31). This is a text-first
            // article page, not a video-first watch page like /watch, so Google
            // doesn't recognize it as the short's home even though the short's
            // topic matches this page 1:1. The embed itself stays (good for
            // engagement); only the schema claim is removed.
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.answer,
                },
              })),
            },
          ],
        }}
      />
      <NavBar />
      <main className="container px-6 py-16 max-w-2xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-10"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Wiggly Tooth Workshop
        </Link>

        <span className="inline-block text-xs font-semibold uppercase tracking-wide text-primary bg-primary/10 px-3 py-1 rounded-full mb-5">
          The Big Question
        </span>

        <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-6 leading-tight">
          What Does the Tooth Fairy Do With Teeth?
        </h1>

        <p className="text-muted-foreground text-lg leading-relaxed mb-6">
          The Tooth Fairy looks for the good that grew inside each tooth, like bravery or
          kindness, and passes it on to someone in the world who needs a little more of it.
          The tooth was only keeping it safe. Choose what grew in yours to see where it
          might go.
        </p>

        <YourToothPicker videoAnchorId="watch-the-short" />

        <div id="watch-the-short" className="my-8 scroll-mt-24">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary mb-3 text-center">
            Watch: What Does the Tooth Fairy Actually Do With the Teeth?
          </p>
          <LiteYouTube
            videoId={SHORT_VIDEO_ID}
            title="What Does the Tooth Fairy Actually Do With the Teeth? - Wiggly Tooth Workshop"
            location="what_does_tf_do_short"
          />
          <p className="text-sm text-muted-foreground text-center mt-3">
            Want the full story?{" "}
            <a
              href={YOUTUBE_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
              onClick={() => trackEvent("social_click", { platform: "youtube", location: "what_does_tf_do" })}
            >
              Watch the short film
            </a>
          </p>
        </div>

        <div className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-foreground">
            Why does the Tooth Fairy collect teeth?
          </h2>
          <p className="text-foreground leading-relaxed">
            You might wonder why she doesn't collect something else: your drawings, your
            favorite toys, the notes you passed in class. But teeth are different. A tooth
            grows slowly, over years, inside your jaw. It's there during your first day of
            school and your first time staying at a friend's house. It's there when you try
            something scary for the first time, and when you're kind to someone who was
            having a bad day. It absorbs all of that — not in a way you can see, but in a
            way the Tooth Fairy can sense.
          </p>
          <p className="text-foreground leading-relaxed">
            And then, at just the right moment, it falls out. That timing isn't a
            coincidence. The tooth falls when it's ready, when it has grown alongside you
            long enough to hold something real.
          </p>

          <h2 className="font-display text-2xl font-bold text-foreground">
            The tooth is just the container
          </h2>
          <p className="text-foreground leading-relaxed">
            What the Tooth Fairy is really collecting isn't calcium and enamel. It's
            the invisible thing that grew inside the tooth while it was yours: courage,
            kindness, creativity, patience, or wonder.
          </p>
          <p className="text-foreground leading-relaxed">
            A tooth that fell out after a child faced something scary holds bravery. A
            tooth that came loose while a child was learning to be gentle holds kindness.
            These qualities don't disappear when the tooth does — they get extracted,
            catalogued, and put to work.
          </p>

          <h2 className="font-display text-2xl font-bold text-foreground">
            The workshop
          </h2>
          <p className="text-foreground leading-relaxed">
            The Tooth Fairy's workshop looks a bit like a library, if libraries
            sparkled. Millions of teeth, sorted by virtue, organized by year, catalogued
            by country. The Tooth Fairy and her small team process each tooth carefully —
            extracting its virtue, logging it, and preparing it for use.
          </p>
          <p className="text-foreground leading-relaxed">
            The virtues extracted from children's teeth are then woven back into the
            world in ways that are hard to see but easy to feel. The stranger who held a
            door open when you really needed it. The child who shared when it cost them
            something. The courage that appeared, unexpectedly, when someone needed to
            be brave.
          </p>
          <figure className="my-8 py-6 px-8 rounded-2xl bg-secondary/40 border border-border text-center">
            <blockquote className="font-display text-xl md:text-2xl font-semibold text-foreground leading-snug italic">
              "Not as miracles. Not as wishes granted.
              <br className="hidden md:block" />
              As small, invisible nudges."
            </blockquote>
          </figure>
          <p className="text-foreground leading-relaxed">
            A moment of patience that keeps something from falling apart. An unexpected
            kindness that arrives at exactly the right time. The Tooth Fairy doesn't change
            the world dramatically. She tends to it - gently, precisely, while it sleeps.
          </p>

          <h2 className="font-display text-2xl font-bold text-foreground">
            Why she leaves something behind
          </h2>
          <p className="text-foreground leading-relaxed">
            The coin (or bill, depending on the Tooth Fairy's current exchange rate) is
            a thank-you. You're giving something that took real time and real growth to
            produce. A small piece of yourself. The Tooth Fairy doesn't take that lightly.
          </p>
          <p className="text-foreground leading-relaxed">
            The payment is also an acknowledgment: the work you did while growing that
            tooth was real, it mattered, and it's going to help somebody.
          </p>

          <h2 className="font-display text-2xl font-bold text-foreground">
            What happens to the tooth after
          </h2>
          <p className="text-foreground leading-relaxed">
            Some teeth are kept. Particularly special ones — teeth that held a very
            rare or very concentrated virtue — are preserved in the archive. Most teeth
            are returned to the earth eventually, once their virtue has been extracted.
            Nothing is wasted.
          </p>

          <h2 className="font-display text-2xl font-bold text-foreground">
            What happens to baby teeth?
          </h2>
          <p className="text-foreground leading-relaxed">
            Once a baby tooth leaves the pillow, the Tooth Fairy carries it back to her
            workshop. There, she gently draws out the quality that grew inside it while
            it was yours — the bravery, the kindness, the patience — and that quality is
            what goes to work in the world. The tooth itself was only ever holding it
            safe.
          </p>
          <p className="text-foreground leading-relaxed">
            The tooth is then carefully kept. Each one is logged and catalogued by
            virtue, by year, and by the child it came from, so the workshop always knows
            exactly what it has and where it came from. Baby teeth aren't tossed aside;
            they're treated like what they are — small records of a child growing up.
          </p>
          <p className="text-foreground leading-relaxed">
            The rarest teeth stay in the archive for good. The rest rest quietly until
            their quality has been fully used, and then they're returned, softly, to the
            earth. So the honest answer to "what happens to baby teeth" is this: the
            quality inside them is set loose to help someone, and the teeth themselves
            are looked after with more care than most people would guess.
          </p>

          <h2 className="font-display text-2xl font-bold text-foreground">
            Why it only works with children's teeth
          </h2>
          <p className="text-foreground leading-relaxed">
            Adult teeth stay in. They're not meant to fall. And in a way, that makes sense;
            adults have already grown their qualities. The Tooth Fairy's work happens in
            childhood, when everything is new, and when the best qualities are grown.
          </p>
          <p className="text-foreground leading-relaxed">
            That's why the Tooth Fairy visits children specifically, and why she comes
            every time — because every tooth matters. Every lost tooth holds something the
            world can use.
          </p>
        </div>

        <PageFaqs faqs={faqs} />

        <FilmCTA />

        <div className="mt-10 pt-8 border-t border-border">
          <h3 className="font-display text-lg font-semibold text-foreground mb-4">
            More questions from curious kids
          </h3>
          <ul className="space-y-2">
            <li>
              <Link to="/is-the-tooth-fairy-real" className="text-sm text-primary hover:underline">
                Is the Tooth Fairy real? →
              </Link>
            </li>
            <li>
              <Link to="/why-does-the-tooth-fairy-leave-money" className="text-sm text-primary hover:underline">
                Why does the Tooth Fairy leave money? →
              </Link>
            </li>
            <li>
              <Link to="/how-much-does-the-tooth-fairy-leave" className="text-sm text-primary hover:underline">
                How much does the Tooth Fairy leave? →
              </Link>
            </li>
            <li>
              <Link to="/watch" className="text-sm text-primary hover:underline">
                Watch the short film →
              </Link>
            </li>
            <li>
              <Link to="/printables" className="text-sm text-primary hover:underline">
                Free Tooth Fairy printables →
              </Link>
            </li>
          </ul>
        </div>
      </main>
      <RelatedPages
        from="/what-does-the-tooth-fairy-do-with-teeth"
        links={["/why-does-the-tooth-fairy-leave-money", "/is-the-tooth-fairy-real", "/tooth-fairy-story"]}
      />
      <Footer />
    </div>
  );
};

export default WhatDoesTheToothFairyDo;
