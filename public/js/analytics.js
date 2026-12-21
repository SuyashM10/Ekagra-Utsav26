/* EKAGRA UTSAV'26 - VISITOR ANALYTICS (Google Analytics 4, free).
   Off until GA_ID in data.js holds the site's Measurement ID ("G-..."). Runs only on the main site:
   the score site (/admin) never loads this file, and a local copy (localhost) is never counted.

   What it records:
   - Opens:      a "site_open" event every time someone opens the website, plus GA's own page_view.
                 GA reports how many people (Total users) and how many opens (Event count), per day or overall.
   - Time spent: GA's own engagement timer, which runs only while the site is on screen (not in a background tab).
                 GA reports the total ("User engagement") and the time per person
                 ("Average engagement time per active user"), per day or overall.
   The main site is one page with tabs, so one visit is one page view however many tabs are opened. */
(() => {
  const id = typeof GA_ID === "string" ? GA_ID.trim() : "";
  if (!/^G-[A-Z0-9]{4,}$/.test(id)) return;
  const h = location.hostname;
  if (h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h.endsWith(".localhost")) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", id);
  gtag("event", "site_open");
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
  document.head.appendChild(s);
})();
