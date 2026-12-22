/* ---------------------------------------------------------------------------
 * mobile-bridge.js — stop losing 100% of phone traffic.
 *
 * Problem this solves: every CTA on the site points at the Chrome Web Store.
 * On a phone the Web Store's own button reads "Add to Desktop" — Google
 * admitting the install cannot happen there. So today a phone visitor taps a
 * button and hits a wall. Social and paid traffic is overwhelmingly mobile.
 *
 * What this does: on a phone, a CTA no longer navigates. It opens a sheet that
 * hands the visitor a way to get back here from a computer, and fires a Meta
 * pixel event so the intent is measurable instead of invisible.
 *
 * Desktop behaviour is untouched — the links work exactly as before.
 *
 * Copy status: REVIEWED 2026-09-15. The placeholder strings this file shipped with
 * went live on nudoiq.com and stayed live; they are now replaced with copywriter
 * text (research/copy/GAP-REPAIRS-2026-09-15.json). Every visible string still lives
 * in COPY below — change it there and nowhere else, and route the new words through
 * the copywriter, never write them here.
 * ------------------------------------------------------------------------- */
(function () {
  'use strict';

  // --- copy, written by the copywriter agent (Haiku) 2026-09-15 ------------
  // This sheet is what EVERY phone visitor from Instagram, Facebook, TikTok and YouTube
  // Shorts sees, because the product is a desktop Chrome extension. It shipped with the
  // placeholder strings still in it, including 'never touches your Amazon password' - the
  // same unverifiable claim that was deleted from the rest of the site on 2026-09-14.
  // Replaced with reviewed copy. Source: research/copy/GAP-REPAIRS-2026-09-15.json
  var COPY = {
    en: {
      title: "Get NudoIQ on your computer",
      body: "NudoIQ installs on Chrome from any computer. Email the link to yourself, copy it, or come back on desktop. Start free for 7 days.",
      email: "Email me the install link",
      copy: "Copy the link instead",
      copied: "Link copied",
      desktop: "I'll open it on desktop",
      close: "Close",
      subject: "Your NudoIQ install link",
      mailBody: "Install NudoIQ on your computer:\n\n{url}\n\nTry it free for 7 days. No card required. Only $49.99 after the trial is over. Cancel anytime.\nIndependent software. Not affiliated with Amazon.",
      // Capture strings reuse the reviewed /m/ form copy (m/index.html #f and #ok). A language without them keeps the
      // mailto button. Clarity 2026-10-05: the mailto opened a blank draft and captured nothing; an iPhone prospect fell
      // back to "Copy the link" twice, 5 days apart.
      placeholder: "name@example.com",
      sentTitle: "Check Your Email",
      sentBody: "We sent you the install link. Open it on your computer and click Add to Chrome.",
      note: "Independent software. Not affiliated with Amazon.",
      // Phone bar on guide pages (data-bar="1"), Martha 2026-10-14: research/copy/LEAK-FIXES-2026-10-14.json
      barLabel: "Reading on your phone?",
      barBtn: "Email me the link"
    },
    es: {
      title: "Instala NudoIQ en tu computadora",
      body: "NudoIQ se instala en Chrome desde cualquier computadora. Envíate el enlace, cópialo, o vuelve en desktop. Prueba gratis 7 días.",
      email: "Enviarme el enlace por correo",
      copy: "Copiar enlace",
      copied: "Enlace copiado",
      desktop: "Lo abro en desktop",
      close: "Cerrar",
      subject: "Tu enlace de instalación de NudoIQ",
      mailBody: "Instala NudoIQ en tu computadora:\n\n{url}\n\n7 días gratis. Sin tarjeta. Solo $49.99 después. Cancela en cualquier momento.\nSoftware independiente. No afiliado con Amazon.",
      // 2026-10-14 (Martha, research/copy/LEAK-FIXES-2026-10-14.json): capture form words, so Spanish phones get the
      // email form instead of the blank mailto (FUNNEL-LEAK-AUDIT-2026-10-14 leak 7).
      placeholder: "nombre@ejemplo.com",
      sentTitle: "Revisa tu correo",
      sentBody: "Te enviamos el enlace de instalación. Ábrelo en tu computadora y haz clic en Agregar a Chrome.",
      note: "Software independiente. No afiliado con Amazon.",
      barLabel: "¿Lees desde el celular?",
      barBtn: "Enviarme el enlace"
    },
    // 2026-10-14 (Martha + native review, research/copy/LEAK-FIXES-2026-10-14.json).
    ru: {
      title: "Установите NudoIQ на компьютер",
      body: "NudoIQ устанавливается в Chrome на любом компьютере. Отправьте ссылку себе на почту, скопируйте ее или откройте сайт с компьютера. 7 дней бесплатно.",
      email: "Прислать ссылку на почту",
      copy: "Скопировать ссылку",
      copied: "Ссылка скопирована",
      desktop: "Открою на компьютере",
      close: "Закрыть",
      subject: "Ссылка для установки NudoIQ",
      mailBody: "Установите NudoIQ на компьютер:\n\n{url}\n\nПопробуйте бесплатно 7 дней. Карта не нужна. Всего $49.99 после окончания пробного периода. Отменить можно в любой момент.\nНезависимый продукт. Не аффилирован с Amazon.",
      placeholder: "name@example.com",
      sentTitle: "Проверьте почту",
      sentBody: "Мы отправили ссылку для установки. Откройте ее на компьютере и нажмите «Установить» (Add to Chrome).",
      note: "Независимый продукт. Не аффилирован с Amazon.",
      barLabel: "Читаете с телефона?",
      barBtn: "Прислать ссылку на почту"
    }
  };

  // Read at parse time: a deferred classic script still has document.currentScript while it runs.
  var SELF = document.currentScript;
  var BAR = !!(SELF && SELF.getAttribute('data-bar') === '1');

  var STORE_HOST = 'chromewebstore.google.com';

  // install_link_requests: the same INSERT-only table and public anon key as the /m/ form (migration 20260920120000).
  // tools/outreach/install_link.py emails the install link from contact@nudoiq.com every hour (dry run verified 2026-10-05).
  var REQ_URL = 'https://rxyuzshudfqgtmqenipi.supabase.co/rest/v1/install_link_requests';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ4eXV6c2h1ZGZxZ3RtcWVuaXBpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgyNTY1MzQsImV4cCI6MjA5MzgzMjUzNH0.Gc8UJdtwNFN1n8yNUE3Brs44KWkAe6deUHq0ysKhYdM';

  // Substring matching on the raw href was wrong in a way that broke a live
  // feature: the mobile sheet's "email me the link" button is a mailto: whose
  // BODY contains the store URL, so the capture listener below matched it,
  // cancelled the email and reopened the sheet — while still logging
  // MobileBridgeEmail as if it had worked. Parsing the resolved anchor instead
  // means only a real https navigation to the store host counts, and mailto:,
  // tel: and same-page anchors can never match no matter what they quote.
  function isStoreLink(a) {
    return !!a && a.protocol === 'https:' && a.hostname === STORE_HOST;
  }

  function isMobile() {
    // Coarse pointer + no hover is the reliable signal; UA is the fallback.
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var ua = /Android|iPhone|iPad|iPod|Mobile|Silk/i.test(navigator.userAgent);
    return coarse || ua;
  }

  function lang() {
    var l = (document.documentElement.lang || '').slice(0, 2), p = location.pathname;
    if (l === 'ru' || p.indexOf('/ru/') === 0) return 'ru';
    return l === 'es' || p.indexOf('/es') === 0 ? 'es' : 'en';
  }

  // Page slug for store-link UTMs, same rule as tools/stamp-store-utm.mjs: /es/amazon-relay-pagos/ -> es-amazon-relay-pagos.
  function slug() {
    var p = location.pathname.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '').replace(/^\/+|\/+$/g, '');
    return (p || 'home').replace(/\//g, '-').replace(/[^a-z0-9.-]/gi, '').slice(0, 80) || 'home';
  }

  function track(name, params) {
    try { if (window.fbq) window.fbq('trackCustom', name, params || {}); } catch (e) {}
    try { if (window.clarity) window.clarity('event', name); } catch (e) {}
  }

  function injectStyles() {
    var css = [
      '.nq-sheet-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.66);z-index:9998;opacity:0;transition:opacity .18s ease}',
      '.nq-sheet-backdrop.is-open{opacity:1}',
      '.nq-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#0B0C0E;color:#fff;',
      'border-top-left-radius:6px;border-top-right-radius:6px;padding:24px 20px calc(24px + env(safe-area-inset-bottom));',
      'transform:translateY(100%);transition:transform .22s cubic-bezier(.2,.8,.2,1);font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
      '.nq-sheet.is-open{transform:translateY(0)}',
      '.nq-sheet h2{font-size:20px;line-height:1.2;margin:0 0 8px;font-weight:600;letter-spacing:-.02em;color:#fff}',
      '.nq-sheet p{font-size:15px;line-height:1.45;margin:0 0 20px;color:#A8ADB5}',
      '.nq-sheet button,.nq-sheet a.nq-btn{display:block;width:100%;box-sizing:border-box;text-align:center;',
      'font:600 16px/1 Inter,system-ui,sans-serif;padding:16px;border-radius:6px;border:0;margin:0 0 10px;cursor:pointer;text-decoration:none}',
      '.nq-primary{background:#3366FF;color:#fff}',
      '.nq-secondary{background:transparent;color:#fff;border:1px solid #1E2126 !important}',
      '.nq-tertiary{background:none;color:#6B7280;font-weight:400 !important;font-size:14px !important;padding:8px !important}',
      '.nq-note{font-size:12px;color:#6B7280;text-align:center;margin:12px 0 0}',
      '.nq-form{margin:0 0 10px}',
      '.nq-form input{display:block;width:100%;box-sizing:border-box;padding:15px 14px;margin:0 0 10px;border-radius:6px;' +
        'border:1px solid #2A2F36;background:#0C0E11;color:#fff;font:16px/1.2 Inter,system-ui,sans-serif}',
      '.nq-form input::placeholder{color:#6B7280}',
      '.nq-sent{margin:0 0 10px;padding:16px;border:1px solid #1E2126;border-radius:6px}',
      '.nq-sent h3{margin:0 0 6px;font-size:17px;line-height:1.25;color:#fff}',
      '.nq-sent p{margin:0;font-size:14px;color:#A8ADB5}',
      // shown only when the clipboard refuses, so the link is still selectable by hand
      '.nq-url{width:100%;margin:10px 0 0;padding:12px;border-radius:12px;border:1px solid #1E2126;' +
        'background:#0C0E11;color:#fff;font-size:14px;font-family:inherit;-webkit-user-select:all;user-select:all}'
    ].join('');
    var s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
  }

  function openSheet(storeUrl, via) {
    var t = COPY[lang()];
    var backdrop = document.createElement('div');
    backdrop.className = 'nq-sheet-backdrop';

    var sheet = document.createElement('div');
    sheet.className = 'nq-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');

    var mail = 'mailto:?subject=' + encodeURIComponent(t.subject) +
               '&body=' + encodeURIComponent(t.mailBody.replace('{url}', storeUrl));

    var emailBlock = t.sentTitle
      ? '<form class="nq-form" data-clarity-mask="true" novalidate>' +
          '<input class="nq-email" type="email" inputmode="email" autocomplete="email" required aria-label="Email" placeholder="' + t.placeholder + '">' +
          '<button class="nq-btn nq-primary" type="submit">' + t.email + '</button>' +
        '</form>'
      : '<a class="nq-btn nq-primary" data-nq="email" href="' + mail + '">' + t.email + '</a>';

    sheet.innerHTML =
      '<h2>' + t.title + '</h2>' +
      '<p>' + t.body + '</p>' +
      emailBlock +
      '<button class="nq-secondary" data-nq="copy">' + t.copy + '</button>' +
      '<button class="nq-tertiary" data-nq="desktop">' + t.desktop + '</button>' +
      '<p class="nq-note">' + (t.note || COPY.en.note) + '</p>';

    function close() {
      sheet.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      setTimeout(function () { sheet.remove(); backdrop.remove(); }, 220);
    }

    backdrop.addEventListener('click', close);

    sheet.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-nq]');
      if (!btn) return;
      var kind = btn.getAttribute('data-nq');

      if (kind === 'email') {
        track('MobileBridgeEmail', { url: storeUrl });
        setTimeout(close, 400);
      } else if (kind === 'copy') {
        e.preventDefault();
        var done = function () {
          btn.textContent = t.copied;
          track('MobileBridgeCopy', { url: storeUrl });
        };
        // A refused clipboard must not report success: it told the reader the link
        // was copied when it was not, and counted a MobileBridgeCopy that never
        // happened. Fall back to showing the URL so they can select it by hand.
        var failed = function () {
          var out = sheet.querySelector('.nq-url');
          if (!out) {
            out = document.createElement('input');
            out.className = 'nq-url';
            out.readOnly = true;
            out.setAttribute('aria-label', 'nudoiq.com install link');
            btn.insertAdjacentElement('afterend', out);
          }
          out.value = storeUrl;
          out.focus();
          out.select();
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(storeUrl).then(done).catch(failed);
        } else {
          var ta = document.createElement('textarea');
          ta.value = storeUrl;
          document.body.appendChild(ta);
          ta.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
          ta.remove();
          if (ok) { done(); } else { failed(); }
        }
      } else if (kind === 'desktop') {
        track('MobileBridgeOverride', { url: storeUrl });
        window.location.href = storeUrl;
      }
    });

    var form = sheet.querySelector('.nq-form');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('.nq-email'), btn = form.querySelector('button');
      var v = (input.value || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(v)) { input.focus(); return; }
      btn.disabled = true;
      var q = new URLSearchParams(location.search);
      var src = ['sheet' + location.pathname].concat(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].map(function (k) {
        return q.get(k) || ''; })).join('|').slice(0, 200);
      var ck = function (n) { return (document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]+)')) || [])[1] || null; };
      fetch(REQ_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': 'Bearer ' + ANON,
        'Prefer': 'return=minimal' }, body: JSON.stringify({ email: v, source: src, fbc: ck('_fbc'), fbp: ck('_fbp') }) })
        .then(function (r) {
          if (!r.ok) throw new Error('status ' + r.status);
          form.outerHTML = '<div class="nq-sent"><h3>' + t.sentTitle + '</h3><p>' + t.sentBody + '</p></div>';
          track('MobileBridgeEmailCaptured', { url: storeUrl });
        })
        .catch(function () {                       // never strand the visitor: the old mailto still works
          track('MobileBridgeEmailFailed', { url: storeUrl });
          btn.disabled = false;
          window.location.href = mail;
        });
    });

    document.body.appendChild(backdrop);
    document.body.appendChild(sheet);
    requestAnimationFrame(function () {
      backdrop.classList.add('is-open');
      sheet.classList.add('is-open');
    });

    track('MobileBridgeOpened', via ? { url: storeUrl, via: via } : { url: storeUrl });
  }

  // StoreClick is the Meta ad-optimisation event: a visitor who CAN install
  // actually left for the Chrome Web Store.
  //
  // It deliberately never fires on mobile. A mobile visitor cannot install a
  // desktop Chrome extension, so counting their click would teach Meta to buy
  // the one audience guaranteed not to convert — which is exactly the leak the
  // 2026-09-07 campaign audit found in the live ad set. Reusing isMobile() here
  // rather than repeating the test keeps the two paths from drifting apart.
  //
  // Website-origin, and carries nothing the extension observed, so it is clean
  // under Chrome's Limited Use policy. Same boundary as capi.ts server-side.
  // Chrome Web Store forwards utm_source / utm_medium / utm_campaign to its GA4
  // property (aggregate store views + installs by campaign; not per-person, not
  // sent back to Meta). The landing URL's own UTMs win; otherwise mark site traffic.
  function withStoreUtm(href) {
    try {
      var u = new URL(href), page = new URLSearchParams(location.search);
      // 2026-10-14 (FUNNEL-LEAK-AUDIT leak 3): the site default is nudoiq.com / site / <page slug>, the same scheme
      // tools/stamp-store-utm.mjs writes into the static hrefs. A landing URL's own UTMs (email, social) replace that
      // static default; a link a click-id script already set to google / bing is left alone.
      var d = { utm_source: 'nudoiq.com', utm_medium: 'site', utm_campaign: slug() };
      var cur = u.searchParams.get('utm_source');
      var pass = !!page.get('utm_source') && (!cur || cur === 'nudoiq.com');
      ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) {
        if (pass && page.get(k)) u.searchParams.set(k, page.get(k));
        else if (!u.searchParams.get(k)) u.searchParams.set(k, d[k]);
      });
      // utm_content (the ad id from {{ad.id}}) and utm_term are carried too when the
      // landing URL has them. Google documents only source/medium/campaign for the
      // store's GA4 reports, so per-ad store reporting is NOT claimed; forwarding
      // keeps the id in the URL in case it is exposed. Never defaulted. (L06, 2026-09-15)
      ['utm_content', 'utm_term'].forEach(function (k) {
        if (!u.searchParams.get(k) && page.get(k)) u.searchParams.set(k, page.get(k));
      });
      return u.toString();
    } catch (err) { return href; }
  }

  function initDesktopStoreClick() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!isStoreLink(a)) return;
      a.href = withStoreUtm(a.href);
      // A click something else already cancelled is not a store visit, so it
      // must not be counted. This check comes BEFORE track() deliberately.
      if (e.defaultPrevented) return;

      track('StoreClick', { lang: lang(), path: location.pathname });

      // A same-tab store link unloads the page before fbq's beacon leaves the
      // browser, so the event is fired and then discarded — which is the
      // leading explanation for a dataset holding 50 ProofZooms and zero
      // StoreClicks, ProofZoom being the one event that never navigates.
      // Every store CTA now carries target="_blank"; this holds the navigation
      // briefly for any link that does not, so a CTA added later without one
      // cannot silently reintroduce the bug.
      //
      // It must not touch a click the browser is about to handle specially:
      // ctrl/meta open a background tab, shift a new window, alt a download,
      // and any of those already leave this document alive. Only an unmodified
      // primary-button click on a target-less link gets the delay.
      var plain = !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey &&
                  (e.button === 0 || e.button === undefined);
      if (!a.target && plain) {
        var href = a.href;
        e.preventDefault();
        setTimeout(function () { window.location.href = href; }, 150);
      }
    });
  }

  // First-touch record (FUNNEL-LEAK-AUDIT leak 3): where this browser first came from, kept 90 days on this origin,
  // so /welcome/ can send it with the install's first_touch row. No personal data: utm values, the referrer host and
  // the landing path. /go/ keeps the email recipient id separately (nudoiq_rid).
  function saveFirstTouch() {
    try {
      var old = JSON.parse(localStorage.getItem('nudoiq_ft') || 'null');
      if (old && old.ts && Date.now() - old.ts < 90 * 864e5) return;
      var q = new URLSearchParams(location.search), ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (x) {}
      if (ref === location.hostname) return;              // an internal hop is not a first touch
      var r = { ts: Date.now(), lp: location.pathname.slice(0, 80), ref: ref.slice(0, 60) };
      ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (q.get(k)) r[k] = q.get(k).slice(0, 60); });
      localStorage.setItem('nudoiq_ft', JSON.stringify(r));
    } catch (e) {}
  }

  // Phone bar (guides, data-bar="1"; Martha's guide audit 2026-10-14: the header CTA is hidden under 660px, so a phone
  // reader saw no CTA until ~90% down). Fixed to the bottom, so nothing above it moves (no layout shift); the body gets
  // matching bottom padding so the bar never covers the footer. Its button opens the same sheet a store link does.
  function injectBar() {
    var t = COPY[lang()];
    var css = '.nq-bar{position:fixed;left:0;right:0;bottom:0;z-index:9990;display:flex;align-items:center;gap:12px;' +
      'padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#FFFFFF;border-top:1px solid #E6E8EE;' +
      'box-shadow:0 -6px 20px rgba(22,22,22,.08);font-family:"Inter Tight",Inter,system-ui,sans-serif}' +
      '.nq-bar span{flex:1 1 auto;min-width:0;font-size:14px;line-height:1.25;color:#161616;font-weight:500}' +
      '.nq-bar button{flex:0 0 auto;min-height:44px;padding:0 18px;border:0;border-radius:999px;background:#3366FF;color:#FFFFFF;' +
      'font:600 15px/1.1 "Inter Tight",Inter,system-ui,sans-serif;cursor:pointer;max-width:62%}' +
      '.nq-bar button:focus-visible{outline:3px solid #1E306E;outline-offset:2px}' +
      'body.nq-has-bar{padding-bottom:calc(64px + env(safe-area-inset-bottom))}';
    var s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
    var bar = document.createElement('div');
    bar.className = 'nq-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', t.barBtn);
    bar.innerHTML = (t.barLabel ? '<span>' + t.barLabel + '</span>' : '') + '<button type="button">' + t.barBtn + '</button>';
    bar.querySelector('button').addEventListener('click', function () {
      var a = document.querySelector('a[href^="https://chromewebstore.google.com/"]');
      var url = withStoreUtm(a ? a.href : 'https://chromewebstore.google.com/detail/nudoiq/bjilnjgfdndecmamphkkcpplfmniocgk');
      openSheet(url, 'bar');
    });
    document.body.appendChild(bar);
    document.body.classList.add('nq-has-bar');
  }

  // 2026-12-21 (Clarity run, D224): the top promo bar drew dead clicks on /, /support/ and /ru/ pages (Clarity 30 d).
  // Make it a real link to the page's own first store CTA (same href + UTM), so a tap does what the visitor expects.
  // Banner words unchanged. The existing store-click tracking (and, on a phone, the email sheet) handles the click.
  // Pages with no store CTA (e.g. /welcome/) are left alone.
  function linkPromo() {
    var bar = document.querySelector('.promo');
    if (!bar || bar.querySelector('a')) return;
    var links = document.querySelectorAll('a[href]'), cta = null;
    for (var i = 0; i < links.length; i++) { if (isStoreLink(links[i])) { cta = links[i]; break; } }
    if (!cta) return;
    var a = document.createElement('a');
    a.href = cta.href; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('data-cta', 'promo-bar');
    a.style.cssText = 'color:inherit;text-decoration:none;display:block';
    while (bar.firstChild) a.appendChild(bar.firstChild);
    bar.appendChild(a);
  }

  function init() {
    saveFirstTouch();
    try { linkPromo(); } catch (e) {}
    // Clarity custom tag so recordings and heatmaps can be filtered by site language (Clarity run 2026-12-21).
    try { if (window.clarity) window.clarity('set', 'site_lang', lang()); } catch (e) {}
    if (!isMobile()) { initDesktopStoreClick(); return; }
    injectStyles();
    if (BAR) injectBar();
    // 2026-11-28 (page-designer, TURNAROUND move 6): on a phone the primary store buttons say what the tap really does,
    // same label as /m/ (data-mlabel) and the phone bar: t.barBtn (Martha 2026-10-14, LEAK-FIXES-2026-10-14.json).
    // Only the page's own primary CTAs (data-t below); the href stays, so the tap still opens the email sheet.
    var PRIMARY = { tryFree: 1, install: 1, installNow: 1, startTrial: 1, mobileCta: 1 }, lt = COPY[lang()];
    Array.prototype.forEach.call(document.querySelectorAll('a[data-t]'), function (el) {
      if (PRIMARY[el.getAttribute('data-t')] && isStoreLink(el)) el.textContent = lt.barBtn;
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!isStoreLink(a)) return;
      e.preventDefault();
      openSheet(a.href);
    }, true);
    track('MobileVisitorDesktopOnlyProduct');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
