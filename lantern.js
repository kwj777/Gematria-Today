// Visit counts for this site, kept in PostHog (privacy.html, "Cookies, analytics, and tracking").
// The script and the counts go through this site at /lantern
// (netlify/edge-functions/posthog-relay.ts), so tracker blockers that block
// PostHog's own domains don't drop visits, and this site's cookies never reach it.
// Page views only: no clicks, no screen recording, no cookies, no names. A random id
// in local storage tells a return visit from a new one.
// Nothing is counted for a browser sending Global Privacy Control or Do Not Track,
// or one marked with ?count-me=off (?count-me=on undoes it).
(function () {
  // Only the live site counts: not local copies or Netlify's deploy previews.
  if (window.location.hostname.replace(/^www\./, "") !== "gematria.today") return;
  const nav = window.navigator;
  if (nav.globalPrivacyControl === true || nav.doNotTrack === "1") return;
  try {
    const mark = /[?&]count-me=(on|off)\b/.exec(window.location.search);
    if (mark) window.localStorage.setItem("count-me", mark[1]);
    if (window.localStorage.getItem("count-me") === "off") return;
  } catch {
    // Local storage blocked: count the visit without remembering it.
  }
  const PRIVATE = /^\/(admin|secure)/;
  if (PRIVATE.test(window.location.pathname)) return;
  if (window.posthog) return;
  const ph = (window.posthog = []);
  ph._i = [
    [
      "phc_o5TRrdCs9jNBJxURw2KoyF9FeSRUiUfQZ2tzCYDhpzwK",
      {
        api_host: "/lantern",
        ui_host: "https://us.posthog.com",
        defaults: "2025-05-24",
        persistence: "localStorage",
        person_profiles: "identified_only",
        autocapture: false,
        capture_pageleave: false,
        capture_dead_clicks: false,
        capture_exceptions: false,
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_feature_flags: true,
        before_send: function (event) {
          // Page titles and query strings can carry what a visitor searched or typed.
          // Admin pages are never counted.
          if (event && event.properties && PRIVATE.test(event.properties.$pathname || "")) return null;
          if (event && event.properties) {
            delete event.properties.title;
            delete event.properties.$title;
            const props = event.properties;
            if (typeof props.$current_url === "string") props.$current_url = props.$current_url.split(/[?#]/)[0];
            if (typeof props.$referrer === "string") {
              props.$referrer = props.$referrer.split(/[?#]/)[0];
              try {
                const from = new URL(props.$referrer);
                if (from.host === window.location.host && PRIVATE.test(from.pathname)) props.$referrer = from.origin + "/";
              } catch {}
            }
          }
          return event;
        },
      },
      "posthog",
    ],
  ];
  const s = document.createElement("script");
  s.async = true;
  s.src = "/lantern/static/array.js";
  document.head.appendChild(s);
})();
