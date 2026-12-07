import { AuthContext, type AuthContextValue, type AuthStatus } from "@/contexts/auth-context";
import { useEffect, useState } from "react";

// ponytail: demo-only. Real auth swaps this for a token check + proper session store.
// sessionStorage = per-tab, survives refresh, dies when the tab closes.
const AUTH_STORAGE_KEY = "auth.status";
const TRANSITION_MS = 800;

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  // Boot: an existing session starts in "restoring" so the layout shimmer shows
  // on refresh; a fresh tab lands straight on the login page.
  const hadSession = sessionStorage.getItem(AUTH_STORAGE_KEY) === "logged-in";
  const [status, setStatus] = useState<AuthStatus>(hadSession ? "restoring" : "logged-out");

  // One-time boot resolve. The only mount effect in the app — a delayed
  // restore can't happen during render, so this is the one legit place.
  useEffect(() => {
    if (!hadSession) return;
    const timer = window.setTimeout(() => setStatus("logged-in"), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [hadSession]);

  // Fake async transition (login/logout clicks): spinner, then the real state.
  // No cleanup needed — a later click always schedules a later timeout, so
  // the last action wins.
  const transition = (next: AuthStatus) => {
    setStatus("loading");
    window.setTimeout(() => {
      setStatus(next);
      if (next === "logged-in") {
        sessionStorage.setItem(AUTH_STORAGE_KEY, "logged-in");
      } else {
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
      }
    }, TRANSITION_MS);
  };

  const values: AuthContextValue = {
    status,
    login: () => transition("logged-in"),
    logout: () => transition("logged-out"),
  };
  return <AuthContext.Provider value={values}>{children}</AuthContext.Provider>;
};
