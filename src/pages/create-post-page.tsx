import { useEffect } from "react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { PostForm } from "@/components/create-post/post-form"
import { ResultPanel } from "@/components/result/result-panel"

export function CreatePostPage() {
  const { takeFocusRequest } = useCreatePost()

  // Arriving from "Use this inspiration": land on the applied pick. The frame
  // delay lets the page-change scroll reset happen first; the request is
  // taken inside the frame so StrictMode's effect replay cannot lose it.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const id = takeFocusRequest()
      if (id) document.getElementById(id)?.focus()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [takeFocusRequest])

  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-6 lg:p-8">
      {/* Stacked below lg; fixed-width form beside a flexible preview at lg+. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[25rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[28rem_minmax(0,1fr)]">
        <PostForm />
        {/* Not sticky: a completed result (artwork, actions, prompt) can be
            taller than the viewport, and sticking would clip its top. */}
        <ResultPanel />
      </div>
    </div>
  )
}
