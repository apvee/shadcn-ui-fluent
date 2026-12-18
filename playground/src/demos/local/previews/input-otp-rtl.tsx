// Adapted from shadcn/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 (apps/v4/examples/base/input-otp-rtl.tsx). MIT, see LICENSE.shadcn.md.
"use client"

import * as React from "react"

import {
  useTranslation,
  type Translations,
} from "@/demos/documented/language-selector"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"

const translations: Translations = {
  en: {
    dir: "ltr",
    values: {
      verificationCode: "Verification code",
    },
  },
  ar: {
    dir: "rtl",
    values: {
      verificationCode: "رمز التحقق",
    },
  },
  he: {
    dir: "rtl",
    values: {
      verificationCode: "קוד אימות",
    },
  },
}

export function InputOTPRtl() {
  const id = React.useId()
  const { dir, t } = useTranslation(translations, "ar")
  const [value, setValue] = React.useState("123456")

  return (
    <Field className="mx-auto max-w-xs">
      <FieldLabel htmlFor={id}>{t.verificationCode}</FieldLabel>
      <InputOTP
        maxLength={6}
        value={value}
        onChange={setValue}
        dir={dir}
        id={id}
      >
        <InputOTPGroup>
          <InputOTPSlot index={0} />
          <InputOTPSlot index={1} />
          <InputOTPSlot index={2} />
          <InputOTPSlot index={3} />
          <InputOTPSlot index={4} />
          <InputOTPSlot index={5} />
        </InputOTPGroup>
      </InputOTP>
    </Field>
  )
}

export default InputOTPRtl
