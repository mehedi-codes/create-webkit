import { createContext } from "react";

export type AuthStatus = "restoring" | "loading" | "logged-in" | "logged-out";

export type AuthContextValue = {
  status: AuthStatus;
  login: () => void;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
