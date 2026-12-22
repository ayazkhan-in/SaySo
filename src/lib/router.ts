import { useCallback, useEffect, useState } from "react";

export function getPathname(): string {
  if (typeof window === "undefined") return "/";
  const path = window.location.pathname || "/";
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

export function navigate(to: string, options?: { replace?: boolean }) {
  if (typeof window === "undefined") return;
  if (options?.replace) {
    window.history.replaceState(null, "", to);
  } else {
    window.history.pushState(null, "", to);
  }
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0, behavior: "auto" });
}

export function useLocationPath(): {
  pathname: string;
  search: string;
  navigateTo: (to: string, options?: { replace?: boolean }) => void;
} {
  const [loc, setLoc] = useState(() => ({
    pathname: getPathname(),
    search: typeof window !== "undefined" ? window.location.search : "",
  }));

  useEffect(() => {
    const sync = () => {
      setLoc({
        pathname: getPathname(),
        search: window.location.search || "",
      });
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const navigateTo = useCallback((to: string, options?: { replace?: boolean }) => {
    navigate(to, options);
  }, []);

  return { pathname: loc.pathname, search: loc.search, navigateTo };
}
