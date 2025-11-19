import React from "react";

export type ThemeType = "light" | "dark";

export const ThemeContext = React.createContext<{
  theme: ThemeType;
  setTheme: (t: ThemeType) => void;
}>({
  theme: "light",
  setTheme: () => {},
});
