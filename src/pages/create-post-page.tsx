import { useEffect } from "react"
import { flushSync } from "react-dom"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { InputPanel } from "@/components/create-post/input-panel"
import {
  sectionForFocusId,
  usePanelState,
} from "@/components/create-post/panel-state"
import { ResultHeader } from "@/components/result/result-header"
import { ResultStage } from "@/components/result/result-stage"

/**
 * Hybrid layout (T6): an OpenRouter-style input panel on the left and a
 * page header over a Meta-style creative core (canvas + composer) on the
 * right. The header comes first in the DOM (page h1 before the panel's
 * headings); the named grid areas place it top-right at lg+, and below lg
 * the three areas stack in DOM order: header, panel, stage.
 */
export function CreatePostPage() {
  const { takeFocusRequest } = useCreatePost()
  const { reveal } = usePanelState()

  // Arriving from "Use this inspiration": land on the applied pick. The frame
  // delay lets the page-change scroll reset happen first; the request is
  // taken inside the frame so StrictMode's effect replay cannot lose it. The
  // section is opened synchronously, then focus runs on the following frame.
  useEffect(() => {
    let focusFrame = 0
    const frame = window.requestAnimationFrame(() => {
      const id = takeFocusRequest()
      if (!id) return
      flushSync(() => reveal(sectionForFocusId(id)))
      focusFrame = window.requestAnimationFrame(() => {
        document.getElementById(id)?.focus()
      })
    })
    return () => {
      window.cancelAnimationFrame(frame)
      window.cancelAnimationFrame(focusFrame)
    }
  }, [takeFocusRequest, reveal])

  return (
    <div className="mx-auto grid w-full max-w-[96rem] flex-1 grid-cols-1 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:[grid-template-areas:'panel_header'_'panel_main']">
      <ResultHeader />
      <InputPanel />
      <ResultStage />
    </div>
  )
}
