/* ==========================================================================
   منطق المتجر: عرض المنتجات، البحث والتصفية، المفضلة، العداد، والتحويل إلى SHEIN
   كل البيانات والإعدادات تأتي من data/products.json
   الدوال المشتركة مع لوحة الإدارة متاحة عبر window.StoreKit
   ========================================================================== */
(() => {
  'use strict';

  const DATA_URL = 'data/products.json';
  const WISH_KEY = 'shein-store-wishlist';

  const CATEGORIES = {
    women: 'أزياء نسائية',
    men: 'رجالي',
    accessories: 'إكسسوارات',
    'bags-shoes': 'حقائب وأحذية',
    home: 'المنزل'
  };

  const CURRENCIES = {
    USD: { label: 'دولار أمريكي', symbol: '$', prefix: true },
    SAR: { label: 'ريال سعودي', symbol: 'ر.س' },
    AED: { label: 'درهم إماراتي', symbol: 'د.إ' },
    KWD: { label: 'دينار كويتي', symbol: 'د.ك' },
    QAR: { label: 'ريال قطري', symbol: 'ر.ق' },
    BHD: { label: 'دينار بحريني', symbol: 'د.ب' },
    OMR: { label: 'ريال عماني', symbol: 'ر.ع' },
    EGP: { label: 'جنيه مصري', symbol: 'ج.م' },
    JOD: { label: 'دينار أردني', symbol: 'د.أ' },
    MAD: { label: 'درهم مغربي', symbol: 'د.م' },
    EUR: { label: 'يورو', symbol: '€', prefix: true },
    GBP: { label: 'جنيه إسترليني', symbol: '£', prefix: true }
  };

  const DEFAULT_SETTINGS = {
    storeName: 'مختارات',
    heroTitle: 'اخترنا لك من SHEIN ما يستحق',
    heroText: 'تصفّح القطع المختارة، انسخ الكود، وأكمل طلبك من موقع SHEIN الرسمي.',
    heroImage: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8',
    couponCode: '',
    couponText: '',
    couponMethod: 'coupon',
    currency: 'USD',
    contactUrl: '',
    contactLabel: 'اسأل عن منتج',
    eventTitle: 'حدث شركاء SHEIN',
    eventText: '',
    eventEnd: '',
    autoRedirect: true,
    autoRedirectSeconds: 3
  };

  /* أيقونات Lucide المستخدمة فقط (lucide.dev، رخصة ISC) لتخفيف حجم الصفحة */
  const ICONS = {
    'heart': '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
    'search': '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    'copy': '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'house': '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    'tag': '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    'shopping-bag': '<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>',
    'message-circle': '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
    'share-2': '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    'trash-2': '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'pencil': '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'download': '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    'upload': '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    'eye': '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    'image-off': '<line x1="2" x2="22" y1="2" y2="22"/><path d="M10.41 10.41a2 2 0 1 1-2.83-2.83"/><line x1="13.5" x2="6" y1="13.5" y2="21"/><line x1="18" x2="21" y1="12" y2="15"/><path d="M3.59 3.59A2 2 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59"/><path d="M21 15V5a2 2 0 0 0-2-2H9"/>',
    'copy-plus': '<line x1="15" x2="15" y1="12" y2="18"/><line x1="12" x2="18" y1="15" y2="15"/><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    'lock': '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'circle-alert': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>'
  };

  /* ---------------------------------------------------------------- أدوات */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  /** يقبل روابط http و https فقط، ويعيد نصاً فارغاً لغيرها */
  const safeUrl = (value) => {
    try {
      const url = new URL(String(value).trim());
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch {
      return '';
    }
  };

  /** يحوّل الأرقام العربية والفواصل إلى رقم صالح */
  const toNumber = (value) => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
    const text = String(value ?? '')
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[٫,]/g, '.')
      .replace(/[^\d.]/g, '');
    return Number.parseFloat(text) || 0;
  };

  const toList = (value) => (Array.isArray(value) ? value : String(value ?? '').split(/[,،\n]/))
    .map((item) => String(item).trim())
    .filter(Boolean);

  /** توحيد النص العربي حتى يجد البحث "حقيبه" عند كتابة "حقيبة" */
  const fold = (text) => String(text ?? '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

  const plural = (n, [one, two, few, many]) => {
    if (n === 1) return one;
    if (n === 2) return two;
    return n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
  };

  const money = (amount, currency) => {
    const cur = CURRENCIES[currency] || { symbol: currency };
    const digits = Number.isInteger(amount) ? 0 : 2;
    const text = amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: 2 });
    return cur.prefix ? `<bdi dir="ltr">${esc(cur.symbol)}${text}</bdi>` : `<bdi dir="rtl">${text} ${esc(cur.symbol)}</bdi>`;
  };

  const moneyText = (amount, currency) => money(amount, currency).replace(/<[^>]+>/g, '');

  const discountOf = (product) => (
    product.oldPrice > product.price && product.price > 0
      ? Math.round((1 - product.price / product.oldPrice) * 100)
      : 0
  );

  /** يطلب من Unsplash المقاس المناسب، ويترك روابط المواقع الأخرى كما هي */
  const imgUrl = (url, width, ratio = 4 / 3) => {
    const clean = safeUrl(url);
    if (!clean) return '';
    const parsed = new URL(clean);
    if (parsed.hostname !== 'images.unsplash.com') return clean;
    parsed.searchParams.set('w', width);
    parsed.searchParams.set('h', Math.round(width * ratio));
    parsed.searchParams.set('fit', 'crop');
    parsed.searchParams.set('q', '70');
    parsed.searchParams.set('auto', 'format');
    return parsed.href;
  };

  const srcset = (url) => (
    safeUrl(url).includes('images.unsplash.com')
      ? [300, 450, 600, 900].map((w) => `${imgUrl(url, w)} ${w}w`).join(', ')
      : ''
  );

  const imgTag = (url, { alt = '', cls = '', eager = false } = {}) => {
    const set = srcset(url);
    return `<img data-img class="${cls}" src="${esc(imgUrl(url, 450))}"${set ? ` srcset="${esc(set)}" sizes="(min-width:900px) 24vw, (min-width:640px) 32vw, 48vw"` : ''} width="450" height="600" alt="${esc(alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer">`;
  };

  /* --------------------------------------------------------- توحيد البيانات */

  const normalizeProduct = (raw = {}) => ({
    id: String(raw.id || `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`),
    name: String(raw.name ?? '').trim(),
    description: String(raw.description ?? '').trim(),
    price: toNumber(raw.price),
    oldPrice: toNumber(raw.oldPrice),
    category: CATEGORIES[raw.category] ? raw.category : 'women',
    images: (Array.isArray(raw.images) ? raw.images : [raw.images]).map((u) => String(u ?? '').trim()).filter(Boolean),
    affiliateUrl: String(raw.affiliateUrl ?? '').trim(),
    isEvent: Boolean(raw.isEvent),
    badge: String(raw.badge ?? '').trim(),
    sizes: toList(raw.sizes),
    colors: toList(raw.colors),
    keywords: toList(raw.keywords),
    popularity: toNumber(raw.popularity),
    createdAt: String(raw.createdAt || new Date().toISOString().slice(0, 10)),
    ...(raw.demo ? { demo: true } : {})
  });

  const normalizeData = (raw) => {
    const list = Array.isArray(raw) ? raw : raw?.products;
    if (!Array.isArray(list)) throw new Error('الملف لا يحتوي على قائمة منتجات.');
    const settings = { ...DEFAULT_SETTINGS, ...(Array.isArray(raw) ? {} : raw.settings) };
    const seconds = Math.round(toNumber(settings.autoRedirectSeconds));
    settings.autoRedirectSeconds = Math.min(4, Math.max(2, seconds || 3));
    return { settings, products: list.map(normalizeProduct) };
  };

  const loadData = async () => {
    const response = await fetch(DATA_URL, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return normalizeData(await response.json());
  };

  const isEventActive = (settings) => {
    if (!settings.eventEnd) return true;
    const end = Date.parse(settings.eventEnd);
    return Number.isNaN(end) || end > Date.now();
  };

  /* --------------------------------------------------------- بطاقة المنتج */

  const priceHTML = (p, settings, withBadge = false) => {
    const off = discountOf(p);
    return `<p class="price"><span class="price__now">${money(p.price, settings.currency)}</span>${
      off ? `<s class="price__old">${money(p.oldPrice, settings.currency)}</s>` : ''}${
      off && withBadge ? `<span class="qv__save">خصم ${off}%</span>` : ''}</p>`;
  };

  const cardHTML = (p, settings, { wished = false, eager = false, hoverImage = false } = {}) => {
    const off = discountOf(p);
    const badge = p.isEvent && !isEventActive(settings) ? '' : p.badge;
    const id = esc(p.id);
    return `
      <article class="card" data-id="${id}">
        <div class="card__media is-loading">
          ${p.images[0] ? imgTag(p.images[0], { alt: p.name, eager }) : fallbackHTML()}
          ${hoverImage && p.images[1] ? imgTag(p.images[1], { cls: 'alt' }) : ''}
          ${off ? `<span class="off-badge">خصم ${off}%</span>` : ''}
          ${badge ? `<span class="tag-badge">${esc(badge)}</span>` : ''}
          <button type="button" class="card__open" data-action="quick-view" data-id="${id}" aria-label="معاينة ${esc(p.name)}"></button>
          <button type="button" class="heart" data-action="toggle-wish" data-id="${id}" aria-pressed="${wished}" aria-label="حفظ ${esc(p.name)} في المفضلة">${icon('heart')}</button>
        </div>
        <div class="card__body">
          <h3 class="card__name">${esc(p.name)}</h3>
          ${priceHTML(p, settings)}
          <div class="card__order"><button type="button" class="btn" data-action="order" data-id="${id}">اطلب الآن من SHEIN</button></div>
        </div>
      </article>`;
  };

  function fallbackHTML() {
    return `<span class="img-fallback">${icon('image-off')}<span>الصورة غير متاحة</span></span>`;
  }

  /* أحداث تحميل الصور لا تصعد في DOM، لذلك نلتقطها في مرحلة capture */
  document.addEventListener('load', (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.hasAttribute('data-img')) return;
    img.classList.add('is-loaded');
    if (!img.classList.contains('alt')) img.closest('.card__media')?.classList.remove('is-loading');
  }, true);

  document.addEventListener('error', (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.hasAttribute('data-img')) return;
    const box = img.closest('.card__media');
    if (box && !img.classList.contains('alt')) {
      box.classList.remove('is-loading');
      img.insertAdjacentHTML('afterend', fallbackHTML());
    }
    img.remove();
  }, true);

  /* ------------------------------------------------- الإشعارات والنسخ */

  let toastTimer;
  const toast = (message, { label, onClick } = {}) => {
    const box = $('#toast');
    if (!box) return;
    // داخل النافذة المفتوحة حتى يظهر الإشعار فوقها
    const host = $$('dialog[open]').pop() || document.body;
    if (box.parentElement !== host) host.append(box);
    box.textContent = message;
    if (label) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => { box.classList.remove('is-on'); onClick(); };
      box.append(button);
    }
    requestAnimationFrame(() => box.classList.add('is-on'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('is-on'), label ? 6000 : 2600);
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // بديل للمتصفحات المدمجة داخل تطبيقات التواصل
      const area = document.createElement('textarea');
      area.value = text;
      area.readOnly = true;
      area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      ($$('dialog[open]').pop() || document.body).append(area);
      area.select();
      area.setSelectionRange(0, text.length);
      let done = false;
      try { done = document.execCommand('copy'); } catch { done = false; }
      area.remove();
      return done;
    }
  };

  const injectIcons = () => {
    const symbols = Object.entries(ICONS)
      .map(([name, body]) => `<symbol id="i-${name}" viewBox="0 0 24 24">${body}</symbol>`).join('');
    document.body.insertAdjacentHTML('afterbegin', `<svg aria-hidden="true" style="position:absolute;width:0;height:0">${symbols}</svg>`);
  };

  window.StoreKit = {
    $, $$, icon, esc, safeUrl, toNumber, toList, plural, money, discountOf, imgUrl, imgTag, cardHTML,
    normalizeProduct, normalizeData, loadData, isEventActive, toast, copyText,
    CATEGORIES, CURRENCIES, DEFAULT_SETTINGS
  };

  injectIcons();

  /* ==========================================================================
     صفحة المتجر فقط
     ========================================================================== */
  const grid = $('#grid');
  if (!grid) return;

  const state = {
    settings: { ...DEFAULT_SETTINGS },
    products: [],
    category: 'all',
    query: '',
    sort: 'new',
    wish: readWish()
  };
  const canHover = window.matchMedia('(hover: hover)').matches;
  const byId = (id) => state.products.find((p) => p.id === id);
  const isDemo = () => state.products.some((p) => p.demo);

  /* ------------------------------------------------------------- المفضلة */

  function readWish() {
    try {
      const saved = JSON.parse(localStorage.getItem(WISH_KEY));
      return Array.isArray(saved) ? saved.map(String) : [];
    } catch {
      return [];
    }
  }

  const saveWish = () => {
    try { localStorage.setItem(WISH_KEY, JSON.stringify(state.wish)); } catch { /* التصفح الخاص: تبقى المفضلة لهذه الزيارة */ }
  };

  const syncWish = () => {
    const count = state.wish.filter(byId).length;
    $$('[data-wish-count]').forEach((el) => { el.textContent = count; el.hidden = count === 0; });
    $$('[data-action="toggle-wish"]').forEach((el) => {
      el.setAttribute('aria-pressed', String(state.wish.includes(el.dataset.id)));
    });
  };

  const toggleWish = (id) => {
    const had = state.wish.includes(id);
    state.wish = had ? state.wish.filter((x) => x !== id) : [id, ...state.wish];
    saveWish();
    syncWish();
    if ($('#wishlist').open) renderWishlist();
    if (had) toast('أُزيل من المفضلة', { label: 'تراجع', onClick: () => toggleWish(id) });
    else toast('حُفظ في المفضلة');
  };

  const renderWishlist = () => {
    const items = state.wish.map(byId).filter(Boolean);
    $('#wish-list').innerHTML = items.length ? items.map((p) => `
      <article class="wish">
        <button type="button" class="wish__img" data-action="quick-view" data-id="${esc(p.id)}" aria-label="معاينة ${esc(p.name)}">
          ${p.images[0] ? `<img src="${esc(imgUrl(p.images[0], 200))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
        </button>
        <div>
          <h3 class="card__name">${esc(p.name)}</h3>
          ${priceHTML(p, state.settings)}
          <button type="button" class="btn" data-action="order" data-id="${esc(p.id)}">اطلب الآن من SHEIN</button>
        </div>
        <button type="button" class="icon-btn" data-action="toggle-wish" data-id="${esc(p.id)}" aria-label="إزالة ${esc(p.name)} من المفضلة">${icon('trash-2')}</button>
      </article>`).join('') : `
      <div class="empty">
        <b>لم تحفظ أي قطعة بعد</b>
        <p>اضغط على القلب في صورة أي منتج، وستجده هنا عندما تكون جاهزاً للطلب.</p>
        <button type="button" class="btn" data-action="close">تصفّح المنتجات</button>
      </div>`;
  };

  /* ---------------------------------------- النوافذ مع دعم زر الرجوع */

  const openStack = [];
  let ignorePops = 0;

  const openDialog = (dialog, url) => {
    if (dialog.open) return;
    dialog.showModal();
    dialog.scrollTop = 0;
    document.body.classList.add('is-locked');
    let pushed = true;
    try { history.pushState({ dialog: dialog.id }, '', url || location.href); } catch { pushed = false; }
    openStack.push({ dialog, pushed });
  };

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      if (dialog.id === 'order') stopAuto();
      const index = openStack.findIndex((item) => item.dialog === dialog);
      if (index > -1) {
        const [item] = openStack.splice(index, 1);
        if (item.pushed) { ignorePops += 1; history.back(); }
      }
      if (!openStack.length) document.body.classList.remove('is-locked');
    });
  });

  window.addEventListener('popstate', () => {
    if (ignorePops > 0) { ignorePops -= 1; return; }
    openStack.pop()?.dialog.close();
  });

  /* ------------------------------------------------------ المعاينة السريعة */

  const productLink = (p) => {
    const url = new URL(location.href);
    url.search = `?p=${encodeURIComponent(p.id)}`;
    url.hash = '';
    return url.href;
  };

  const openQuickView = (id) => {
    const p = byId(id);
    if (!p) return;
    const { settings } = state;
    const many = p.images.length > 1;
    const link = productLink(p);
    const message = `شاهد هذه القطعة: ${p.name}\nالسعر: ${moneyText(p.price, settings.currency)}\n${link}`;
    const options = [['المقاسات', p.sizes], ['الألوان', p.colors]].filter(([, list]) => list.length);

    $('#quick-view').innerHTML = `
      <div class="sheet__in qv">
        <button type="button" class="icon-btn sheet__close qv__close" data-action="close" aria-label="إغلاق">${icon('x')}</button>
        <div class="qv__gallery">
          <div class="qv__track" ${many ? 'tabindex="0" aria-label="صور المنتج"' : ''}>
            ${p.images.map((src, i) => `<img src="${esc(imgUrl(src, 800))}" alt="${esc(p.name)}${many ? `، صورة ${i + 1}` : ''}" width="800" height="1067" ${i ? 'loading="lazy"' : ''} referrerpolicy="no-referrer">`).join('')}
          </div>
          ${many ? `<div class="qv__thumbs">${p.images.map((src, i) => `
            <button type="button" data-action="thumb" data-index="${i}" aria-current="${i === 0}" aria-label="عرض الصورة ${i + 1}"><img src="${esc(imgUrl(src, 150))}" alt="" referrerpolicy="no-referrer"></button>`).join('')}</div>` : ''}
        </div>
        <div class="qv__info">
          <h2 id="qv-name">${esc(p.name)}</h2>
          ${priceHTML(p, settings, true)}
          ${p.description ? `<p class="qv__desc">${esc(p.description)}</p>` : ''}
          ${options.length ? `<dl class="qv__opts">${options.map(([title, list]) => `
            <dt>${title}</dt><dd>${list.map((item) => `<span class="chip">${esc(item)}</span>`).join('')}</dd>`).join('')}</dl>
          <p class="qv__hint">تختار المقاس واللون وتتأكد من توفرهما في صفحة المنتج على SHEIN.</p>` : ''}
          <div class="qv__actions">
            <button type="button" class="btn btn--event" data-action="order" data-id="${esc(p.id)}">اطلب من SHEIN</button>
            <a class="btn btn--line" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener" aria-label="مشاركة عبر واتساب">${icon('share-2')}<span>واتساب</span></a>
            <button type="button" class="btn btn--line" data-action="toggle-wish" data-id="${esc(p.id)}" aria-pressed="${state.wish.includes(p.id)}" aria-label="حفظ في المفضلة">${icon('heart')}</button>
          </div>
        </div>
      </div>`;

    const track = $('.qv__track');
    if (many) {
      track.addEventListener('scroll', () => {
        const index = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
        $$('.qv__thumbs button').forEach((b, i) => b.setAttribute('aria-current', String(i === index)));
      }, { passive: true });
    }
    openDialog($('#quick-view'), link);
  };

  const showImage = (index) => {
    const track = $('.qv__track');
    // في الاتجاه من اليمين لليسار تكون قيم التمرير سالبة
    track.scrollTo({ left: -index * track.clientWidth, behavior: 'smooth' });
  };

  /* -------------------------------------------------- نافذة التحويل الذكي */

  let autoTimer;

  function stopAuto() {
    clearInterval(autoTimer);
    autoTimer = undefined;
  }

  const setAuto = (text, canCancel) => {
    $('#order-auto-text').textContent = text;
    $('#order-cancel').hidden = !canCancel;
  };

  const openOrder = (id) => {
    const p = byId(id);
    const url = p && safeUrl(p.affiliateUrl);
    if (!url) { toast('رابط هذا المنتج غير متاح حالياً'); return; }

    const go = $('#order-go');
    go.href = url;
    $('#order-product').textContent = p.name;
    openDialog($('#order'));
    go.focus({ preventScroll: true });

    stopAuto();
    if (!state.settings.autoRedirect) { setAuto('', false); return; }

    let left = state.settings.autoRedirectSeconds;
    const show = () => setAuto(`سننقلك تلقائياً خلال ${plural(left, ['ثانية', 'ثانيتين', 'ثوانٍ', 'ثانية'])}`, true);
    show();
    autoTimer = setInterval(() => {
      left -= 1;
      if (left > 0) { show(); return; }
      go.click();
    }, 1000);
  };

  $('#order-go').addEventListener('click', () => {
    stopAuto();
    setAuto('إذا لم تُفتح صفحة SHEIN، اضغط الزر أعلاه.', false);
  });

  /* ------------------------------------------ البحث والتصفية والترتيب */

  const SORTERS = {
    new: (a, b) => b.createdAt.localeCompare(a.createdAt),
    price: (a, b) => a.price - b.price,
    discount: (a, b) => discountOf(b) - discountOf(a),
    popular: (a, b) => b.popularity - a.popularity
  };

  const visibleProducts = () => {
    const words = fold(state.query).split(/\s+/).filter(Boolean);
    return state.products
      .filter((p) => state.category === 'all' || (state.category === 'event' ? p.isEvent : p.category === state.category))
      .filter((p) => {
        if (!words.length) return true;
        const text = fold([p.name, p.description, CATEGORIES[p.category], ...p.keywords, ...p.colors].join(' '));
        return words.every((word) => text.includes(word));
      })
      .sort(SORTERS[state.sort]);
  };

  const renderGrid = () => {
    const list = visibleProducts();
    grid.setAttribute('aria-busy', 'false');
    $('#result-count').textContent = list.length ? plural(list.length, ['منتج واحد', 'منتجان', 'منتجات', 'منتجاً']) : 'لا نتائج';
    grid.innerHTML = list.length
      ? list.map((p, i) => cardHTML(p, state.settings, { wished: state.wish.includes(p.id), eager: i < 2, hoverImage: canHover })).join('')
      : `<div class="empty">
          <b>${state.query ? `لا توجد نتائج عن «${esc(state.query)}»` : 'لا توجد منتجات في هذا القسم بعد'}</b>
          <p>جرّب كلمة أقصر أو تصفّح كل المنتجات.</p>
          <button type="button" class="btn" data-action="reset">عرض كل المنتجات</button>
        </div>`;
  };

  const renderCats = () => {
    const used = new Set(state.products.map((p) => p.category));
    const hasEvent = isEventActive(state.settings) && state.products.some((p) => p.isEvent);
    const items = [['all', 'الكل'], ...(hasEvent ? [['event', 'عروض الحدث']] : []),
      ...Object.entries(CATEGORIES).filter(([key]) => used.has(key))];
    $('#cats').innerHTML = items.map(([key, label]) => `
      <button type="button" class="cat ${key === 'event' ? 'cat--event' : ''}" data-action="category" data-key="${key}" aria-pressed="${state.category === key}">${label}</button>`).join('');
  };

  const setCategory = (key, { scroll = false } = {}) => {
    state.category = key;
    $$('.cat').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.key === key)));
    renderGrid();
    if (scroll) $('#products').scrollIntoView();
  };

  const resetFilters = () => {
    state.query = '';
    $('#search').value = '';
    setCategory('all');
  };

  const renderSkeleton = () => {
    grid.innerHTML = Array.from({ length: 8 }, () => `
      <div class="card" aria-hidden="true"><div class="card__media skel"></div><div class="skel skel--line"></div><div class="skel skel--line" style="width:50%"></div><div class="skel skel--btn"></div></div>`).join('');
  };

  const renderError = () => {
    const local = location.protocol === 'file:';
    grid.setAttribute('aria-busy', 'false');
    $('#result-count').textContent = '';
    grid.innerHTML = `
      <div class="empty">
        <b>تعذّر تحميل المنتجات</b>
        <p>${local ? 'المتصفح لا يقرأ ملف المنتجات عند فتح الصفحة من جهازك مباشرة. ارفع الموقع على GitHub Pages أو شغّله من خادم محلي.' : 'تحقق من اتصالك بالإنترنت ثم أعد المحاولة.'}</p>
        <button type="button" class="btn" data-action="retry">إعادة المحاولة</button>
      </div>`;
  };

  /* --------------------------------------------------- الإعدادات والعداد */

  const contactHref = (value) => {
    const url = safeUrl(value);
    if (!url) return '';
    const parsed = new URL(url);
    if (/(^|\.)(wa\.me|whatsapp\.com)$/.test(parsed.hostname) && !parsed.searchParams.has('text')) {
      parsed.searchParams.set('text', 'مرحباً، أبحث عن منتج في SHEIN:');
    }
    return parsed.href;
  };

  const applySettings = () => {
    const s = state.settings;
    $$('[data-bind]').forEach((el) => {
      const value = s[el.dataset.bind];
      if (value !== undefined && el.textContent !== value) el.textContent = value;
    });
    if (s.storeName !== DEFAULT_SETTINGS.storeName) document.title = `${s.storeName} | قطع مختارة من SHEIN`;

    $$('[data-needs-code]').forEach((el) => { el.hidden = !s.couponCode; });
    $$('[data-code-how]').forEach((el) => {
      el.textContent = s.couponMethod === 'search'
        ? 'الصق الكود في خانة البحث داخل SHEIN قبل إتمام الطلب.'
        : 'الصق الكود في خانة الكوبون عند الدفع في SHEIN.';
    });

    if (s.heroImage && s.heroImage !== DEFAULT_SETTINGS.heroImage) $('#hero-img').src = imgUrl(s.heroImage, 900, 10 / 9);

    const contact = contactHref(s.contactUrl);
    $$('[data-contact]').forEach((el) => {
      el.hidden = !contact && !isDemo();
      if (contact) { el.href = contact; el.target = '_blank'; el.rel = 'noopener'; }
    });
    $('#demo-note').hidden = !isDemo();
  };

  let clock;
  const endEvent = () => {
    clearInterval(clock);
    $('#event-bar').hidden = true;
    $$('[data-event-only]').forEach((el) => { el.hidden = true; });
    $('#hero-cta').textContent = 'تصفّح المنتجات';
    $('#hero-cta').classList.remove('btn--event');
  };

  const startClock = () => {
    const end = Date.parse(state.settings.eventEnd);
    if (!isEventActive(state.settings)) { endEvent(); return; }
    if (Number.isNaN(end)) return;
    const cells = Object.fromEntries($$('[data-t]').map((el) => [el.dataset.t, el]));
    const tick = () => {
      const left = Math.floor((end - Date.now()) / 1000);
      if (left <= 0) {
        endEvent();
        if (state.category === 'event') state.category = 'all';
        renderCats();
        renderGrid();
        return;
      }
      const parts = { d: Math.floor(left / 86400), h: Math.floor(left / 3600) % 24, m: Math.floor(left / 60) % 60, s: left % 60 };
      Object.entries(parts).forEach(([key, value]) => { cells[key].textContent = String(value).padStart(2, '0'); });
    };
    tick();
    $('#timer').hidden = false;
    clock = setInterval(tick, 1000);
  };

  /* -------------------------------------------------------- أحداث الصفحة */

  const ACTIONS = {
    'copy-code': async () => {
      const done = await copyText(state.settings.couponCode);
      toast(done ? 'تم نسخ كود الخصم!' : `انسخ الكود يدوياً: ${state.settings.couponCode}`);
    },
    'quick-view': (el) => openQuickView(el.dataset.id),
    'toggle-wish': (el) => toggleWish(el.dataset.id),
    order: (el) => openOrder(el.dataset.id),
    thumb: (el) => showImage(Number(el.dataset.index)),
    'open-wishlist': () => { renderWishlist(); openDialog($('#wishlist')); },
    close: (el) => el.closest('dialog').close(),
    'cancel-auto': () => { stopAuto(); setAuto('أوقفنا التحويل التلقائي. انتقل متى شئت.', false); },
    category: (el) => {
      setCategory(el.dataset.key);
      if ($('#products').getBoundingClientRect().top < 0) $('#products').scrollIntoView();
    },
    'show-event': () => setCategory($('.cat--event') ? 'event' : 'all', { scroll: true }),
    'go-home': () => { resetFilters(); window.scrollTo({ top: 0 }); },
    'focus-search': () => { $('#search').focus(); },
    reset: resetFilters,
    retry: () => start()
  };

  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (el && ACTIONS[el.dataset.action]) { ACTIONS[el.dataset.action](el); return; }
    const contact = event.target.closest('[data-contact]');
    if (contact && contact.getAttribute('href') === '#') {
      event.preventDefault();
      toast('أضف رابط التواصل من لوحة الإدارة');
    }
  });

  $('#search').addEventListener('input', (event) => {
    state.query = event.target.value.trim();
    renderGrid();
    if (state.query && $('#products').getBoundingClientRect().top > window.innerHeight * 0.5) $('#products').scrollIntoView();
  });
  $('#search').addEventListener('keydown', (event) => { if (event.key === 'Enter') event.target.blur(); });
  $('#sort').addEventListener('change', (event) => { state.sort = event.target.value; renderGrid(); });

  /* --------------------------------------------------------------- البداية */

  async function start() {
    renderSkeleton();
    try {
      const data = await loadData();
      state.settings = data.settings;
      state.products = data.products.filter((p) => p.name && p.price > 0);
    } catch (error) {
      console.error('تعذّر تحميل data/products.json', error);
      renderError();
      return;
    }
    applySettings();
    startClock();
    renderCats();
    renderGrid();
    syncWish();

    // رابط مشاركة لمنتج محدد: ?p=المعرّف
    const shared = new URLSearchParams(location.search).get('p');
    if (shared && byId(shared)) {
      try { history.replaceState(null, '', location.pathname); } catch { /* لا يؤثر على العرض */ }
      openQuickView(shared);
    }
  }

  start();
})();
