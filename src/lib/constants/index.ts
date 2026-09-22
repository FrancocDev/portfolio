import { createThemedSvglIcon } from "@/components/ui/svgl-icon";
import {
  GitHubLight,
  GitHubDark,
  XLight,
  XDark,
} from "@ridemountainpig/svgl-react";
import { Linkedin } from "lucide-react";
import { SOCIAL_URLS } from "./social";

export { SOCIAL_URLS } from "./social";

export const GithubIcon = createThemedSvglIcon(GitHubLight, GitHubDark);
export const XIcon = createThemedSvglIcon(XLight, XDark);
export const LinkedinIcon = Linkedin;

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
    label: "Labs",
    href: "/labs",
  },
  {
    label: "Articles",
    href: "/articles",
  },
  {
    label: "Certifications",
    href: "/certifications",
  },
  {
    label: "Stack",
    href: "/stack",
  },
  {
    label: "Contact",
    href: "/contact",
  },
] as const;

export const SOCIAL_LINKS = [
  {
    name: "Github",
    icon: GithubIcon,
    url: SOCIAL_URLS.github,
  },
  {
    name: "Linkedin",
    icon: LinkedinIcon,
    url: SOCIAL_URLS.linkedin,
  },
  {
    name: "X",
    icon: XIcon,
    url: SOCIAL_URLS.x,
  },
];
