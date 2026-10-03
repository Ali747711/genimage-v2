import { useEffect } from "react"

import { AppShell } from "@/components/app-shell/app-shell"
import { useCurrentPage } from "@/hooks/use-current-page"
import type { PageId } from "@/lib/pages"
import { strings } from "@/lib/strings"
import { CreatePostPage } from "@/pages/create-post-page"
import { InspirationPage } from "@/pages/inspiration-page"

function PageContent({ page }: { page: PageId }) {
  switch (page) {
    case "create":
      return <CreatePostPage />
    case "inspiration":
      return <InspirationPage />
  }
}

export function App() {
  const page = useCurrentPage()
  const { title, context } = strings.pages[page]

  useEffect(() => {
    document.title = `${title} · ${strings.app.name}`
    window.scrollTo({ top: 0 })
  }, [title])

  return (
    <AppShell currentPage={page} title={title} context={context}>
      <PageContent page={page} />
    </AppShell>
  )
}

export default App
