// Imported from shadcn/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 (apps/v4/examples/base/button-render.tsx).
import { buttonVariants } from "@/components/ui/button"

export default function ButtonRender() {
  return (
    <a
      href="#"
      className={buttonVariants({ variant: "secondary", size: "sm" })}
    >
      Login
    </a>
  )
}
