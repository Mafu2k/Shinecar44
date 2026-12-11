export default function Loading() {
  return (
    <section aria-busy="true" aria-label="Ładowanie usługi" className="min-h-[70svh] bg-ink pt-28 md:pt-36">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="h-4 w-48 bg-steel" />
        <div className="mt-8 h-16 max-w-2xl bg-steel md:h-24" />
        <div className="mt-6 h-6 max-w-xl bg-coal" />
      </div>
    </section>
  );
}
