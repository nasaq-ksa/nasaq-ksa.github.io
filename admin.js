/* ==========================================================================
   لوحة الإدارة: تعديل المنتجات والإعدادات محلياً ثم تصدير products.json
   لا ترسل أي بيانات إلى أي خادم. المسودة تُحفظ في متصفحك فقط.
   ========================================================================== */
(() => {
  'use strict';

  const {
    $, $$, icon, esc, safeUrl, toNumber, toList, plural, money, discountOf, imgUrl, cardHTML,
    normalizeProduct, normalizeData, loadData, toast, copyText, CATEGORIES, CURRENCIES, DEFAULT_SETTINGS
  } = window.StoreKit;

  const DRAFT_KEY = 'shein-store-admin-draft';
  const PASS_KEY = 'shein-store-admin-pass';
  const SAMPLE_CODE = 'SH2026';

  let data = { settings: { ...DEFAULT_SETTINGS }, products: [] };
  let published = '';
  let editingId = null;

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } },
    remove(key) { try { localStorage.removeItem(key); } catch { /* لا شيء لحذفه */ } }
  };

  const toJSON = () => JSON.stringify(data, null, 2);

  /* ----------------------------------------------------------------- القفل
     حاجز بسيط يمنع التصفح العابر من جهازك. الحماية الفعلية هي حسابك في GitHub:
     لا يمكن لأحد تغيير المتجر المنشور من هذه الصفحة. */

  const hash = async (text) => {
    const input = `shein-store:${text}`;
    if (window.crypto?.subtle) {
      const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381;
    for (const ch of input) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0;
    return `s${h.toString(16)}`;
  };

  const fieldError = (field, message) => {
    field.classList.toggle('has-error', Boolean(message));
    $('.field__err', field)?.remove();
    if (message) field.insertAdjacentHTML('beforeend', `<span class="field__err">${esc(message)}</span>`);
  };

  const showLock = () => {
    const saved = store.get(PASS_KEY);
    $('#lock').hidden = false;
    $('#lock-title').textContent = saved ? 'أدخل كلمة المرور' : 'اختر كلمة مرور للوحة';
    $('#lock-text').textContent = saved
      ? 'كلمة المرور محفوظة على هذا الجهاز فقط.'
      : 'تُحفظ على هذا الجهاز فقط وتمنع التصفح العابر. ولا يستطيع أحد تغيير متجرك المنشور إلا من حسابك في GitHub.';
    $('#lock-submit').textContent = saved ? 'دخول' : 'حفظ ومتابعة';
    $('#lock-input').autocomplete = saved ? 'current-password' : 'new-password';
    $('#lock-reset').hidden = !saved;
    $('#lock-input').focus();
  };

  $('#lock-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = $('#lock-input').value;
    const field = $('#lock-field');
    if (value.length < 4) { fieldError(field, 'استخدم 4 أحرف أو أكثر.'); return; }
    const saved = store.get(PASS_KEY);
    const hashed = await hash(value);
    if (saved && saved !== hashed) { fieldError(field, 'كلمة المرور غير صحيحة.'); return; }
    if (!saved) store.set(PASS_KEY, hashed);
    $('#lock').hidden = true;
    $('#app').hidden = false;
    init();
  });

  $('#lock-reset').addEventListener('click', () => {
    if (!window.confirm('سيُحذف من هذا الجهاز كلمة المرور وأي تعديلات لم تُنشر. متجرك المنشور لن يتأثر. هل تريد المتابعة؟')) return;
    store.remove(PASS_KEY);
    store.remove(DRAFT_KEY);
    fieldError($('#lock-field'), '');
    $('#lock-input').value = '';
    showLock();
  });

  /* ----------------------------------------------------------- الحفظ والحالة */

  const refreshStatus = () => {
    const changed = toJSON() !== published;
    $('#status').textContent = changed ? 'تعديلات لم تُنشر' : 'مطابق للمنشور';
    $('#status').style.color = changed ? 'var(--event-dark)' : 'var(--soft)';
    $('#status').style.fontWeight = changed ? '700' : '400';
    return changed;
  };

  const commit = () => {
    if (refreshStatus()) {
      if (!store.set(DRAFT_KEY, toJSON())) toast('تعذّر حفظ المسودة في المتصفح. صدّر الملف قبل إغلاق الصفحة.');
    } else {
      store.remove(DRAFT_KEY);
    }
  };

  const renderAll = () => {
    renderList();
    fillSettings();
    renderPublish();
    refreshStatus();
  };

  /* --------------------------------------------------------- قائمة المنتجات */

  const renderList = () => {
    const { products, settings } = data;
    $('#list-count').textContent = products.length ? plural(products.length, ['منتج واحد', 'منتجان', 'منتجات', 'منتجاً']) : '';
    $('#list').innerHTML = products.length ? products.map((p) => {
      const off = discountOf(p);
      const id = esc(p.id);
      return `
        <article class="row">
          <div class="row__img">${p.images[0] ? `<img src="${esc(imgUrl(p.images[0], 150))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</div>
          <div style="min-width:0">
            <h3 class="row__name">${esc(p.name)}</h3>
            <p class="row__meta">${money(p.price, settings.currency)}${off ? `، خصم ${off}%` : ''}، ${CATEGORIES[p.category]}${p.demo ? '، <b>منتج تجريبي</b>' : ''}</p>
          </div>
          <div class="row__acts">
            <button type="button" class="icon-btn" data-do="edit" data-id="${id}" aria-label="تعديل ${esc(p.name)}">${icon('pencil')}</button>
            <button type="button" class="icon-btn" data-do="duplicate" data-id="${id}" aria-label="تكرار ${esc(p.name)}">${icon('copy-plus')}</button>
            <button type="button" class="icon-btn" data-do="delete" data-id="${id}" aria-label="حذف ${esc(p.name)}">${icon('trash-2')}</button>
          </div>
        </article>`;
    }).join('') : `
      <div class="empty"><b>لا توجد منتجات بعد</b><p>أضف أول منتج برابط الإحالة الخاص بك، أو استورد ملف products.json موجوداً.</p></div>`;
  };

  /* ------------------------------------------------------------ محرر المنتج */

  const form = $('#editor-view');
  const field = (name) => form.elements[name];

  const firstLink = (text) => safeUrl((String(text).match(/https?:\/\/[^\s"'<>]+/) || [text])[0]);

  /** رابط الصفحة الرئيسية لا يحمل أي إحالة، لذلك ننبّه إليه */
  const isBareLink = (url) => {
    const clean = safeUrl(url);
    if (!clean) return true;
    const parsed = new URL(clean);
    return parsed.pathname.replace(/\/$/, '') === '' && !parsed.search;
  };

  const readForm = () => {
    const previous = data.products.find((p) => p.id === editingId);
    const product = normalizeProduct({
      ...previous,
      id: previous?.id,
      name: field('name').value,
      description: field('description').value,
      price: field('price').value,
      oldPrice: field('oldPrice').value,
      category: field('category').value,
      images: field('images').value.split(/\n/).map((line) => line.trim()).filter(Boolean),
      affiliateUrl: firstLink(field('affiliateUrl').value),
      isEvent: field('isEvent').checked,
      badge: field('badge').value,
      sizes: field('sizes').value,
      colors: field('colors').value,
      keywords: field('keywords').value,
      popularity: Math.min(100, toNumber(field('popularity').value))
    });
    // يصبح المنتج حقيقياً بمجرد وضع رابط إحالة فعلي
    if (!isBareLink(product.affiliateUrl)) delete product.demo;
    return product;
  };

  const renderPreview = () => {
    const p = readForm();
    $('#preview').innerHTML = cardHTML({ ...p, name: p.name || 'اسم المنتج' }, data.settings, { eager: true });
    $$('#preview button').forEach((b) => { b.tabIndex = -1; });
  };

  const openEditor = (id) => {
    editingId = id;
    const p = data.products.find((item) => item.id === id);
    form.reset();
    $$('.field', form).forEach((el) => fieldError(el, ''));
    $('#editor-title').textContent = p ? 'تعديل المنتج' : 'منتج جديد';
    if (p) {
      ['name', 'description', 'category', 'affiliateUrl', 'badge'].forEach((key) => { field(key).value = p[key]; });
      field('price').value = p.price || '';
      field('oldPrice').value = p.oldPrice || '';
      field('popularity').value = p.popularity || '';
      field('images').value = p.images.join('\n');
      ['sizes', 'colors', 'keywords'].forEach((key) => { field(key).value = p[key].join('، '); });
      field('isEvent').checked = p.isEvent;
    }
    $('#list-view').hidden = true;
    form.hidden = false;
    renderPreview();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const closeEditor = () => {
    editingId = null;
    form.hidden = true;
    $('#list-view').hidden = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const validate = (p) => {
    const badImage = p.images.find((url) => !safeUrl(url));
    const errors = {
      affiliateUrl: p.affiliateUrl ? '' : 'الصق رابط الإحالة كاملاً.',
      name: p.name ? '' : 'اكتب اسم المنتج.',
      price: p.price > 0 ? '' : 'اكتب سعراً أكبر من صفر.',
      oldPrice: p.oldPrice && p.oldPrice <= p.price ? 'السعر القديم يجب أن يكون أعلى من الحالي، أو اتركه فارغاً.' : '',
      images: !p.images.length ? 'أضف رابط صورة واحدة على الأقل.' : badImage ? `هذا ليس رابط صورة صالحاً: ${badImage.slice(0, 40)}` : ''
    };
    let first = null;
    Object.entries(errors).forEach(([name, message]) => {
      fieldError(field(name).closest('.field'), message);
      if (message && !first) first = field(name);
    });
    first?.focus();
    return !first;
  };

  form.addEventListener('input', (event) => {
    const box = event.target.closest('.field');
    if (box) fieldError(box, '');
    renderPreview();
  });
  field('affiliateUrl').addEventListener('change', (event) => {
    const link = firstLink(event.target.value);
    if (link) event.target.value = link;
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const product = readForm();
    if (!validate(product)) return;
    const index = data.products.findIndex((p) => p.id === editingId);
    if (index > -1) data.products[index] = product;
    else data.products.unshift(product);
    commit();
    renderAll();
    closeEditor();
    toast('حُفظ المنتج في المسودة. انشر التعديلات من تبويب النشر.');
  });

  // المعاينة للعرض فقط
  $('#preview').addEventListener('click', (event) => event.preventDefault());

  /* -------------------------------------------------------------- الإعدادات */

  const settingsForm = $('#settings-form');

  const toLocalInput = (iso) => {
    const date = new Date(iso);
    if (!iso || Number.isNaN(date.getTime())) return '';
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  /** يقبل رقم واتساب أو اسم مستخدم إنستغرام أو رابطاً كاملاً */
  const toContactUrl = (value) => {
    const text = String(value).trim();
    if (!text) return '';
    const digits = text.replace(/[\s()+-]/g, '').replace(/^00/, '');
    if (/^\d{8,15}$/.test(digits)) return `https://wa.me/${digits}`;
    if (/^@[\w.]+$/.test(text)) return `https://www.instagram.com/${text.slice(1)}/`;
    return safeUrl(text) || safeUrl(`https://${text}`);
  };

  const fillSettings = () => {
    [...settingsForm.elements].forEach((el) => {
      if (!el.name) return;
      const value = data.settings[el.name];
      if (el.type === 'checkbox') el.checked = Boolean(value);
      else if (el.type === 'datetime-local') el.value = toLocalInput(value);
      else el.value = value ?? '';
    });
  };

  settingsForm.addEventListener('submit', (event) => event.preventDefault());
  settingsForm.addEventListener('change', (event) => {
    const el = event.target;
    if (!el.name) return;
    let { value } = el;
    if (el.type === 'checkbox') value = el.checked;
    else if (el.type === 'datetime-local') value = value ? new Date(value).toISOString() : '';
    else if (el.name === 'autoRedirectSeconds') value = Number(value);
    else value = value.trim();
    if (el.name === 'contactUrl') {
      const link = toContactUrl(value);
      fieldError(el.closest('.field'), value && !link ? 'اكتب رقماً مع رمز الدولة أو رابطاً صالحاً.' : '');
      if (value && !link) return;
      value = link;
      el.value = link;
    }
    data.settings[el.name] = value;
    commit();
    renderList();
    renderPublish();
    toast('حُفظ في المسودة');
  });

  /* ------------------------------------------------------------------ النشر */

  const githubEditUrl = () => {
    const match = location.hostname.match(/^([\w-]+)\.github\.io$/i);
    if (!match) return '';
    const parts = location.pathname.split('/').filter(Boolean);
    const repo = parts.length > 1 ? parts[0] : `${match[1]}.github.io`;
    return `https://github.com/${match[1]}/${repo}/edit/main/data/products.json`;
  };

  const siteRoot = () => new URL('./', location.href).href;

  const ogTags = () => {
    const s = data.settings;
    const title = `${s.storeName} | قطع مختارة من SHEIN${s.couponCode ? ' مع كود خصم' : ''}`;
    const online = location.protocol.startsWith('http');
    let image = 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1200&h=630&fit=crop&q=70&fm=jpg';
    if (s.heroImage !== DEFAULT_SETTINGS.heroImage && safeUrl(s.heroImage)) image = imgUrl(s.heroImage, 1200, 630 / 1200).replace('auto=format', 'fm=jpg');
    return [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(s.heroText)}">`,
      '<meta property="og:type" content="website">',
      '<meta property="og:locale" content="ar_AR">',
      `<meta property="og:site_name" content="${esc(s.storeName)}">`,
      `<meta property="og:title" content="${esc(title)}">`,
      `<meta property="og:description" content="${esc(s.heroText)}">`,
      online ? `<meta property="og:url" content="${esc(siteRoot())}">` : '',
      `<meta property="og:image" content="${esc(image)}">`,
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      '<meta name="twitter:card" content="summary_large_image">'
    ].filter(Boolean).join('\n');
  };

  const checks = () => {
    const s = data.settings;
    const demo = data.products.filter((p) => p.demo).length;
    const bare = data.products.filter((p) => !p.demo && isBareLink(p.affiliateUrl)).length;
    const foreign = data.products.filter((p) => !p.demo && !isBareLink(p.affiliateUrl) && !/shein/i.test(p.affiliateUrl)).length;
    const ended = s.eventEnd && Date.parse(s.eventEnd) < Date.now();
    return [
      [s.storeName && s.storeName !== DEFAULT_SETTINGS.storeName, 'اسم المتجر', 'ما زال الاسم المؤقت «مختارات». غيّره إن كان لديك اسم آخر.'],
      [s.couponCode !== SAMPLE_CODE, 'كود الخصم', `الكود ${SAMPLE_CODE} مثال فقط ولن يعمل مع المشترين. ضع كودك أو اترك الخانة فارغة.`],
      [Boolean(s.contactUrl), 'رابط التواصل', 'أضف رقم واتساب أو حساب إنستغرام ليظهر زر التواصل.'],
      [!ended, 'موعد الحدث', 'انتهى الموعد المحدد، لذلك لا يظهر شريط الحدث في المتجر.'],
      [demo === 0, 'منتجات حقيقية', `${plural(demo, ['منتج تجريبي واحد', 'منتجان تجريبيان', 'منتجات تجريبية', 'منتجاً تجريبياً'])} في القائمة. عدّلها أو احذفها، وسيختفي تنويه النسخة التجريبية من المتجر.`],
      [bare === 0, 'روابط الإحالة', 'بعض المنتجات تشير إلى الصفحة الرئيسية فقط، ولن تُحتسب لك عمولة منها.'],
      [foreign === 0, 'وجهة الروابط', 'بعض الروابط لا تحتوي على اسم SHEIN. تأكد أنها روابط إحالة صحيحة.']
    ];
  };

  const renderPublish = () => {
    $('#ready').innerHTML = checks().map(([ok, title, help]) => `
      <li class="${ok ? 'ok' : 'bad'}">${icon(ok ? 'circle-check' : 'circle-alert')}<span>${title}${ok ? '' : `<small>${esc(help)}</small>`}</span></li>`).join('');
    $('#og').value = ogTags();
    const link = githubEditUrl();
    $('#gh-link').hidden = !link;
    if (link) {
      $('#gh-link').href = link;
      $('#gh-help').textContent = 'افتح الملف من الزر، ثم حدد المحتوى القديم كله والصق الجديد مكانه.';
    }
  };

  /* -------------------------------------------------------------- الاستيراد */

  $('#import-file').addEventListener('change', async (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    const before = data;
    try {
      data = normalizeData(JSON.parse(await file.text()));
    } catch (error) {
      toast(error instanceof SyntaxError ? 'الملف ليس بصيغة JSON صحيحة.' : error.message);
      return;
    }
    commit();
    renderAll();
    $('#load-note').hidden = true;
    toast(`استوردنا ${plural(data.products.length, ['منتجاً واحداً', 'منتجين', 'منتجات', 'منتجاً'])}`, {
      label: 'تراجع',
      onClick: () => { data = before; commit(); renderAll(); }
    });
  });

  /* ---------------------------------------------------------------- الأحداث */

  const COMMANDS = {
    new: () => openEditor(null),
    edit: (el) => openEditor(el.dataset.id),
    'cancel-edit': closeEditor,
    import: () => $('#import-file').click(),
    duplicate: (el) => {
      const index = data.products.findIndex((p) => p.id === el.dataset.id);
      const copy = normalizeProduct({ ...data.products[index], id: undefined, name: `${data.products[index].name} (نسخة)`, createdAt: undefined });
      data.products.splice(index, 0, copy);
      commit();
      renderAll();
      openEditor(copy.id);
    },
    delete: (el) => {
      const index = data.products.findIndex((p) => p.id === el.dataset.id);
      const [removed] = data.products.splice(index, 1);
      commit();
      renderAll();
      toast('حُذف المنتج من المسودة', {
        label: 'تراجع',
        onClick: () => { data.products.splice(index, 0, removed); commit(); renderAll(); }
      });
    },
    'copy-json': async () => {
      toast(await copyText(toJSON()) ? 'نُسخ محتوى products.json' : 'تعذّر النسخ. استخدم زر التحميل.');
    },
    'copy-og': async () => {
      toast(await copyText($('#og').value) ? 'نُسخت الوسوم' : 'تعذّر النسخ. حدد النص وانسخه يدوياً.');
    },
    download: () => {
      const url = URL.createObjectURL(new Blob([toJSON()], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'products.json';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    },
    'discard-draft': () => {
      const before = data;
      data = JSON.parse(published);
      commit();
      renderAll();
      $('#draft-note').hidden = true;
      toast('عدنا إلى النسخة المنشورة', {
        label: 'تراجع',
        onClick: () => { data = before; commit(); renderAll(); }
      });
    }
  };

  document.addEventListener('click', (event) => {
    const command = event.target.closest('[data-do]');
    if (command) { COMMANDS[command.dataset.do](command); return; }
    const tab = event.target.closest('[data-tab]');
    if (!tab) return;
    $$('[data-tab]').forEach((el) => el.setAttribute('aria-pressed', String(el === tab)));
    $$('[data-panel]').forEach((el) => { el.hidden = el.dataset.panel !== tab.dataset.tab; });
    if (tab.dataset.tab === 'publish') renderPublish();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  /* ---------------------------------------------------------------- البداية */

  async function init() {
    field('category').innerHTML = Object.entries(CATEGORIES).map(([key, label]) => `<option value="${key}">${label}</option>`).join('');
    settingsForm.elements.currency.innerHTML = Object.entries(CURRENCIES).map(([key, cur]) => `<option value="${key}">${cur.label} (${cur.symbol})</option>`).join('');

    let loaded = false;
    try {
      data = await loadData();
      loaded = true;
    } catch (error) {
      console.error('تعذّر تحميل data/products.json', error);
    }
    published = loaded ? toJSON() : '';

    const draft = store.get(DRAFT_KEY);
    if (draft && draft !== published) {
      try {
        data = normalizeData(JSON.parse(draft));
        $('#draft-note').hidden = !loaded;
      } catch {
        store.remove(DRAFT_KEY);
      }
    }
    $('#load-note').hidden = loaded || Boolean(draft);
    renderAll();
  }

  showLock();
})();
