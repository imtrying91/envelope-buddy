/* Envelope Buddy app. All work happens in this browser tab. No network calls are made with your data. */
(function () {
  'use strict';
  const P = window.EBParse;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MEM_KEY = 'envelopeBuddy.v1';

  /* Anonymous visit counter (GoatCounter). Off unless a code is set in config.js and the app is on a website.
     Sends only a page or event name such as "print-envelopes". Never names, addresses or file contents. */
  const GC = ((window.EB_CONFIG || {}).goatcounter || '').trim().toLowerCase();
  const counting = /^[a-z0-9-]+$/.test(GC) && /^https?:$/.test(location.protocol);
  function count(name, isEvent) {
    if (!counting) return;
    try {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = `https://${GC}.goatcounter.com/count?p=${encodeURIComponent(name)}${isEvent ? '&e=true' : ''}` +
        `${navigator.webdriver ? '&b=153' : ''}&rnd=${Math.random().toString(36).slice(2)}`;
    } catch (e) { /* counting is optional */ }
  }

  const SIZES = [
    { id: '10', name: '#10', w: 9.5, h: 4.125, use: 'Letters and bills' },
    { id: '9', name: '#9', w: 8.875, h: 3.875, use: 'Reply envelopes' },
    { id: '6.75', name: '#6¾', w: 6.5, h: 3.625, use: 'Small letters' },
    { id: 'A2', name: 'A2', w: 5.75, h: 4.375, use: 'Thank-you notes' },
    { id: 'A6', name: 'A6', w: 6.5, h: 4.75, use: '4×6 cards and photos' },
    { id: 'A7', name: 'A7', w: 7.25, h: 5.25, use: '5×7 invitations and holiday cards' },
    { id: 'A9', name: 'A9', w: 8.75, h: 5.75, use: 'Large cards' },
    { id: '6x9', name: '6×9', w: 9, h: 6, use: 'Booklets' },
    { id: '9x12', name: '9×12', w: 12, h: 9, use: 'Big documents' },
    { id: 'DL', name: 'DL', w: 8.66, h: 4.33, use: 'International letters' },
    { id: 'C6', name: 'C6', w: 6.38, h: 4.49, use: 'International cards' },
    { id: 'C5', name: 'C5', w: 9.02, h: 6.38, use: 'International A5' },
    { id: 'custom', name: 'Other size', w: 0, h: 0, use: 'Type your own' }
  ];

  const DECOS = {
    none: '',
    heart: '<svg viewBox="0 0 60 60"><path d="M30 52 C8 36 4 22 12 14 C19 7 27 11 30 18 C33 11 41 7 48 14 C56 22 52 36 30 52Z" fill="#ff6b6b" stroke="#1d2b44" stroke-width="3.5" stroke-linejoin="round"/><path d="M16 20 Q18 15 23 15" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>',
    star: '<svg viewBox="0 0 60 60"><path d="M30 5 L37 22 L55 23 L41 35 L46 53 L30 43 L14 53 L19 35 L5 23 L23 22Z" fill="#ffd23f" stroke="#1d2b44" stroke-width="3.5" stroke-linejoin="round"/><circle cx="25" cy="30" r="2.5" fill="#1d2b44"/><circle cx="35" cy="30" r="2.5" fill="#1d2b44"/><path d="M25 36 Q30 41 35 36" stroke="#1d2b44" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>',
    flower: '<svg viewBox="0 0 60 60"><g fill="#ff9ecf" stroke="#1d2b44" stroke-width="3"><circle cx="30" cy="14" r="10"/><circle cx="45" cy="25" r="10"/><circle cx="40" cy="43" r="10"/><circle cx="20" cy="43" r="10"/><circle cx="15" cy="25" r="10"/></g><circle cx="30" cy="30" r="9" fill="#ffd23f" stroke="#1d2b44" stroke-width="3"/></svg>',
    tree: '<svg viewBox="0 0 60 60"><path d="M30 4 L46 26 H38 L50 42 H10 L22 26 H14Z" fill="#2bb673" stroke="#1d2b44" stroke-width="3.5" stroke-linejoin="round"/><rect x="25" y="42" width="10" height="12" fill="#a0522d" stroke="#1d2b44" stroke-width="3"/><circle cx="24" cy="32" r="3" fill="#ff6b6b"/><circle cx="36" cy="22" r="3" fill="#ffd23f"/><circle cx="35" cy="37" r="3" fill="#2f7de1"/></svg>',
    snow: '<svg viewBox="0 0 60 60"><g stroke="#2f7de1" stroke-width="4" stroke-linecap="round"><path d="M30 6 V54 M9 18 L51 42 M9 42 L51 18"/><path d="M24 10 L30 16 L36 10 M24 50 L30 44 L36 50" fill="none"/></g><circle cx="30" cy="30" r="5" fill="#fff" stroke="#1d2b44" stroke-width="3"/></svg>',
    sun: '<svg viewBox="0 0 60 60"><g stroke="#1d2b44" stroke-width="3.5" stroke-linecap="round"><path d="M30 3 V11 M30 49 V57 M3 30 H11 M49 30 H57 M11 11 L16 16 M44 44 L49 49 M11 49 L16 44 M44 16 L49 11"/></g><circle cx="30" cy="30" r="14" fill="#ffd23f" stroke="#1d2b44" stroke-width="3.5"/><path d="M24 33 Q30 39 36 33" stroke="#1d2b44" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="25" cy="27" r="2" fill="#1d2b44"/><circle cx="35" cy="27" r="2" fill="#1d2b44"/></svg>'
  };
  const DECO_NAMES = { none: 'None', heart: 'Heart', star: 'Star', flower: 'Flower', tree: 'Holiday tree', snow: 'Snowflake', sun: 'Sunshine' };

  const STEPS = [
    { n: 1, label: 'Envelope', icon: 'i-env' },
    { n: 2, label: 'Return address', icon: 'i-home' },
    { n: 3, label: 'Add addresses', icon: 'i-people' },
    { n: 4, label: 'Check and choose', icon: 'i-check' },
    { n: 5, label: 'Print', icon: 'i-print' }
  ];

  const fresh = () => ({
    step: 1, kind: 'envelope', size: '10', cw: 9.5, ch: 4.125, font: 'friendly', caps: false, deco: 'none',
    useReturn: true, ret: P.blank(), list: [], batches: [], remember: false, ts: 1, labelSkip: 0, nextId: 1
  });
  let S = fresh();
  let previewIdx = 0;
  let undo = null;

  /* ---------- Memory (only if the person asks for it) ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(MEM_KEY);
      if (raw) { S = Object.assign(fresh(), JSON.parse(raw), { remember: true }); S.step = Math.min(S.step || 1, 5); }
    } catch (e) { /* storage unavailable: start fresh */ }
  }
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      try {
        if (S.remember) localStorage.setItem(MEM_KEY, JSON.stringify(S));
        else localStorage.removeItem(MEM_KEY);
      } catch (e) { /* ignore */ }
    }, 250);
  }

  /* ---------- Small helpers ---------- */
  function toast(msg, action, fn) {
    const t = $('toast');
    t.innerHTML = '<span></span>';
    t.firstChild.textContent = msg;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = action;
      b.onclick = () => { t.hidden = true; fn(); };
      t.appendChild(b);
    }
    t.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { t.hidden = true; }, action ? 9000 : 4500);
  }
  function ask(title, text, yes) {
    return new Promise(res => {
      const d = $('askDlg');
      $('askTitle').textContent = title; $('askText').textContent = text; $('askYes').textContent = yes;
      const done = v => { d.close(); res(v); };
      $('askYes').onclick = () => done(true);
      $('askNo').onclick = () => done(false);
      d.oncancel = () => res(false);
      d.showModal();
    });
  }
  function size() {
    if (S.size === 'custom') return { w: Math.max(3, +S.cw || 9.5), h: Math.max(2, +S.ch || 4.125), name: 'Custom' };
    return SIZES.find(s => s.id === S.size) || SIZES[0];
  }
  const selected = () => S.list.filter(a => a.on);
  function retLines() {
    if (!S.useReturn) return [];
    const r = S.ret;
    if (!P.clean(r.name) && !P.clean(r.street1)) return [];
    return P.toLines(r, S.caps);
  }

  /* ---------- Step navigation ---------- */
  function renderNav() {
    $('stepNav').innerHTML = STEPS.map(s =>
      `<li><button type="button" data-go="${s.n}" ${S.step === s.n ? 'aria-current="step"' : ''} class="${s.n < S.step ? 'done' : ''}">
        <span class="num">${s.n < S.step ? '✓' : s.n}</span><svg aria-hidden="true"><use href="#${s.icon}"/></svg><span class="lbl">${s.label}</span></button></li>`).join('');
    document.querySelectorAll('.step').forEach(sec => { sec.hidden = +sec.dataset.step !== S.step; });
    $('back').disabled = S.step === 1;
    $('back').style.visibility = S.step === 1 ? 'hidden' : 'visible';
    $('next').hidden = S.step === 5;
    $('stepOf').textContent = `Step ${S.step} of 5`;
    const n = selected().length;
    $('next').textContent = S.step === 4 ? (n ? `Next: print ${n}` : 'Next') : 'Next';
  }
  function go(n) {
    S.step = Math.max(1, Math.min(5, n));
    $('toast').hidden = true;
    renderNav(); renderStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const h = document.querySelector(`.step[data-step="${S.step}"] h2`);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    save();
  }
  function renderStep() {
    if (S.step === 1) { renderSizes(); renderPreview($('preview1'), demoAddress()); }
    if (S.step === 2) renderPreview($('preview2'), demoAddress());
    if (S.step === 3) renderBatches();
    if (S.step === 4) renderList();
    if (S.step === 5) renderPrintStep();
  }

  /* ---------- Step 1 ---------- */
  function renderSizes() {
    const maxW = 13;
    $('sizeGrid').innerHTML = SIZES.map(s => {
      const w = s.w || 8, h = s.h || 5;
      const pct = Math.round(w / maxW * 100), hgt = (h / w) * pct;
      return `<button type="button" class="size" data-size="${s.id}" aria-pressed="${S.size === s.id}">
        <span class="shape"><i style="width:${pct}%;height:${Math.min(4, (hgt / 100) * 11.5)}rem;${s.id === 'custom' ? 'border-style:dashed' : ''}"></i></span>
        <b>${esc(s.name)}</b><span>${s.w ? `${fmt(s.w)} × ${fmt(s.h)} in` : 'Any size'}</span><span>${esc(s.use)}</span></button>`;
    }).join('');
    $('sizeGrid').hidden = S.kind === 'labels';
    $('customBox').hidden = S.kind === 'labels' || S.size !== 'custom';
    $('labelBox').hidden = S.kind !== 'labels';
    $('cw').value = S.cw; $('ch').value = S.ch; $('labelSkip').value = S.labelSkip;
    $('kindEnv').checked = S.kind === 'envelope'; $('kindLab').checked = S.kind === 'labels';
    document.querySelectorAll('input[name=font]').forEach(i => { i.checked = i.value === S.font; });
    $('caps').checked = S.caps;
    $('decoPick').innerHTML = Object.keys(DECOS).map(k =>
      `<button type="button" data-deco="${k}" aria-pressed="${S.deco === k}" aria-label="${DECO_NAMES[k]}" title="${DECO_NAMES[k]}">${DECOS[k] || 'None'}</button>`).join('');
  }
  const fmt = n => String(+(+n).toFixed(3)).replace(/\.125$/, '⅛').replace(/\.25$/, '¼').replace(/\.375$/, '⅜').replace(/\.5$/, '½').replace(/\.625$/, '⅝').replace(/\.75$/, '¾').replace(/\.875$/, '⅞');

  /* ---------- Envelope drawing ---------- */
  function demoAddress() {
    return selected()[0] || { name: 'Grandma Rose Miller', street1: '42 Sunny Lane', city: 'Springfield', state: 'IL', zip: '62704' };
  }
  function envHTML(a, screen) {
    const z = size();
    const pt = Math.max(11, Math.min(15, z.h * 2.7));
    const rpt = Math.max(8.5, Math.min(10.5, pt * 0.72));
    const lines = P.toLines(a, S.caps).map(esc).join('<br>');
    const rl = retLines().map(esc).join('<br>');
    const deco = S.deco !== 'none' ? `<div class="deco" >${DECOS[S.deco]}</div>` : '';
    return `<div class="env f-${S.font}" style="width:${z.w}in;height:${z.h}in">
      ${rl ? `<div class="ret" style="font-size:${rpt}pt">${rl}</div>` : ''}
      ${screen ? '<div class="stamp">Stamp<br>here</div>' : ''}
      ${deco}
      <div class="to" style="font-size:${pt}pt"><div>${lines}</div></div></div>`;
  }
  function sheetHTML(addrs, skip, screen) {
    // Avery 5160 / 8160: 3 columns × 10 rows, 2⅝" × 1" labels.
    const pages = [];
    const all = Array(skip).fill(null).concat(addrs);
    for (let p = 0; p < all.length || p === 0; p += 30) {
      const cells = all.slice(p, p + 30).map((a, i) => {
        if (!a) return '';
        const col = i % 3, row = Math.floor(i / 3);
        const left = 0.1875 + col * (2.625 + 0.125), top = 0.5 + row * 1;
        return `<div class="label f-${S.font}" style="left:${left}in;top:${top}in"><div>${P.toLines(a, S.caps).map(esc).join('<br>')}</div></div>`;
      }).join('');
      pages.push(`<div class="sheet">${cells}${screen && !cells ? '<div class="label" style="left:.1875in;top:.5in">Labels appear here</div>' : ''}</div>`);
      if (!screen && p + 30 >= all.length) break;
      if (screen) break;
    }
    return pages.join('');
  }
  function renderPreview(box, a) {
    const html = S.kind === 'labels' ? sheetHTML(S.step === 5 ? selected() : [a], S.step === 5 ? +S.labelSkip || 0 : 0, true) : envHTML(a, true);
    box.innerHTML = `<div class="scaler">${html}</div>`;
    fitPreview(box);
  }
  function fitPreview(box) {
    const sc = box.querySelector('.scaler');
    if (!sc) return;
    const inner = sc.firstElementChild;
    sc.style.transform = 'none';
    const avail = box.clientWidth - 40;
    const w = inner.offsetWidth, h = inner.offsetHeight;
    const k = Math.min(1.25, avail / w, S.kind === 'labels' ? 560 / h : 9);
    sc.style.transform = `scale(${k})`;
    sc.style.width = w * k + 'px';
    sc.style.height = h * k + 'px';
  }
  const PREVIEWS = ['preview1', 'preview2', 'preview5'];
  const ro = new ResizeObserver(() => PREVIEWS.forEach(id => fitPreview($(id))));
  PREVIEWS.forEach(id => ro.observe($(id)));
  const refresh1 = () => { if (S.step === 1) renderPreview($('preview1'), demoAddress()); };

  /* ---------- Step 3: bringing addresses in ---------- */
  function addAddresses(list, label) {
    const before = new Set(S.list.map(P.dupKey));
    let added = 0, dup = 0;
    const id = 'b' + Date.now();
    for (const a of list) {
      const k = P.dupKey(a);
      if (before.has(k)) { dup++; continue; }
      before.add(k);
      S.list.push(Object.assign(P.blank(), a, { id: S.nextId++, on: true, batch: id }));
      added++;
    }
    S.batches.push({ id, label, added, dup, found: list.length });
    renderBatches(); renderNav(); save();
    if (!list.length) toast(`Hmm, I couldn't find any addresses in ${label}.`);
    else toast(`Added ${added} address${added === 1 ? '' : 'es'} from ${label}${dup ? ` (${dup} already on your list)` : ''}.`, 'Check them', () => go(4));
  }
  function renderBatches() {
    $('batches').innerHTML = S.batches.slice().reverse().map(b => `<div class="batch">
      <span class="ok ${b.added ? '' : 'bad'}" aria-hidden="true">${b.added ? '✓' : '!'}</span>
      <span class="grow">${esc(b.label)}: ${b.added ? `${b.added} address${b.added === 1 ? '' : 'es'} added` : b.error ? esc(b.error) : 'no new addresses found'}${b.dup ? `, ${b.dup} already on the list` : ''}</span>
      ${b.added ? `<button type="button" class="btn" data-unbatch="${b.id}">Remove these</button>` : ''}</div>`).join('') +
      (S.list.length ? `<p class="count">You have ${S.list.length} address${S.list.length === 1 ? '' : 'es'} so far. Tap Next when you're done adding.</p>` : '');
  }
  function fail(label, msg) {
    S.batches.push({ id: 'b' + Date.now(), label, added: 0, dup: 0, error: msg });
    renderBatches();
    toast(msg);
  }

  const loaded = {};
  function need(src) {
    if (!loaded[src]) loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src));
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  const readText = f => f.text ? f.text() : new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = j; fr.readAsText(f); });
  const readBuf = f => f.arrayBuffer ? f.arrayBuffer() : new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = j; fr.readAsArrayBuffer(f); });

  async function readPDF(file) {
    await need('vendor/pdf.min.js');
    const lib = window.pdfjsLib;
    lib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    const doc = await lib.getDocument({ data: new Uint8Array(await readBuf(file)), isEvalSupported: false }).promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i);
      const tc = await pg.getTextContent();
      pages.push({ items: tc.items.filter(it => 'str' in it).map(it => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || it.height || 10 })) });
    }
    await doc.destroy();
    const t = P.pdfItemsToText(pages);
    if (!P.clean(t.plain)) throw new Error('This PDF looks like a scanned picture, so there is no text I can read. Try the original Word or Excel file instead.');
    return P.bestOf(P.parseText(t.columns), P.parseText(t.rows));
  }
  async function readDocx(file) {
    await need('vendor/mammoth.browser.min.js');
    const r = await window.mammoth.convertToHtml({ arrayBuffer: await readBuf(file) }, { ignoreEmptyParagraphs: false });
    const doc = new DOMParser().parseFromString(r.value, 'text/html');
    const out = [];
    const walk = el => {
      for (const n of el.children) {
        if (n.tagName === 'TABLE') {
          // Tables are either label grids (one address per cell) or lists (one person per row).
          const rows = [...n.querySelectorAll('tr')].map(tr => [...tr.children].map(td => [...td.querySelectorAll('p')].map(p => p.innerText || p.textContent).join('\n') || td.textContent));
          const asRows = P.parseRows(rows.map(r => r.map(c => c.replace(/\n/g, ', '))));
          const cellText = rows.flat().map(c => c + '\n').join('\n');
          const asCells = P.parseText(cellText);
          tables.push(P.bestOf(asRows, asCells));
        } else if (n.tagName === 'P' || /^H\d$/.test(n.tagName)) {
          out.push(...(n.innerText || n.textContent || '').split(/\n/));
          if (!P.clean(n.textContent)) out.push('');
        } else if (n.tagName === 'UL' || n.tagName === 'OL') {
          for (const li of n.children) out.push(li.textContent);
        } else walk(n);
      }
    };
    const tables = [];
    // innerText needs layout; use <br> to newline conversion instead.
    doc.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
    walk(doc.body);
    return [].concat(P.parseText(out.join('\n')), ...tables);
  }
  async function readSheet(file) {
    await need('vendor/xlsx.full.min.js');
    const wb = window.XLSX.read(await readBuf(file), { type: 'array', raw: false });
    let all = [];
    for (const name of wb.SheetNames) {
      const rows = window.XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '' });
      all = all.concat(P.parseRows(rows));
    }
    return all;
  }
  function rtfToText(rtf) {
    return rtf.replace(/\\par[d]?/g, '\n').replace(/\\line/g, '\n').replace(/\{\\\*[^{}]*\}/g, '').replace(/\\'[0-9a-f]{2}/gi, '').replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '');
  }

  async function handleFiles(files) {
    for (const f of files) {
      const name = f.name || 'file';
      const ext = (name.split('.').pop() || '').toLowerCase();
      toast(`Reading ${name}…`);
      try {
        let list;
        if (ext === 'pdf') list = await readPDF(f);
        else if (ext === 'docx') list = await readDocx(f);
        else if (['xlsx', 'xls', 'ods', 'csv', 'tsv'].includes(ext)) list = await readSheet(f);
        else if (ext === 'vcf' || ext === 'vcard') list = P.parseVCard(await readText(f));
        else if (ext === 'rtf') list = P.parseText(rtfToText(await readText(f)));
        else if (ext === 'doc') throw new Error('Old Word files (.doc) can\'t be read here. Open it in Word, choose Save As, and pick "Word Document (.docx)" or PDF.');
        else if (['pages', 'numbers'].includes(ext)) throw new Error('Apple Pages and Numbers files can\'t be read here. In Pages or Numbers choose File, then Export To, then PDF or Excel.');
        else if (/^(jpe?g|png|heic|gif|webp)$/.test(ext)) throw new Error('Pictures of lists can\'t be read yet. Please use a PDF, Word, Excel or text file.');
        else {
          const t = await readText(f);
          list = /BEGIN:VCARD/i.test(t) ? P.parseVCard(t) : P.parseText(t);
        }
        addAddresses(list, name);
        count('import-' + (/^[a-z0-9]{1,6}$/.test(ext) ? ext : 'other'), true);
      } catch (e) {
        fail(name, e && e.message && !/^Could not load/.test(e.message) ? e.message : `Sorry, I couldn't read ${name}.`);
      }
    }
  }

  const canPick = () => 'contacts' in navigator && 'select' in navigator.contacts && window.isSecureContext;
  async function pickContacts() {
    if (!canPick()) { showContactHelp(); return; }
    try {
      const props = await navigator.contacts.getProperties();
      if (!props.includes('address')) { showContactHelp(); return; }
      const picked = await navigator.contacts.select(['name', 'address'], { multiple: true });
      const list = [];
      for (const c of picked) {
        for (const ad of (c.address || []).slice(0, 1)) {
          const a = P.blank();
          a.name = (c.name && c.name[0]) || '';
          const lines = ad.addressLine || [];
          a.street1 = lines[0] || ''; a.street2 = lines.slice(1).join(', ');
          a.city = ad.city || ''; a.state = ad.region || ''; a.zip = ad.postalCode || ''; a.country = ad.country && !/^us$/i.test(ad.country) ? ad.country : '';
          if (a.name && (a.street1 || a.city)) list.push(a);
        }
      }
      addAddresses(list, 'your contacts');
      count('import-contacts', true);
    } catch (e) {
      showContactHelp();
    }
  }
  function platform() {
    const u = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iphone';
    if (/Android/.test(u)) return 'android';
    if (/Mac/.test(u)) return 'mac';
    return 'windows';
  }
  const HELP = {
    iphone: ['iPhone or iPad', [
      'Open the <b>Contacts</b> app.',
      'Tap <b>Lists</b> in the top left corner.',
      'Touch and hold <b>All Contacts</b> (or a smaller list, like "Christmas Cards").',
      'Tap <b>Export</b>, then <b>Save to Files</b>, and save it.',
      'Come back here, tap <b>Open a file</b>, and choose the file you saved.']],
    mac: ['Mac', [
      'Open the <b>Contacts</b> app.',
      'Click <b>All Contacts</b> on the left (or a smaller list).',
      'Choose <b>File</b>, then <b>Export</b>, then <b>Export vCard</b>. Save it to your Desktop.',
      'Come back here, click <b>Open a file</b>, and choose that file.']],
    windows: ['Windows / Outlook', [
      'In <b>Outlook</b>: choose <b>File</b>, then <b>Open &amp; Export</b>, then <b>Import/Export</b>.',
      'Pick <b>Export to a file</b>, then <b>Comma Separated Values</b>, then <b>Contacts</b>. Save it.',
      'Using Gmail instead? Go to contacts.google.com, click <b>Export</b>, and choose <b>vCard</b>.',
      'Come back here, click <b>Open a file</b>, and choose that file.']],
    android: ['Android', [
      'If the <b>From my contacts</b> button didn\'t open your contacts, open the <b>Contacts</b> app.',
      'Tap <b>Fix &amp; manage</b> (or the menu), then <b>Export to file</b>, and save it.',
      'Come back here, tap <b>Open a file</b>, and choose that file.']]
  };
  function showContactHelp(which) {
    which = which || platform();
    const box = $('contactHelp');
    box.hidden = false;
    $('pasteBox').hidden = true;
    box.innerHTML = `<h3>Getting your contacts</h3>
      <p>This device doesn't let apps peek into your contacts directly, which keeps them safe. It only takes a minute to save them to a file instead:</p>
      <div class="tabs">${Object.keys(HELP).map(k => `<button type="button" class="btn" data-help="${k}" aria-pressed="${k === which}">${HELP[k][0]}</button>`).join('')}</div>
      <ol>${HELP[which][1].map(s => `<li>${s}</li>`).join('')}</ol>
      <div class="btns"><button type="button" class="btn primary" id="helpOpen">Open a file</button></div>`;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------- Step 4: review ---------- */
  function sortedList() {
    const q = P.clean($('search').value).toLowerCase();
    let l = S.list.slice();
    const sort = $('sort').value;
    const cmp = (x, y) => x.localeCompare(y, undefined, { sensitivity: 'base' });
    if (sort === 'last') l.sort((a, b) => cmp(P.lastName(a), P.lastName(b)) || cmp(a.name, b.name));
    if (sort === 'first') l.sort((a, b) => cmp(a.name, b.name));
    if (sort === 'zip') l.sort((a, b) => cmp(a.zip, b.zip));
    if (q) l = l.filter(a => Object.values(a).join(' ').toLowerCase().includes(q));
    return l;
  }
  function dupGroups() {
    const m = {};
    for (const a of S.list) (m[P.dupKey(a)] = m[P.dupKey(a)] || []).push(a.id);
    // Also catch "same street + same ZIP" with different spelling of the name.
    const m2 = {};
    for (const a of S.list) { const k = P.clean(a.street1).toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + (a.zip || '').slice(0, 5); if (a.street1) (m2[k] = m2[k] || []).push(a.id); }
    const dups = new Set();
    Object.values(m).concat(Object.values(m2)).forEach(g => { if (g.length > 1) g.forEach(id => dups.add(id)); });
    return dups;
  }
  function renderList() {
    const l = sortedList();
    const dups = dupGroups();
    $('emptyList').hidden = S.list.length > 0;
    $('list').innerHTML = l.map(a => {
      const pr = P.problems(a);
      const lines = P.toLines(a, false);
      return `<li class="card ${a.on ? 'on' : ''}">
        <input type="checkbox" class="tick" id="t${a.id}" data-tick="${a.id}" ${a.on ? 'checked' : ''} aria-label="Print an envelope for ${esc(a.name)}">
        <div class="body"><label class="nm" for="t${a.id}">${esc(a.name || '(no name)')}</label>
          <span class="ad">${lines.slice(1).map(esc).join('\n')}</span>
          <div class="flags">${pr.map(p => `<span class="flag">${esc(p)}</span>`).join('')}${dups.has(a.id) ? '<span class="flag dup">Maybe a duplicate</span>' : ''}</div></div>
        <div class="acts"><button type="button" class="btn" data-edit="${a.id}">Fix</button><button type="button" class="btn" data-del="${a.id}">Delete</button></div></li>`;
    }).join('');
    const n = selected().length;
    $('countLine').textContent = S.list.length ? `${n} of ${S.list.length} ticked for printing${$('search').value ? ` (showing ${l.length})` : ''}` : '';
    $('dupBtn').hidden = !dups.size;
    $('dupBtn').textContent = `Show possible duplicates (${dups.size})`;
    const bad = S.list.filter(a => a.on && P.problems(a).length).length;
    $('bubble4').textContent = bad
      ? `Tick the people who should get an envelope. ${bad} ticked address${bad === 1 ? ' looks' : 'es look'} incomplete. They're marked in red. Tap Fix to sort them out.`
      : 'Tick the people who should get an envelope. Tap Fix to change anything. Everything looks good so far!';
    renderNav();
  }
  let editing = null;
  function openEdit(a) {
    editing = a;
    $('editTitle').textContent = a.id ? 'Fix this address' : 'Add a person';
    for (const k of ['name', 'org', 'street1', 'street2', 'city', 'state', 'zip', 'country']) $('e_' + k).value = a[k] || '';
    $('editDlg').showModal();
    $('e_name').focus();
  }

  /* ---------- Step 5: print ---------- */
  function renderPrintStep() {
    const sel = selected();
    const n = sel.length;
    previewIdx = Math.min(previewIdx, Math.max(0, n - 1));
    const lab = S.kind === 'labels';
    if (lab) renderPreview($('preview5'), null);
    else renderPreview($('preview5'), sel[previewIdx] || demoAddress());
    $('pageNo').textContent = n && !lab ? `${previewIdx + 1} of ${n}` : '';
    $('prevEnv').hidden = $('nextEnv').hidden = lab || n < 2;
    const sheets = Math.ceil((n + (+S.labelSkip || 0)) / 30);
    $('printAllText').textContent = !n ? 'Nothing ticked yet' : lab ? `Print ${n} label${n === 1 ? '' : 's'} (${sheets} sheet${sheets === 1 ? '' : 's'})` : `Print ${n} envelope${n === 1 ? '' : 's'}`;
    $('printAll').disabled = !n;
    const z = size();
    const tipsEnv = [
      `In the print window, set <b>Paper size</b> to <b>${S.size === 'custom' ? `${fmt(z.w)} × ${fmt(z.h)} in` : esc(z.name) + ' Envelope'}</b>. If it's not listed, choose "Manage custom sizes" (Mac) or "Custom" and type ${fmt(z.w)} × ${fmt(z.h)} inches.`,
      'Set <b>Margins</b> to <b>None</b> (or Minimum), <b>Scale</b> to <b>100%</b>, and turn off <b>Headers and footers</b>.',
      'Put the envelope in the printer\'s envelope slot or rear tray. Most printers show a small envelope picture next to the tray that shows which way up it goes.',
      'Print one on plain paper first and hold it up to the light behind an envelope to check it lines up.'
    ];
    const tipsLab = [
      'Use Avery 5160 or 8160 labels (or any 30-per-sheet, 2⅝ × 1 inch labels) on US Letter paper.',
      'In the print window, set <b>Margins</b> to <b>None</b>, <b>Scale</b> to <b>100%</b>, and turn off <b>Headers and footers</b>.',
      'Print a test on plain paper first and hold it behind a label sheet to check it lines up.'
    ];
    $('tips').innerHTML = `<h3>Printing tips</h3><ol>${(lab ? tipsLab : tipsEnv).map(t => `<li>${t}</li>`).join('')}</ol>
      <p class="small">On iPhone or iPad, the print button opens the Share sheet; tap <b>Print</b> there and choose your printer.</p>`;
    $('bubble5').textContent = !n ? 'You haven\'t ticked anyone yet. Go back to Step 4 and tick who should get mail.'
      : lab ? 'Almost done! Try one sheet on plain paper first, then load your label sheets.'
        : 'Almost done! Try one on plain paper first, hold it against an envelope, and then print the real thing.';
  }
  function doPrint(test) {
    const sel = selected();
    if (!sel.length) return;
    count(test ? 'print-test' : S.kind === 'labels' ? 'print-labels' : 'print-envelopes', true);
    const z = size();
    const lab = S.kind === 'labels';
    const list = test ? sel.slice(0, lab ? 30 : 1) : sel;
    $('printArea').innerHTML = lab ? sheetHTML(list, +S.labelSkip || 0, false) : list.map(a => envHTML(a, false)).join('');
    $('pageStyle').textContent = lab ? '@page{size:8.5in 11in;margin:0}' : `@page{size:${z.w}in ${z.h}in;margin:0}`;
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => setTimeout(() => window.print(), 60));
  }

  /* ---------- Wiring ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('button,[data-go]');
    if (!t) return;
    const d = t.dataset;
    if (d.go) go(+d.go);
    else if (d.size) { S.size = d.size; renderSizes(); refresh1(); save(); if (d.size === 'custom') $('cw').focus(); }
    else if (d.deco) { S.deco = d.deco; renderSizes(); refresh1(); save(); }
    else if (d.ts) setTs(+d.ts);
    else if (d.help) showContactHelp(d.help);
    else if (d.unbatch) {
      const b = S.batches.find(x => x.id === d.unbatch);
      S.list = S.list.filter(a => a.batch !== d.unbatch);
      S.batches = S.batches.filter(x => x.id !== d.unbatch);
      renderBatches(); renderNav(); save();
      toast(`Removed the addresses from ${b ? b.label : 'that file'}.`);
    } else if (d.edit) openEdit(S.list.find(a => a.id === +d.edit));
    else if (d.del) {
      const i = S.list.findIndex(a => a.id === +d.del);
      const [gone] = S.list.splice(i, 1);
      undo = { a: gone, i };
      renderList(); save();
      toast(`Deleted ${gone.name || 'that address'}.`, 'Undo', () => { S.list.splice(undo.i, 0, undo.a); renderList(); save(); });
    } else if (t.id === 'helpOpen') $('fileIn').click();
  });
  function setTs(n) {
    S.ts = n;
    document.documentElement.classList.remove('ts2', 'ts3');
    if (n > 1) document.documentElement.classList.add('ts' + n);
    document.querySelectorAll('[data-ts]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.ts === n));
    save();
    setTimeout(() => PREVIEWS.forEach(id => fitPreview($(id))), 50);
  }
  $('next').onclick = () => go(S.step + 1);
  $('back').onclick = () => go(S.step - 1);

  document.querySelectorAll('input[name=kind]').forEach(i => i.onchange = () => { S.kind = i.value; renderSizes(); refresh1(); save(); });
  document.querySelectorAll('input[name=font]').forEach(i => i.onchange = () => { S.font = i.value; refresh1(); save(); });
  $('caps').onchange = e => { S.caps = e.target.checked; refresh1(); save(); };
  $('cw').oninput = e => { S.cw = e.target.value; refresh1(); save(); };
  $('ch').oninput = e => { S.ch = e.target.value; refresh1(); save(); };
  $('labelSkip').oninput = e => { S.labelSkip = Math.max(0, Math.min(29, parseInt(e.target.value, 10) || 0)); save(); };

  $('useReturn').onchange = e => { S.useReturn = e.target.checked; $('retForm').style.opacity = S.useReturn ? 1 : .5; renderPreview($('preview2'), demoAddress()); save(); };
  for (const k of ['name', 'street1', 'street2', 'city', 'state', 'zip', 'country']) {
    $('r_' + k).oninput = e => { S.ret[k] = e.target.value; renderPreview($('preview2'), demoAddress()); save(); };
  }
  $('retForm').onsubmit = e => e.preventDefault();

  $('btnContacts').onclick = pickContacts;
  $('btnFile').onclick = () => $('fileIn').click();
  $('fileIn').onchange = e => { handleFiles([...e.target.files]); e.target.value = ''; };
  $('btnPaste').onclick = () => { $('pasteBox').hidden = false; $('contactHelp').hidden = true; $('pasteText').focus(); };
  $('pasteCancel').onclick = () => { $('pasteBox').hidden = true; };
  $('pasteGo').onclick = () => {
    const t = $('pasteText').value;
    if (!P.clean(t)) return;
    addAddresses(P.parseText(t), 'your pasted list');
    $('pasteText').value = ''; $('pasteBox').hidden = true;
  };
  $('btnOne').onclick = () => openEdit(P.blank());
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => { if (S.step === 3 && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); drop.classList.add('over'); } }));
  ['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, () => drop.classList.remove('over')));
  document.addEventListener('drop', e => { if (S.step === 3 && e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); handleFiles([...e.dataTransfer.files]); } });

  $('search').oninput = renderList;
  $('sort').onchange = renderList;
  $('selAll').onclick = () => { const vis = new Set(sortedList().map(a => a.id)); S.list.forEach(a => { if (vis.has(a.id)) a.on = true; }); renderList(); save(); };
  $('selNone').onclick = () => { const vis = new Set(sortedList().map(a => a.id)); S.list.forEach(a => { if (vis.has(a.id)) a.on = false; }); renderList(); save(); };
  $('dupBtn').onclick = () => {
    const d = dupGroups();
    $('search').value = '';
    $('sort').value = 'last';
    renderList();
    const first = [...document.querySelectorAll('.flag.dup')][0];
    if (first) first.closest('.card').scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast(`${d.size} addresses might be duplicates. They're sorted by last name so pairs sit together. Untick or delete the extras.`);
  };
  $('list').addEventListener('change', e => {
    const id = e.target.dataset.tick;
    if (!id) return;
    const a = S.list.find(x => x.id === +id);
    a.on = e.target.checked;
    e.target.closest('.card').classList.toggle('on', a.on);
    const n = selected().length;
    $('countLine').textContent = `${n} of ${S.list.length} ticked for printing`;
    renderNav(); save();
  });

  $('editDlg').addEventListener('close', () => {
    if ($('editDlg').returnValue !== 'save' || !editing) { editing = null; return; }
    const a = editing;
    for (const k of ['name', 'org', 'street1', 'street2', 'city', 'state', 'zip', 'country']) a[k] = P.clean($('e_' + k).value);
    if (!a.id) {
      if (a.name || a.street1) { a.id = S.nextId++; a.on = true; a.batch = 'manual'; S.list.push(a); toast(`Added ${a.name || 'a new address'}.`); }
    }
    editing = null;
    $('editDlg').returnValue = '';
    if (S.step === 4) renderList(); else renderBatches();
    renderNav(); save();
  });

  $('prevEnv').onclick = () => { previewIdx = Math.max(0, previewIdx - 1); renderPrintStep(); };
  $('nextEnv').onclick = () => { previewIdx = Math.min(selected().length - 1, previewIdx + 1); renderPrintStep(); };
  const SKIP_KEY = 'envelopeBuddy.setupSkip';
  function setupThenPrint(test) {
    let skip = false;
    try { skip = sessionStorage.getItem(SKIP_KEY) === '1'; } catch (e) { /* ignore */ }
    if (skip) { doPrint(test); return; }
    const z = size();
    const lab = S.kind === 'labels';
    const paper = lab ? 'US Letter' : S.size === 'custom' ? `Custom: ${fmt(z.w)} × ${fmt(z.h)} in` : `Envelope ${z.name} (${fmt(z.w)} × ${fmt(z.h)} in)`;
    $('setupList').innerHTML = [
      `<b>Paper size:</b> ${esc(paper)}${lab ? '' : `. If it isn't in the list, pick "Custom" or "Manage custom sizes" and type ${fmt(z.w)} by ${fmt(z.h)} inches.`}`,
      '<b>Margins:</b> None',
      '<b>Scale:</b> 100% (or "Actual size")',
      '<b>Headers and footers:</b> off',
      test ? 'Load <b>plain paper</b> for this test.' : lab ? 'Load your <b>label sheets</b>.' : 'Load your <b>envelopes</b> in the envelope slot, the way the little picture on your printer shows.'
    ].map(x => `<li>${x}</li>`).join('');
    $('setupSkip').checked = false;
    $('setupGo').onclick = () => {
      try { if ($('setupSkip').checked) sessionStorage.setItem(SKIP_KEY, '1'); } catch (e) { /* ignore */ }
      $('setupDlg').close(); doPrint(test);
    };
    $('setupNo').onclick = () => $('setupDlg').close();
    $('setupDlg').showModal();
  }
  /* ---------- Export ---------- */
  const COLS = [['name', 'Name'], ['org', 'Company'], ['street1', 'Street'], ['street2', 'Street 2'], ['city', 'City'], ['state', 'State'], ['zip', 'ZIP'], ['country', 'Country']];
  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  async function exportList() {
    const which = document.querySelector('input[name=expWhich]:checked').value;
    const list = which === 'all' ? S.list : selected();
    if (!list.length) { toast('There are no addresses to save yet.'); return; }
    const fmt = $('expFmt').value;
    const base = 'addresses-' + new Date().toLocaleDateString('en-CA');
    const rows = list.map(a => COLS.map(([k]) => P.clean(a[k])));
    try {
      if (fmt === 'csv') {
        const q = v => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
        const csv = [COLS.map(c => c[1])].concat(rows).map(r => r.map(q).join(',')).join('\r\n');
        download(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }), base + '.csv');
      } else if (fmt === 'xlsx') {
        await need('vendor/xlsx.full.min.js');
        const X = window.XLSX;
        const ws = X.utils.aoa_to_sheet([COLS.map(c => c[1])].concat(rows));
        ws['!cols'] = COLS.map(([k]) => ({ wch: k === 'state' ? 7 : k === 'zip' ? 11 : 24 }));
        rows.forEach((r, i) => { const c = X.utils.encode_cell({ r: i + 1, c: 6 }); if (ws[c]) { ws[c].t = 's'; ws[c].z = '@'; } });
        const wb = X.utils.book_new();
        X.utils.book_append_sheet(wb, ws, 'Addresses');
        const out = X.write(wb, { bookType: 'xlsx', type: 'array' });
        download(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), base + '.xlsx');
      } else if (fmt === 'docx') {
        await need('vendor/docx.iife.js');
        const D = window.docx;
        const kids = [new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: [new D.TextRun('Address list')] })];
        for (const a of list) {
          P.toLines(a, false).forEach((l, i) => kids.push(new D.Paragraph({ children: [new D.TextRun({ text: l, bold: i === 0 })] })));
          kids.push(new D.Paragraph(''));
        }
        const doc = new D.Document({ styles: { default: { document: { run: { font: 'Calibri', size: 24 } } } }, sections: [{ children: kids }] });
        download(await D.Packer.toBlob(doc), base + '.docx');
      } else if (fmt === 'vcf') {
        const e = v => P.clean(v).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m);
        const cards = list.map(a => {
          const w = P.clean(a.name).split(' ');
          const last = w.length > 1 ? w.pop() : '';
          return ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + e(a.name), 'N:' + e(last) + ';' + e(w.join(' ')) + ';;;',
            a.org ? 'ORG:' + e(a.org) : '',
            'ADR;TYPE=HOME:;' + e(a.street2) + ';' + e(a.street1) + ';' + e(a.city) + ';' + e(a.state) + ';' + e(a.zip) + ';' + e(a.country),
            'END:VCARD'].filter(Boolean).join('\r\n');
        });
        download(new Blob([cards.join('\r\n') + '\r\n'], { type: 'text/vcard;charset=utf-8' }), base + '.vcf');
      } else {
        const txt = list.map(a => P.toLines(a, false).join('\n')).join('\n\n');
        download(new Blob([txt + '\n'], { type: 'text/plain;charset=utf-8' }), base + '.txt');
      }
      count('export-' + fmt, true);
      toast(`Saved ${list.length} address${list.length === 1 ? '' : 'es'}. Look in your Downloads folder.`);
    } catch (err) {
      toast('Sorry, that file couldn\'t be made. Please try another file type.');
    }
  }
  $('expGo').onclick = exportList;
  $('printAll').onclick = () => setupThenPrint(false);
  $('printTest').onclick = () => setupThenPrint(true);
  window.addEventListener('afterprint', () => { $('printArea').innerHTML = ''; });

  $('remember').onchange = e => {
    S.remember = e.target.checked;
    save();
    const counted = counting ? ' Only anonymous visit counts are kept.' : '';
    $('privacyText').textContent = S.remember
      ? 'Private: your addresses are saved only on this device and never uploaded. Use "Erase everything" at the bottom to remove them.' + counted
      : 'Private: your addresses stay on this device and are never uploaded or kept.' + counted;
    toast(S.remember ? 'OK! I\'ll remember your addresses on this device only.' : 'OK! I\'ll forget everything when you close this page.');
  };
  $('eraseAll').onclick = async () => {
    const yes = await ask('Erase everything?', 'This removes all addresses, your return address and your settings from this device. It can\'t be undone.', 'Yes, erase it all');
    if (!yes) return;
    try { localStorage.removeItem(MEM_KEY); } catch (e) { /* ignore */ }
    S = fresh();
    init();
    toast('All erased. Nothing is left on this device.');
  };

  function init() {
    for (const k of ['name', 'street1', 'street2', 'city', 'state', 'zip', 'country']) $('r_' + k).value = S.ret[k] || '';
    $('useReturn').checked = S.useReturn;
    $('retForm').style.opacity = S.useReturn ? 1 : .5;
    $('remember').checked = S.remember;
    $('remember').dispatchEvent(new Event('change'));
    $('toast').hidden = true;
    $('contactsNote').textContent = canPick() ? 'Pick people from your address book' : 'I\'ll show you how, step by step';
    setTs(S.ts || 1);
    renderNav(); renderStep();
  }

  const FB = ((window.EB_CONFIG || {}).feedbackUrl || '').trim();
  if (/^https:\/\//.test(FB)) {
    $('feedback').href = FB; $('feedback').hidden = false;
    $('feedback').onclick = () => count('feedback', true);
  }

  load();
  init();
  count('/', false);
  $('toast').hidden = true;

  // Lets the app be installed and work offline once it's hosted. The app files are cached; your addresses never are.
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
