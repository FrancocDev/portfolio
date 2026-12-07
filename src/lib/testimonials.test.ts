import { describe, expect, it } from "vitest";
import { TESTIMONIALS } from "./constants/testimonials";

// The LinkedIn text, exactly as written. Bold markers in the data must not
// change a single character of it.
const ORIGINAL_QUOTES: Record<string, string> = {
  "Francisco Giancarelli":
    "Franco was one of my top engineers back at Crombie. Not only was he among the best in technical knowledge, but more importantly, he understood the relationship between business and technology meaning he could own complete problems, take ownership and seeing them through without any further input.",
  "Agustina Alcaraz":
    "I had the opportunity to collaborate with him and can say that he is a Software Engineer who combines strong technical skills with a great product mindset. He always looks beyond the code to understand the problem, the impact on users, and what solution truly makes sense. He has great judgment, is proactive, and is an excellent teammate. I highly recommend him.",
};

describe("testimonials", () => {
  it("keeps every quote verbatim apart from bold markers", () => {
    expect(TESTIMONIALS.map(t => t.name)).toEqual(Object.keys(ORIGINAL_QUOTES));
    for (const t of TESTIMONIALS) {
      expect(t.quote.replaceAll("**", "")).toBe(ORIGINAL_QUOTES[t.name]);
    }
  });

  it("uses balanced bold markers", () => {
    for (const t of TESTIMONIALS) {
      expect(t.quote.split("**").length % 2).toBe(1);
    }
  });
});
