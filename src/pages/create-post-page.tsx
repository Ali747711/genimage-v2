import { FixturePreview } from "@/components/create-post/fixture-preview"
import { FormOutline } from "@/components/create-post/form-outline"

export function CreatePostPage() {
  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-6 lg:p-8">
      {/* Stacked below lg; fixed-width form beside a flexible preview at lg+. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[25rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[27rem_minmax(0,1fr)]">
        <FormOutline />
        <FixturePreview />
      </div>
    </div>
  )
}
