import { useEffect } from "react"

import { AppShell } from "@/components/app-shell/app-shell"
import { useLocale } from "@/components/locale-provider"
import { useCurrentPage } from "@/hooks/use-current-page"
import type { PageId } from "@/lib/pages"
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
  const { t } = useLocale()
  const { title, context } = t.pages[page]

  useEffect(() => {
    document.title = `${title} · ${t.app.name}`
  }, [title, t.app.name])

  // Scroll to the top on page change only (not when the language changes).
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [page])

  return (
    <AppShell currentPage={page} title={title} context={context}>
      <PageContent page={page} />
    </AppShell>
  )
}

export default App
