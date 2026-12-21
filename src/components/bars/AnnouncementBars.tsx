import { BAR_BOOT_SCRIPT, BAR_REGION_ID } from "@/components/bars/boot-script";
import { BarRotator } from "@/components/bars/BarRotator";
import { getBars } from "@/lib/cms/bars";

export async function AnnouncementBars() {
  const bars = await getBars();
  if (bars.length === 0) return null;
  return (
    <>
      <BarRotator bars={bars} />
      <script dangerouslySetInnerHTML={{ __html: BAR_BOOT_SCRIPT }} />
      <noscript>
        <style>{`#${BAR_REGION_ID} .bar-countdown{display:none}`}</style>
      </noscript>
    </>
  );
}
