// Adapted from shadcn/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 (base-nova/example.tsx). MIT, see LICENSE.shadcn.md.
import { SourceGroup, useExampleSource } from "@/source/SourceGroup"
import { cn } from "cn"
import { ExampleTitle } from "@/catalog/PageNavigation"

function ExampleWrapper({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <SourceGroup>
      <div className="w-full bg-muted dark:bg-background">
        <div
          data-slot="example-wrapper"
          className={cn(
            "mx-auto grid min-h-screen w-full max-w-5xl min-w-0 content-center items-start gap-8 p-4 pt-2 sm:gap-12 sm:p-6 md:grid-cols-2 md:gap-8 lg:p-12 2xl:max-w-6xl",

            className
          )}
          {...props}
        />
      </div>
    </SourceGroup>
  )
}

function Example({
  title,
  source,
  usage,
  fluent = false,
  children,
  className,
  containerClassName,
  ...props
}: React.ComponentProps<"div"> & {
  title?: string
  source?: string
  usage?: string
  fluent?: boolean
  containerClassName?: string
}) {
  const { anchor, button, panel } = useExampleSource(title, source, props.id, usage)
  return (
    <>
      <div
        data-slot="example"
        {...anchor}
        data-fluent-example={fluent || undefined}
        className={cn(
          "mx-auto flex w-full max-w-lg min-w-0 flex-col gap-1 self-stretch lg:max-w-none",
          containerClassName
        )}
        {...props}
      >
        {title && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
            <span className="flex flex-wrap items-center gap-2 py-1.5 [overflow-wrap:anywhere]">
              <ExampleTitle title={title} fluent={fluent} />
            </span>
            {button}
          </div>
        )}
        <div
          data-slot="example-content"
          className={cn(
            "flex min-w-0 flex-1 flex-col items-start gap-6 rounded-xl bg-card p-12 text-foreground style-lyra:rounded-none style-sera:rounded-none *:[div:not([class*='w-'])]:w-full",
            source?.startsWith("documented/typography-") && "fluent-typography",
            className
          )}
        >
          {children}
        </div>
      </div>
      {panel}
    </>
  )
}

export { ExampleWrapper, Example }
