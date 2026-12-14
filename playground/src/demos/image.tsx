import type { ComponentProps } from "react";

type ImageProps = ComponentProps<"img"> & {
  fill?: boolean;
  unoptimized?: boolean;
  priority?: boolean;
};

export default function Image({ fill, unoptimized: _unoptimized, priority, style, ...props }: ImageProps) {
  return <img {...props} loading={priority ? "eager" : "lazy"} style={fill ? {
    position: "absolute", inset: 0, width: "100%", height: "100%", ...style,
  } : style} />;
}
