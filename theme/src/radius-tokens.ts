import type { Theme } from "@fluentui/react-components";

/** Preserve the original md, lg and xl CSS radii. Spread last into a complete Fluent theme. */
export const SHADCN_FLUENT_RADIUS_TOKENS = {
  borderRadiusLarge: "6px",
  borderRadiusXLarge: "8px",
  borderRadius2XLarge: "12px",
} as const satisfies Partial<Theme>;
