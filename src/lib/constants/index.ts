import { createThemedSvglIcon } from "@/components/ui/svgl-icon";
import {
  GitHubLight,
  GitHubDark,
  XLight,
  XDark,
} from "@ridemountainpig/svgl-react";
import { Linkedin } from "lucide-react";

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
    url: "https://github.com/FrancocDev",
  },
  {
    name: "Linkedin",
    icon: LinkedinIcon,
    url: "https://www.linkedin.com/in/francocarrara/",
  },
  {
    name: "X",
    icon: XIcon,
    url: "https://twitter.com/Francocdev",
  },
];
