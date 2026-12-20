import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { exampleSources } from "./scripts/source/example-sources.ts"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  base: process.env.PLAYGROUND_BASE || "/",
  plugins: [exampleSources(), react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "react-runtime", test: /\/node_modules\/(react|react-dom|scheduler)\// },
            { name: "markdown-parser", test: /\/node_modules\/(parse5|remark-parse|remark-gfm)\// },
            // Keep the shell's static imports together and leave the demos lazy.
            { name: "playground", test: /\/src\/main\.tsx$/ },
            // Group the remaining demo icons after the shell has claimed its own.
            { name: "demo-icons", test: /\/src\/demos\/icon-placeholder\.tsx$/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
})
