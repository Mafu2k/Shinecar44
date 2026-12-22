export const PREVIEW_EXPIRED_TITLE = "Podgląd wygasł.";

export const PREVIEW_EXPIRED_HINT =
  "Odśwież stronę panelu (klawisz F5 albo przeciągnij w dół na telefonie), aby znów go zobaczyć.";

const COLORS = { ink: "#0a0a0a", wall: "#f5f5f5", mist: "#d6d6d6", red: "#dc143c" };

export const invalidPreviewResponse = () =>
  new Response("Link podglądu jest nieprawidłowy albo wygasł. Otwórz podgląd ponownie z panelu.", {
    status: 401,
    headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });

export const PREVIEW_NOT_CONFIGURED = "Podgląd nie jest jeszcze skonfigurowany.";

export const notConfiguredPreviewResponse = () =>
  new Response(PREVIEW_NOT_CONFIGURED, {
    status: 503,
    headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });

export const expiredPreviewResponse = () =>
  new Response(
    `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Podgląd wygasł | SHINE CAR 44</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:${COLORS.ink};color:${COLORS.wall};font-family:ui-sans-serif,system-ui,sans-serif}
main{max-width:32rem;margin:1.5rem;padding:2rem;border-left:6px solid ${COLORS.red}}
p{margin:0;font-size:1.125rem;line-height:1.6;color:${COLORS.mist}}
strong{display:block;margin-bottom:.5rem;font-size:1.75rem;font-weight:800;text-transform:uppercase;color:${COLORS.wall}}
</style>
</head>
<body><main><p role="alert"><strong>${PREVIEW_EXPIRED_TITLE}</strong> ${PREVIEW_EXPIRED_HINT}</p></main></body>
</html>`,
    {
      status: 401,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/html; charset=utf-8",
      },
    },
  );
