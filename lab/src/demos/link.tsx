import type { ComponentProps } from "react";

export default function Link({ href, ...props }: ComponentProps<"a">) {
  return <a {...props} href={href?.startsWith("/") ? "https://ui.shadcn.com" + href : href} />;
}
