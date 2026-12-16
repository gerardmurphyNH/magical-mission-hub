import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { trackFAQOpen } from "@/lib/analytics";

interface PageFaqsProps {
  /** The same list the page passes to its FAQPage JSON-LD, so the two always match. */
  faqs: readonly { question: string; answer: string }[];
  heading?: string;
}

const PageFaqs = ({ faqs, heading = "Common questions" }: PageFaqsProps) => (
  <section className="mt-12">
    <h2 className="font-display text-2xl font-bold text-foreground mb-6">{heading}</h2>
    <Accordion
      type="single"
      collapsible
      className="space-y-3"
      onValueChange={(question) => question && trackFAQOpen(question)}
    >
      {faqs.map((faq) => (
        <AccordionItem
          key={faq.question}
          value={faq.question}
          className="magical-card border-0 data-[state=open]:shadow-magical transition-shadow"
        >
          <AccordionTrigger className="text-left font-display font-semibold text-foreground hover:text-primary transition-colors hover:no-underline px-0">
            {faq.question}
          </AccordionTrigger>
          <AccordionContent className="text-muted-foreground leading-relaxed pt-2">
            {faq.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);

export default PageFaqs;
