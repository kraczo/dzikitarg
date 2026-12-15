(() => {
  const id = document.currentScript?.dataset.measurement;
  if (location.hostname !== 'dzikitarg.pl' || !/^G-[A-Z0-9]+$/.test(id || '')) return;

  const key = 'dzikitarg.googleAnalyticsConsent.v2';
  const notice = document.createElement('section');
  notice.className = 'dt-analytics-choice';
  notice.setAttribute('aria-label', 'Ustawienia Google Analytics');
  notice.innerHTML = `<strong>Statystyki odwiedzin</strong>
    <p>Za Twoją zgodą użyjemy Google Analytics i plików cookies do mierzenia odsłon i działań w sklepie, tworzenia statystyk pracowni oraz pomiaru liczby zamówień i wartości zamówionych produktów. Wybór możesz zmienić na stronie <a href="/CookiePolicy">Pliki cookies</a>.</p>
    <div><button type="button" value="denied">Odrzucam</button><button type="button" value="granted">Zgadzam się</button></div>`;
  document.body.append(notice);

  let choice;
  let initialized = false;
  let previousPath;
  function readChoice() {
    try {
      return localStorage.getItem(key) ?? (localStorage.getItem('dzikitarg.googleAnalyticsConsent.v1') === 'denied' ? 'denied' : null);
    } catch { return null; }
  }
  function gtag() { window.dataLayer.push(arguments); }
  let landingMeasured=false;
  function publicPath() {
    const path = location.pathname;
    if (window.dzikiCatalogPaths?.has(path)) return path;
    if (/^\/(produkt|pracownia)\/[a-z\d-]+\/?$/.test(path)) return path;
    if (/^\/(koszyk|Search|Polecane|ForCreators|Archive|pracownie|About|Help|Terms|SellerTerms|CookiePolicy|PrivacyPolicy|ShippingPayments|ReturnsComplaints)?\/?$/i.test(path)) return path;
    return null;
  }
  function initialize(page, sendPageView) {
    initialized = true;
    gtag('consent', 'default', {analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'});
    gtag('js', new Date());
    gtag('config', id, {...page, send_page_view: sendPageView, allow_google_signals: false, allow_ad_personalization_signals: false});
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function synchronize() {
    const policy = /^\/CookiePolicy\/?$/i.test(location.pathname);
    notice.hidden = Boolean(choice) && !policy;
    for (const button of notice.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.value === choice));
    }
    const path = publicPath();
    if (choice !== 'granted' || !path) {
      window['ga-disable-' + id] = true;
      previousPath = undefined;
      return;
    }
    window['ga-disable-' + id] = false;
    if (path === previousPath) return;
    let referrer = '';
    if (previousPath) referrer = location.origin + previousPath;
    else if (document.referrer) {
      try { referrer = new URL(document.referrer).origin; } catch { /* No usable referrer. */ }
    }
    let campaign = '';
    if (!landingMeasured) {
      landingMeasured = true;
      const params = new URLSearchParams(location.search);
      const pin = params.get('utm_source') === 'pinterest' && params.get('utm_medium') === 'social';
      if (pin) campaign = '?utm_source=pinterest&utm_medium=social&utm_campaign=' + (params.get('utm_campaign') === 'tablice' ? 'tablice' : 'katalog');
      const host = /^https?:/.test(referrer) ? new URL(referrer).hostname : '';
      const known = {'chatgpt.com':'ChatGPT','chat.openai.com':'ChatGPT','claude.ai':'Claude','perplexity.ai':'Perplexity','gemini.google.com':'Gemini','copilot.microsoft.com':'Copilot','pinterest.com':'Pinterest','pinterest.pl':'Pinterest'};
      const domain = Object.keys(known).find(d=>host===d || host.endsWith('.'+d));
      const source = pin ? 'Pinterest' : known[domain];
      if (source) {
        window.dzikiLanding = source;
        window.dispatchEvent(new Event('dzikitarg:landing'));
      }
    }
    previousPath = path;
    window.dataLayer ||= [];
    const page = {page_location: location.origin + path + campaign, page_referrer: referrer, page_title: path === '/' ? 'Dziki Targ' : path.split('/')[1]};
    gtag('set', page);
    if (!initialized) {
      initialize(page, true);
      return;
    }
    gtag('event', 'page_view', {...page, send_to: id});
  }

  window.addEventListener('dzikitarg:begin_checkout', event => {
    const { item_id, value, proceed } = event.detail || {};
    const path = publicPath();
    if (choice !== 'granted' || !path || typeof item_id !== 'string' || !item_id ||
        !Number.isFinite(value) || value < 0 || typeof proceed !== 'function') return;
    const page = {page_location: location.origin + path, page_referrer: '', page_title: 'produkt'};
    event.preventDefault();
    window['ga-disable-' + id] = false;
    window.dataLayer ||= [];
    if (!initialized) initialize(page, false);
    gtag('event', 'begin_checkout', {
      ...page, send_to: id, currency: 'PLN', value,
      items: event.detail.items || [{item_id, quantity: 1, price: value}],
      event_callback: proceed, event_timeout: 600,
    });
  });

  window.addEventListener('dzikitarg:metric', ({detail})=>{
    if(choice!=='granted' || !detail)return;
    const {kind,item_id,count}=detail;
    if(!['view_item','view_search_results','add_to_cart','add_to_wishlist'].includes(kind))return;
    if(!initialized) initialize({page_location:location.origin+'/',page_referrer:'',page_title:'Dziki Targ'},false);
    const fields=kind==='view_search_results'?{search_term:'[prywatne]',results_count:count,zero_results:count===0}:
      {items:[{item_id}]};
    gtag('event',kind,{send_to:id,...fields});
  });

  // The checkout dispatches only after the API returns a confirmed order, for guests and signed-in buyers.
  const recorded = new Set();
  window.addEventListener('dzikitarg:purchase', event => {
    const {detail}=event;
    if (choice !== 'granted' || !detail) return;
    const { transaction_id, item_id, quantity, value, shipping } = detail;
    if (typeof transaction_id !== 'string' || !transaction_id || typeof item_id !== 'string' || !item_id ||
        !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(value) || value < 0 ||
        !Number.isFinite(shipping) || shipping < 0 || recorded.has(transaction_id)) return;

    const page = {page_location: location.origin + '/Checkout', page_referrer: '', page_title: 'Zamówienie'};
    window['ga-disable-' + id] = false;
    window.dataLayer ||= [];
    gtag('set', page);
    if (!initialized) initialize(page, false);
    recorded.add(transaction_id);
    if(detail.proceed)event.preventDefault();
    gtag('event', 'purchase', {
      ...page, send_to: id, transaction_id, currency: 'PLN', value, shipping,
      ...(detail.proceed ? {event_callback:detail.proceed,event_timeout:600}:{}),
      items: detail.items || [{item_id, quantity, price: Math.round(value * 100 / quantity) / 100}],
    });
  });

  function apply(value) {
    choice = ['granted', 'denied'].includes(value) ? value : null;
    if (choice !== 'granted') {
      window['ga-disable-' + id] = true;
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.trim().split('=')[0];
        if (name === '_ga' || name === '_ga_' + id.slice(2)) {
          for (const domain of ['', '; Domain=dzikitarg.pl']) {
            document.cookie = name + '=; Max-Age=0; Path=/' + domain;
          }
        }
      }
    }
    synchronize();
  }
  notice.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    try { localStorage.setItem(key, button.value); } catch { /* Use the choice for this page. */ }
    apply(button.value);
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(readChoice());
  });
  if (window.navigation) {
    window.navigation.addEventListener('currententrychange', synchronize);
  } else {
    for (const method of ['pushState', 'replaceState']) {
      const original = history[method];
      history[method] = function (...args) {
        const result = original.apply(this, args);
        synchronize();
        return result;
      };
    }
    window.addEventListener('popstate', synchronize);
  }
  window.addEventListener('dzikitarg:catalog',synchronize);
  apply(readChoice());
})();
