/**
 * LinkedIn recommendations shown in the home "What they say" section, right
 * below Experience. This file is the single place to edit them.
 *
 * Quotes are verbatim from LinkedIn: do not trim or reword. The only markup
 * allowed is **bold** around words to emphasise (rendered as <strong>);
 * testimonials.test.ts checks that stripping it gives back the original text.
 */

/**
 * Master switch. While false the section, its side-index entry and its
 * command-palette entry are all left out of the build.
 */
export const SHOW_TESTIMONIALS = true;

export interface Testimonial {
  name: string;
  /** Their current role, as on their LinkedIn headline. */
  role: string;
  /** How they know Franco, e.g. "CTO at Crombie · managed me directly". */
  context: string;
  /** Verbatim quote. Wrap key phrases in **double asterisks** to bold them. */
  quote: string;
  /** ISO date of the LinkedIn recommendation. */
  date: string;
  /** LinkedIn profile URL. Leave undefined and the name renders as plain text. */
  linkedinUrl?: string;
}

export const TESTIMONIALS: readonly Testimonial[] = [
  {
    name: "Francisco Giancarelli",
    role: "Co-Founder & CTO @ Volto",
    context: "CTO at Crombie · managed me directly",
    quote:
      "Franco was **one of my top engineers** back at Crombie. Not only was he among the best in technical knowledge, but more importantly, he understood **the relationship between business and technology** meaning he could **own complete problems**, take ownership and seeing them through **without any further input**.",
    date: "2026-11-16",
    linkedinUrl: undefined,
  },
  {
    name: "Agustina Alcaraz",
    role: "Product Operations Lead @ Cloom AI",
    context: "Worked together at Crombie · different teams",
    quote:
      "I had the opportunity to collaborate with him and can say that he is a Software Engineer who combines **strong technical skills with a great product mindset**. He always **looks beyond the code** to understand the problem, the impact on users, and what solution truly makes sense. He has **great judgment**, is **proactive**, and is an **excellent teammate**. I highly recommend him.",
    date: "2026-08-18",
    linkedinUrl: undefined,
  },
];
