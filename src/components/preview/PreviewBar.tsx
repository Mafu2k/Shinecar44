import { cmsBaseUrl } from "@/lib/cms/client";
import { isDraftMode } from "@/lib/cms/draft";
import { RefreshOnSave } from "@/components/preview/RefreshOnSave";

export async function PreviewBar() {
  "use cache";
  if (!(await isDraftMode())) return null;
  const panel = cmsBaseUrl();
  return (
    <>
      {panel ? <RefreshOnSave serverURL={panel} /> : null}
      <div
        role="status"
        className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-3 z-50 flex items-center gap-3 bg-red px-3 py-2 text-sm font-bold text-white shadow-lg md:bottom-4 md:left-4"
      >
        <span>Podgląd szkicu.</span>
        <a href="/api/podglad/koniec" className="underline underline-offset-2 hover:text-wall">
          Zakończ podgląd
        </a>
      </div>
    </>
  );
}
