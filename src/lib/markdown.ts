// @ts-expect-error — markdown-it ships no type declarations
import MarkdownIt from "markdown-it";

/**
 * Render markdown to HTML with an optional className applied to every
 * <p> tag. A fresh renderer is created per call so renderer rules are
 * never mutated on a shared instance.
 */
export function markdownToHtml(markdown: string, className?: string): string {
  const md = new MarkdownIt();
  if (className) {
    md.renderer.rules.paragraph_open = () => `<p class="${className}">`;
  }
  return md.render(markdown);
}
