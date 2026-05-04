import type { ComponentType, SVGProps } from "react";

/**
 * Creates a themed SVG icon component that renders both light and dark
 * variants, showing the appropriate one based on the `.dark` class.
 *
 * This avoids hydration mismatch since we render both variants and let
 * CSS toggle visibility based on the theme class set by the client.
 */
export function createThemedSvglIcon(
  Light: ComponentType<SVGProps<SVGSVGElement>>,
  Dark: ComponentType<SVGProps<SVGSVGElement>>,
): ComponentType<SVGProps<SVGSVGElement>> {
  return function ThemedIcon(props: SVGProps<SVGSVGElement>) {
    const { className = "", ...rest } = props;
    return (
      <>
        <Light
          className={`${className} block dark:hidden`.trim()}
          {...rest}
        />
        <Dark
          className={`${className} hidden dark:block`.trim()}
          {...rest}
        />
      </>
    );
  };
}
