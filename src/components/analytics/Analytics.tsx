import Script from "next/script";

const GTM_ID = "GTM-KF9HDKCN";
const CF_BEACON = JSON.stringify({ token: "909f78e3e30a439e921351a1b59aa52d" });

const CONSENT_DEFAULT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});`;

const GTM_LOADER = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`;

export function AnalyticsHead() {
  return <script dangerouslySetInnerHTML={{ __html: CONSENT_DEFAULT }} />;
}

export function AnalyticsBody() {
  return (
    <>
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
          title="Google Tag Manager"
        />
      </noscript>
      <Script id="gtm" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: GTM_LOADER }} />
      <Script
        src="https://static.cloudflareinsights.com/beacon.min.js"
        data-cf-beacon={CF_BEACON}
        strategy="lazyOnload"
      />
    </>
  );
}
