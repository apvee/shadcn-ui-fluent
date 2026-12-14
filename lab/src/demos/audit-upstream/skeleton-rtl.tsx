// Imported from shadcn/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 (apps/v4/examples/base/skeleton-rtl.tsx).
"use client"

import * as React from "react"

import {
  useTranslation,
  type Translations,
} from "@/demos/documented/language-selector"
import { Skeleton } from "@/components/ui/skeleton"

const translations: Translations = {
  en: {
    dir: "ltr",
    values: {},
  },
  ar: {
    dir: "rtl",
    values: {},
  },
  he: {
    dir: "rtl",
    values: {},
  },
}

export function SkeletonRtl() {
  const { dir } = useTranslation(translations, "ar")

  return (
    <div className="flex items-center gap-4" dir={dir}>
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-[250px]" />
        <Skeleton className="h-4 w-[200px]" />
      </div>
    </div>
  )
}

export default SkeletonRtl
