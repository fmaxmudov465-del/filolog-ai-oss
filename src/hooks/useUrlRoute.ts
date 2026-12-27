/** Har bir sahifaga alohida manzil: havola ulashish va brauzerning "orqaga" tugmasi uchun. */
import { useCallback, useEffect, useState } from "react";
import type { AppRoute } from "../types/filolog";

const ROUTES: Record<AppRoute, true> = {
  home: true, about: true, ustoz: true, essay: true, syntax: true, converter: true,
  testing: true, journal: true, knowledge: true, archive: true, dashboard: true, admin: true,
  linguist: true, literary: true, lexicographer: true, poetry: true, editor: true,
  postmaker: true,
};

export function routeFromPath(pathname: string): AppRoute {
  const slug = pathname.replace(/^\/+|\/+$/g, "");
  // "testing" alohida sahifa emas (modal oyna)
  return Object.prototype.hasOwnProperty.call(ROUTES, slug) && slug !== "testing"
    ? (slug as AppRoute)
    : "home";
}

export function pathFromRoute(route: AppRoute): string {
  return route === "home" ? "/" : `/${route}`;
}

export function useUrlRoute(): [AppRoute, (next: AppRoute) => void] {
  const [route, setRouteState] = useState<AppRoute>(() =>
    routeFromPath(window.location.pathname)
  );

  const setRoute = useCallback((next: AppRoute) => {
    setRouteState(next);
    const path = pathFromRoute(next);
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path + window.location.search);
    }
  }, []);

  useEffect(() => {
    const onPop = () => setRouteState(routeFromPath(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  return [route, setRoute];
}
