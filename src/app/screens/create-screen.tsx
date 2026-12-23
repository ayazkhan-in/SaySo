import { Suspense, lazy } from "react";
import { Sparkles } from "lucide-react";

const LazyStoryStudioEditor = lazy(() =>
  import("@/modules/story-studio").then((m) => ({ default: m.StoryStudioEditor })),
);

function StudioFallback() {
  return (
    <div className="mx-auto flex w-full flex-col gap-5 px-4 pt-3 pb-6 md:px-6 md:pt-5 lg:px-8 lg:pt-6 xl:px-10">
      <div className="flex items-center gap-3 py-1">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] bg-brand-tint text-brand md:h-11 md:w-11">
          <Sparkles className="h-5 w-5 animate-pulse" />
        </span>
        <div>
          <div className="h-5 w-32 animate-pulse rounded-full bg-black/[0.08]" />
          <div className="mt-1.5 h-3.5 w-56 animate-pulse rounded-full bg-black/[0.05]" />
        </div>
      </div>
      <div className="glass grid min-h-[540px] grid-cols-1 gap-3 rounded-[32px] p-3 lg:grid-cols-2 lg:rounded-[36px]">
        <div className="animate-pulse rounded-[24px] bg-black/[0.04]" />
        <div className="flex flex-col justify-center gap-4 p-6">
          <div className="h-10 w-full animate-pulse rounded-full bg-black/[0.05]" />
          <div className="grid flex-1 grid-cols-4 gap-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-[14px] bg-black/[0.045]" />
            ))}
          </div>
          <div className="h-11 w-full animate-pulse rounded-full bg-black/[0.06]" />
        </div>
      </div>
    </div>
  );
}

export function CreateScreen() {
  return (
    <Suspense fallback={<StudioFallback />}>
      <LazyStoryStudioEditor />
    </Suspense>
  );
}
