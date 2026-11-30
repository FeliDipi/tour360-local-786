import type { SiteInfo } from "../types/tour";

const COLOR_VARS = {
  accent: "--color-accent",
  background: "--color-bg",
  text: "--color-text",
} as const;

/** Aplica título, favicon y colores de marca definidos en la config del tour. */
export const applyBranding = (site?: SiteInfo) => {
  if (!site) return;
  const { brand } = site;

  document.title = brand.pageTitle || brand.name || document.title;

  const favicon = brand.favicon || brand.logo;
  if (favicon) {
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.removeAttribute("type"); // el favicon puede ser png/svg/ico
    link.href = favicon;
  }

  const root = document.documentElement;
  for (const [key, cssVar] of Object.entries(COLOR_VARS)) {
    const value = brand.colors?.[key as keyof typeof COLOR_VARS];
    if (value) root.style.setProperty(cssVar, value);
  }
};
