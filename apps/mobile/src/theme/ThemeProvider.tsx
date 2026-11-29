import { createContext, type ReactNode, useContext, useMemo } from "react";
import { useColorScheme } from "react-native";
import { type Colors, palette } from "./tokens";

export type Scheme = "light" | "dark";
export type ThemePreference = "system" | "light" | "dark";

export interface Theme {
  colors: Colors;
  scheme: Scheme;
}

const ThemeContext = createContext<Theme>({ colors: palette.light, scheme: "light" });

/**
 * Resolves the person's appearance setting against the system and hands the
 * palette down. Kept free of the data layer so it can wrap anything, tests
 * included; the root layout passes the saved preference in.
 */
export function ThemeProvider({ preference = "system", children }: { preference?: ThemePreference; children: ReactNode }) {
  const system = useColorScheme();
  const scheme: Scheme = preference === "system" ? (system === "dark" ? "dark" : "light") : preference;
  const value = useMemo<Theme>(() => ({ colors: palette[scheme], scheme }), [scheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
