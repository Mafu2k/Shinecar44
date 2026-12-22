import { DefaultTemplate } from "@payloadcms/next/templates";
import { Gutter, SetStepNav } from "@payloadcms/ui";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { AdminViewServerProps, ServerProps } from "payload";
import { GuideArticle } from "./GuideArticle";
import "./guide.css";

export function Guide({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, locale, visibleEntities } = initPageResult;
  if (!req.user || !permissions.canAccessAdmin) {
    const adminRoute = req.payload.config.routes.admin;
    redirect(`${adminRoute}/login?redirect=${encodeURIComponent(`${adminRoute}/instrukcja`)}`);
  }

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user}
      visibleEntities={{ collections: visibleEntities.collections, globals: visibleEntities.globals }}
    >
      <SetStepNav nav={[{ label: "Instrukcja" }]} />
      <Gutter>
        <GuideArticle />
      </Gutter>
    </DefaultTemplate>
  );
}

export function GuideNavLink({ payload }: ServerProps) {
  return (
    <Link className="nav__link guide-nav-link" href={`${payload.config.routes.admin}/instrukcja`} prefetch={false}>
      <span className="nav__link-label">Instrukcja</span>
    </Link>
  );
}
