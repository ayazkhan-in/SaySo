let loaded = false;

const STUDIO_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Syne:wght@600;700;800&display=swap";

/**
 * Loads optional decorative studio fonts ONLY when the Story Studio module mounts,
 * keeping the landing page and main app shell completely free of extra font requests.
 */
export function loadStudioFonts(): void {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  if (document.querySelector(`link[data-sayso-studio-fonts="true"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = STUDIO_FONTS_HREF;
  link.setAttribute("data-sayso-studio-fonts", "true");
  document.head.appendChild(link);
}
