import { useId } from "react";

interface SentenceBlankProps {
  /** Short heading above the box. */
  title: string;
  /** The start of the letter's sentence, shown inside the box, e.g. "Please use my tooth to help". */
  leadIn: string;
  /** What the letter puts straight after the answer, e.g. "." */
  after: string;
  value: string;
  onChange: (v: string) => void;
  /** The answer as the letter will print it (tidied). Empty hides the preview. */
  finished: string;
  /** A lowercase example that completes the sentence. */
  placeholder: string;
  examples: readonly string[];
}

/**
 * One blank in the letter, typed as the rest of a sentence. The old version
 * asked a question above an empty box, so people answered with a sentence of
 * their own ("to help brought it to the Fairy land"). Here the sentence starts
 * inside the box, phones don't force a capital, and the finished line shows
 * underneath as they type.
 */
const SentenceBlank = ({ title, leadIn, after, value, onChange, finished, placeholder, examples }: SentenceBlankProps) => {
  const id = useId();
  return (
    <div>
      <p className="font-display font-semibold text-foreground mb-2">{title}</p>
      <div className="rounded-lg border border-border bg-background px-4 py-3 focus-within:ring-2 focus-within:ring-primary">
        <label htmlFor={id} className="block text-muted-foreground leading-relaxed">
          {leadIn}&hellip;
        </label>
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          maxLength={300}
          autoCapitalize="none"
          placeholder={placeholder}
          aria-describedby={finished ? `${id}-preview` : undefined}
          className="block w-full resize-none bg-transparent text-foreground placeholder:text-muted-foreground/60 focus:outline-none leading-relaxed"
        />
      </div>
      {finished && (
        <p id={`${id}-preview`} className="mt-2 text-sm text-muted-foreground leading-relaxed break-words">
          In the letter: &ldquo;{leadIn} <span className="font-semibold text-foreground">{finished}</span>
          {after}&rdquo;
        </p>
      )}
      <p className="text-xs text-muted-foreground mt-2">Or start from one of these:</p>
      <div className="flex flex-wrap gap-2 mt-2">
        {examples.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className="text-xs px-2.5 py-1 rounded-full border border-border text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors text-left"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SentenceBlank;
