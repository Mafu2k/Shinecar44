import { GUIDE_SECTIONS, SHOT_SIZES } from "./guide-sections";

export function GuideArticle() {
  return (
    <article className="guide">
      <h1>Instrukcja</h1>
      <p className="guide-lead">
        Krótko o tym, jak zmieniać treści na stronie. Aby wydrukować albo zapisać jako PDF, użyj drukowania w przeglądarce
        (Ctrl+P na komputerze, „Udostępnij” i „Drukuj” na telefonie).
      </p>
      <nav className="guide-toc" aria-label="Spis treści">
        <ol>
          {GUIDE_SECTIONS.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`}>{section.title}</a>
            </li>
          ))}
        </ol>
      </nav>
      {GUIDE_SECTIONS.map((section, index) => (
        <section key={section.id} id={section.id} className="guide-section">
          <h2>
            {index + 1}. {section.title}
          </h2>
          <ol className="guide-steps">
            {section.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {section.note ? <p className="guide-note">{section.note}</p> : null}
          <div className="guide-shots">
            {section.shots.map((shot) => (
              <figure key={shot.file} className={`guide-shot guide-shot--${shot.device}`}>
                <img src={`/api/instrukcja/${shot.file}.webp`} alt={shot.alt} {...SHOT_SIZES[shot.device]} />
              </figure>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}
