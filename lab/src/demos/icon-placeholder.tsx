import type { LucideProps } from "lucide-react";
import { demoIcons } from "./icons.generated";

type IconProps = LucideProps & {
  lucide: string;
  tabler?: string;
  hugeicons?: string;
  phosphor?: string;
  remixicon?: string;
};

export function IconPlaceholder({ lucide, tabler: _tabler, hugeicons: _hugeicons,
  phosphor: _phosphor, remixicon: _remixicon, ...props }: IconProps) {
  const Icon = demoIcons[lucide as keyof typeof demoIcons];
  return Icon ? <Icon {...props} aria-hidden="true" /> : null;
}
