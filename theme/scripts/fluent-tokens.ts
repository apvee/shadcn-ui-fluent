import { tokens, type Theme } from "@fluentui/react-theme";

export type Token = keyof Theme;

// Keep Microsoft's references intact, including numeric defaults on z-index tokens.
export const references: Record<Token, string> = tokens;
