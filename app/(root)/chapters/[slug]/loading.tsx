import Container from "@/components/mbg-components/Container";
import ProductCardSkeleton, {
  SkeletonBlock,
} from "@/components/mbg-components/ProductCardSkeleton";

export default function LoadingChapter() {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#080A08] font-kanit text-white">
      <Container className="min-w-0 pb-12 pt-4 sm:pb-20 sm:pt-6">
        <p role="status" className="sr-only">
          Loading chapter and products…
        </p>

        <div aria-hidden="true">
          {/* Same breadcrumb and language toolbar as the final page. */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 border border-white/10 bg-white/[0.035] px-3 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <SkeletonBlock className="h-2.5 w-10 bg-white/10" />
              <SkeletonBlock className="h-2.5 w-2 bg-[#00821A]/35" />
              <SkeletonBlock className="h-2.5 w-16 bg-white/10" />
              <SkeletonBlock className="h-2.5 w-2 bg-[#00821A]/35" />
              <SkeletonBlock className="h-2.5 w-16 bg-white/15" />
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className="flex border border-white/15 bg-black p-0.5">
                <SkeletonBlock className="h-9 w-10 bg-[#00821A]/20" />
                <SkeletonBlock className="h-9 w-10 bg-white/[0.07]" />
              </div>
              <SkeletonBlock className="h-10 w-24 border border-white/10 bg-white/[0.06] sm:w-32" />
            </div>
          </div>

          {/* Retain the five chapter navigation slots on their light surface. */}
          <div className="mb-4 flex min-w-0 items-center gap-1.5 overflow-hidden border border-white/15 bg-white px-2 py-2 sm:mb-5 sm:gap-3 sm:px-3">
            {Array.from({ length: 5 }, (_, index) => (
              <SkeletonBlock
                key={index}
                className="h-9 min-w-0 flex-1 rounded-xs bg-black/[0.07]"
              />
            ))}
          </div>

          {/* Hero shell: same proportions, order and responsive heights as page.tsx. */}
          <div className="relative mb-6 overflow-hidden border border-white/10 bg-[#0D120E] sm:mb-8">
            <div className="grid min-w-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)]">
              <div className="relative flex min-w-0 items-center justify-center overflow-hidden border-b border-white/10 bg-[#111311] lg:border-b-0 lg:border-r">
                <div className="pointer-events-none absolute -left-20 -top-32 size-[280px] rounded-full border border-white/[0.07] sm:size-[420px]" />
                <div className="relative flex h-[200px] w-full items-center justify-center sm:h-[250px] lg:h-[300px]">
                  <SkeletonBlock className="size-24 rounded-sm bg-white/[0.07] sm:size-36" />
                </div>
              </div>

              <div className="flex min-w-0 flex-col justify-center px-4 py-7 sm:px-7 sm:py-9 lg:px-9 lg:py-11">
                <div className="mb-4 flex items-center gap-2.5 sm:mb-5">
                  <span className="h-[3px] w-8 bg-[#00821A]" />
                  <SkeletonBlock className="h-2.5 w-32 bg-white/10" />
                </div>
                <SkeletonBlock className="h-[35px] w-[75%] max-w-72 bg-white/15 sm:h-12 lg:h-16" />
                <div className="mt-4 h-px w-full max-w-sm bg-gradient-to-r from-[#00821A] via-white/20 to-transparent sm:mt-5" />
                <div className="mt-4 space-y-3 sm:mt-5">
                  <SkeletonBlock className="h-2.5 w-full bg-white/10" />
                  <SkeletonBlock className="h-2.5 w-[90%] bg-white/10" />
                  <SkeletonBlock className="h-2.5 w-[67%] bg-white/10" />
                </div>
                <SkeletonBlock className="mt-6 h-11 w-40 bg-[#00821A]/25 sm:mt-7" />

              </div>
            </div>
            <div className="absolute bottom-0 left-0 h-[3px] w-[24%] bg-[#00821A]" />
          </div>

          {/* Exact responsive column structure from the final collection. */}
          <div className="min-h-[35vh] min-w-0">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-3 sm:mb-5 sm:pb-4">
              <SkeletonBlock className="h-5 w-28 bg-white/15 sm:h-6 sm:w-36" />
              <SkeletonBlock className="h-9 w-24 border border-white/10 bg-white/[0.06]" />
            </div>
            <div className="grid min-w-0 grid-cols-2 items-start gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 10 }, (_, index) => (
                <div key={index} className="min-w-0 [&>*]:max-w-full">
                  <ProductCardSkeleton />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border border-[#00821A]/35 bg-[#101711] px-4 py-4 sm:mt-10 sm:px-6 sm:py-5">
            <div className="flex min-w-0 items-center gap-3">
              <SkeletonBlock className="size-8 shrink-0 rounded-sm bg-white/10 sm:size-9" />
              <div className="space-y-2">
                <SkeletonBlock className="h-2.5 w-32 bg-white/10" />
                <SkeletonBlock className="h-2.5 w-24 bg-white/[0.07]" />
              </div>
            </div>
            <SkeletonBlock className="h-10 w-36 border border-white/10 bg-white/[0.06]" />
          </div>
        </div>
      </Container>
    </main>
  );
}
