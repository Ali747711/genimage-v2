import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { CreatePostProvider } from "@/components/create-post/create-post-provider"
import { PanelStateProvider } from "@/components/create-post/panel-state"
import { LocaleProvider } from "@/components/locale-provider"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LocaleProvider>
      {/* Panel state sits above the create-post state so that focusing an
          invalid field can first open the section that holds it. Both live
          above the page switch, so selections survive navigation. */}
      <PanelStateProvider>
        <CreatePostProvider>
          <App />
        </CreatePostProvider>
      </PanelStateProvider>
    </LocaleProvider>
  </StrictMode>
)
