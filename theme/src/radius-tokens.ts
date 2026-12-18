import type { Theme } from "@fluentui/react-components";

/** Spread last into a complete theme when using FluentProvider directly. */
export const SHADCN_FLUENT_RADIUS_TOKENS = {
  borderRadiusLarge: "4px",
  borderRadiusXLarge: "4px",
  borderRadius2XLarge: "8px",
} as const satisfies Partial<Theme>;
