import { createThemedSvglIcon } from "@/components/ui/svgl-icon";
import { GitHubLight, GitHubDark, LinkedIn, XLight, XDark } from "@ridemountainpig/svgl-react";

export const GithubIcon = createThemedSvglIcon(GitHubLight, GitHubDark);
export const XIcon = createThemedSvglIcon(XLight, XDark);
export const LinkedinIcon = LinkedIn;

export const NAV_LINKS = [
  {
    label: "Home",
    href: "/",
  },
  {
    label: "Projects",
    href: "/projects",
  },
  {
    label: "Certifications",
    href: "/certifications",
  },
  {
    label: "Stack",
    href: "/stack",
  },
] as const;

export const SOCIAL_LINKS = [
  {
    name: 'Github',
    icon: GithubIcon,
    url: "https://github.com/FrancocDev",
  },
  {
    name: 'Linkedin',
    icon: LinkedinIcon,
    url: "https://www.linkedin.com/in/francocarrara/",
  },
  {
    name: 'X',
    icon: XIcon,
    url: "https://twitter.com/Francocdev",
  },
];