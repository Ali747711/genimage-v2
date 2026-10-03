import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { CreatePostProvider } from "@/components/create-post/create-post-provider"
import { LocaleProvider } from "@/components/locale-provider"
import { ThemeProvider } from "@/components/theme-provider.tsx"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="light">
      <LocaleProvider>
        {/* Above the page switch, so selections survive navigation. */}
        <CreatePostProvider>
          <App />
        </CreatePostProvider>
      </LocaleProvider>
    </ThemeProvider>
  </StrictMode>
)
