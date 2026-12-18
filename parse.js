/* Envelope Buddy: address parsing.
   Everything here runs on the user's own device. Nothing is sent anywhere. */
(function (root) {
  'use strict';

  const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR VI GU AS MP AA AE AP AB BC MB NB NL NS NT NU ON PE QC SK YT'.split(' ');
  const STATE_NAMES = {
    alabama:'AL',alaska:'AK',arizona:'AZ',arkansas:'AR',california:'CA',colorado:'CO',connecticut:'CT',delaware:'DE','district of columbia':'DC',florida:'FL',georgia:'GA',hawaii:'HI',idaho:'ID',illinois:'IL',indiana:'IN',iowa:'IA',kansas:'KS',kentucky:'KY',louisiana:'LA',maine:'ME',maryland:'MD',massachusetts:'MA',michigan:'MI',minnesota:'MN',mississippi:'MS',missouri:'MO',montana:'MT',nebraska:'NE',nevada:'NV','new hampshire':'NH','new jersey':'NJ','new mexico':'NM','new york':'NY','north carolina':'NC','north dakota':'ND',ohio:'OH',oklahoma:'OK',oregon:'OR',pennsylvania:'PA','rhode island':'RI','south carolina':'SC','south dakota':'SD',tennessee:'TN',texas:'TX',utah:'UT',vermont:'VT',virginia:'VA',washington:'WA','west virginia':'WV',wisconsin:'WI',wyoming:'WY','puerto rico':'PR',ontario:'ON',quebec:'QC','british columbia':'BC',alberta:'AB',manitoba:'MB',saskatchewan:'SK','nova scotia':'NS','new brunswick':'NB'
  };
  const COUNTRY_RE = /^(usa|u\.s\.a\.?|us|united states( of america)?|canada|united kingdom|uk|england|scotland|wales|ireland|australia|new zealand|germany|france|italy|spain|mexico|netherlands|belgium|switzerland|sweden|norway|denmark|japan|india|philippines|china|south africa)\.?$/i;
  const US_RE = /^(usa|u\.s\.a\.?|us|united states( of america)?)\.?$/i;
  const ZIP = '(\\d{5}(?:[- ]\\d{4})?|[A-Z]\\d[A-Z] ?\\d[A-Z]\\d)';
  const STATE_ALT = '([A-Za-z]{2}|' + Object.keys(STATE_NAMES).join('|') + ')';
  // "Springfield, IL 62704"  /  "Springfield IL 62704-1234"  /  "Toronto, ON M5V 2T6"
  const CSZ_RE = new RegExp('^([^,]+?)[,\\s]+' + STATE_ALT + '\\.?,?\\s+' + ZIP + '$', 'i');
  // UK style postcode on its own or at end of line
  const UKPC_RE = /\b([A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/i;
  const EMAIL_RE = /\S+@\S+\.\S+/;
  const PHONE_RE = /^(\(?\+?\d[\d\s().-]{6,}\d)$|^(tel|phone|cell|mobile|fax|home phone|work phone)\b/i;
  const LABEL_RE = /^(name|to|address|addr|street|mailing address|home address|city|recipient)\s*[:\-]\s*/i;
  const NOISE_RE = /^(page \d+( of \d+)?|address(es)? list|contacts?|mailing list|christmas card list|holiday card list|name|address|city|state|zip|phone|email)$/i;

  const clean = s => String(s == null ? '' : s).replace(/[\u00a0\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  const titleState = s => {
    const k = clean(s).toLowerCase().replace(/\.$/, '');
    if (STATE_NAMES[k]) return STATE_NAMES[k];
    return clean(s).replace(/\.$/, '');
  };

  function blank() {
    return { name: '', org: '', street1: '', street2: '', city: '', state: '', zip: '', country: '' };
  }

  function matchCSZ(line) {
    const m = clean(line).match(CSZ_RE);
    if (!m) return null;
    const st = titleState(m[2]);
    const isState = STATES.includes(st.toUpperCase()) || STATE_NAMES[m[2].toLowerCase()];
    if (!isState) return null;
    return { city: clean(m[1]).replace(/,$/, ''), state: st.toUpperCase(), zip: m[3].toUpperCase().replace(/(\d{5}) (\d{4})/, '$1-$2') };
  }

  function looksLikeStreet(s) {
    return /^\d+[a-z]?\s+\S/i.test(s) || /^(p\.?\s?o\.?\s*box|po box|box \d|rr \d|hc \d|apt|suite|ste|unit|#)/i.test(s) ||
      /\b(st|street|ave|avenue|rd|road|dr|drive|ln|lane|blvd|boulevard|ct|court|way|pl|place|cir|circle|pkwy|parkway|hwy|highway|ter|terrace|trl|trail)\.?\b/i.test(s);
  }

  /* Turn a few lines (one person's address) into fields. */
  function fromLines(raw) {
    let lines = raw.map(l => clean(l).replace(LABEL_RE, '')).filter(l => l && !EMAIL_RE.test(l) && !PHONE_RE.test(l));
    if (!lines.length) return null;
    // One line holding everything: "Jane Doe, 12 Oak St, Springfield, IL 62704"
    if (lines.length === 1 && lines[0].includes(',')) {
      const one = fromOneLine(lines[0]);
      if (one) return one;
    }
    const a = blank();
    if (lines.length > 1 && COUNTRY_RE.test(lines[lines.length - 1])) {
      a.country = lines.pop();
    }
    let cszIdx = -1;
    for (let i = lines.length - 1; i >= 1; i--) {
      const c = matchCSZ(lines[i]);
      if (c) { Object.assign(a, c); cszIdx = i; break; }
    }
    if (cszIdx === -1 && lines.length >= 3) {
      // Not a US/Canada style line. Use the last line as the town line as-is.
      const last = lines[lines.length - 1];
      const uk = last.match(UKPC_RE);
      if (uk) { a.zip = uk[1].toUpperCase(); a.city = clean(last.slice(0, uk.index)).replace(/,$/, ''); }
      else a.city = last;
      cszIdx = lines.length - 1;
    }
    if (cszIdx === -1) {
      // Two lines or fewer and no town line: name + street only (will be flagged).
      a.name = lines[0];
      a.street1 = lines[1] || '';
      return a;
    }
    const before = lines.slice(0, cszIdx);
    a.name = before.shift() || '';
    // An organization line (rare) is any non-street line between name and street.
    if (before.length >= 2 && !looksLikeStreet(before[0]) && looksLikeStreet(before[1])) a.org = before.shift();
    a.street1 = before.shift() || '';
    a.street2 = before.join(', ');
    // Name + street on the same line: "Jane Doe, 12 Oak St"
    if (!a.street1 && a.name.includes(',')) {
      const parts = a.name.split(',').map(clean);
      const si = parts.findIndex(looksLikeStreet);
      if (si > 0) { a.name = parts.slice(0, si).join(', '); a.street1 = parts.slice(si).join(', '); }
    }
    return a;
  }

  function fromOneLine(line) {
    const parts = line.split(/\s*[,;|]\s*/).map(clean).filter(Boolean);
    if (parts.length < 3) return null;
    const a = blank();
    if (COUNTRY_RE.test(parts[parts.length - 1])) a.country = parts.pop();
    // "Springfield, IL 62704" is split as [..., "Springfield", "IL 62704"]
    const last = parts[parts.length - 1];
    const sz = last.match(new RegExp('^' + STATE_ALT + '\\.?\\s+' + ZIP + '$', 'i'));
    let c = null;
    if (new RegExp('^' + ZIP + '$', 'i').test(last) && parts.length >= 4) {
      c = matchCSZ(parts[parts.length - 3] + ', ' + parts[parts.length - 2] + ' ' + last);
      if (c) parts.splice(parts.length - 3, 3);
    }
    if (!c && sz && parts.length >= 3) {
      c = matchCSZ(parts[parts.length - 2] + ', ' + last);
      if (c) parts.splice(parts.length - 2, 2);
    }
    if (!c) { c = matchCSZ(last); if (c) parts.pop(); }
    if (!c) return null;
    Object.assign(a, c);
    a.name = parts.shift() || '';
    a.street1 = parts.shift() || '';
    a.street2 = parts.join(', ');
    return a;
  }

  /* Split loose text (from a PDF, Word file, pasted text) into addresses. */
  function parseText(text) {
    const rawLines = String(text || '').replace(/\r/g, '').split('\n').map(l => clean(l));
    const blocks = [];
    let cur = [];
    const flush = () => { if (cur.length) blocks.push(cur); cur = []; };
    for (let i = 0; i < rawLines.length; i++) {
      const l = rawLines[i];
      if (!l) { flush(); continue; }
      if (NOISE_RE.test(l)) continue;
      // A full address on one line stands alone.
      if (l.includes(',') && !cur.length && fromOneLine(l) && (i + 1 >= rawLines.length || !matchCSZ(rawLines[i + 1]))) {
        blocks.push([l]);
        continue;
      }
      cur.push(l);
      // An address usually ends at its town line (plus maybe a country line).
      if (cur.length >= 2 && matchCSZ(l)) {
        if (i + 1 < rawLines.length && COUNTRY_RE.test(rawLines[i + 1])) { cur.push(rawLines[++i]); }
        flush();
      }
    }
    flush();
    const out = [];
    for (const b of blocks) {
      // A long block with several town lines inside it gets split further.
      const a = fromLines(b);
      if (a && a.name && (a.street1 || a.city)) out.push(a);
    }
    return out;
  }

  /* vCard (.vcf), as exported by iPhone, Mac, Google and Outlook. */
  function parseVCard(text) {
    const unfolded = String(text).replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
    const cards = unfolded.split(/BEGIN:VCARD/i).slice(1);
    const out = [];
    const un = s => (s || '').replace(/\\n/gi, ', ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
    for (const card of cards) {
      let fn = '', n = '', org = '';
      const adrs = [];
      for (const line of card.split('\n')) {
        const ci = line.indexOf(':');
        if (ci < 0) continue;
        const head = line.slice(0, ci);
        const val = line.slice(ci + 1).trim();
        const key = head.split(';')[0].replace(/^item\d+\./i, '').toUpperCase();
        if (key === 'FN') fn = un(val);
        else if (key === 'N') {
          const p = val.split(';').map(un);
          n = [p[3], p[1], p[2], p[0], p[4]].filter(Boolean).join(' ');
        } else if (key === 'ORG') org = un(val.split(';')[0]);
        else if (key === 'ADR') {
          const p = val.split(';').map(un);
          adrs.push({ home: /home/i.test(head), pref: /pref/i.test(head), p });
        }
      }
      if (!adrs.length) continue;
      const pick = adrs.find(x => x.home) || adrs.find(x => x.pref) || adrs[0];
      const p = pick.p;
      const a = blank();
      a.name = clean(fn || n || org);
      if (org && org !== a.name) a.org = clean(org);
      const street = [p[0] && 'PO Box ' + p[0].replace(/^p\.?o\.?\s*box\s*/i, ''), p[2]].filter(Boolean).join(', ');
      const sl = street.split(/,\s*/);
      a.street1 = clean(sl.shift() || '');
      a.street2 = clean([p[1], ...sl].filter(Boolean).join(', '));
      a.city = clean(p[3]); a.state = clean(titleState(p[4] || '')); a.zip = clean(p[5]); a.country = clean(p[6]);
      if (a.name && (a.street1 || a.city)) out.push(a);
    }
    return out;
  }

  /* Spreadsheet rows (CSV, Excel): first row with headers decides the columns. */
  const FIELD_RES = [
    ['first', /\b(first|given)\b/],
    ['last', /\b(last|surname|family)\b/],
    ['middle', /\bmiddle\b/],
    ['name', /^(full ?name|name|display ?name|contact|recipient|names?|mailing name|addressee)$/],
    ['org', /\b(company|organi[sz]ation)\b/],
    ['street2', /(address ?line ?2|^address 2$|street ?2|\bapt|suite|unit)\b/],
    ['zip', /\b(zip( ?code)?|postal( ?code)?|post ?code|postcode)\b/],
    ['city', /\b(city|town|locality)\b/],
    ['state', /\b(state|province|region)\b/],
    ['country', /\bcountry\b/],
    ['street', /\bstreet\b|\baddress ?line ?1\b|^address 1$|^addr$/],
    ['full', /\b(address|formatted|mailing)\b/]
  ];
  function headerField(h) {
    const s = clean(h).toLowerCase();
    if (!s) return null;
    if (/\b(e-?mail|phone|fax|url|web|birthday|notes?|label|type|po box)\b/.test(s)) return null;
    for (const [f, re] of FIELD_RES) {
      const m = s.match(re);
      if (m) return { f, prefix: clean(s.replace(re, '').replace(/[-_]+/g, ' ')).replace(/\b(home)\b/, '!home') };
    }
    return null;
  }

  function parseRows(rows) {
    rows = rows.map(r => (r || []).map(c => clean(c)));
    rows = rows.filter(r => r.some(Boolean));
    if (!rows.length) return [];
    let hi = -1, map = null;
    for (let i = 0; i < Math.min(rows.length, 5); i++) {
      const m = rows[i].map(headerField);
      const known = m.filter(Boolean);
      const hasAddr = known.some(x => ['street', 'city', 'zip', 'full'].includes(x.f));
      if (known.length >= 2 && hasAddr) { hi = i; map = m; break; }
    }
    if (hi < 0) {
      // No headers: treat every row as an address written across columns.
      const out = [];
      for (const r of rows) {
        const cells = r.filter(Boolean);
        const a = cells.length > 1 ? (fromOneLine(cells.join(', ')) || fromLines(cells)) : null;
        if (a && a.name && (a.street1 || a.city)) out.push(a);
      }
      return out.length ? out : parseText(rows.map(r => r.filter(Boolean).join('\n')).join('\n\n'));
    }
    // Group address columns by prefix ("Home", "Business", "Address 1 -" ...). Home first.
    const nameCols = {}, groups = {};
    map.forEach((m, ci) => {
      if (!m) return;
      if (['first', 'last', 'middle', 'name', 'org'].includes(m.f)) { if (!(m.f in nameCols)) nameCols[m.f] = ci; return; }
      const g = groups[m.prefix] = groups[m.prefix] || {};
      if (!(m.f in g)) g[m.f] = ci;
    });
    const order = Object.keys(groups).sort((x, y) => (y.includes('!home') - x.includes('!home')));
    const out = [];
    for (const r of rows.slice(hi + 1)) {
      const get = ci => (ci == null ? '' : r[ci] || '');
      const a = blank();
      a.name = get(nameCols.name) || [get(nameCols.first), get(nameCols.middle), get(nameCols.last)].filter(Boolean).join(' ');
      a.org = get(nameCols.org);
      if (!a.name) { a.name = a.org; a.org = ''; }
      for (const k of order) {
        const g = groups[k];
        if (get(g.street) || get(g.city) || get(g.full)) {
          if (get(g.street) || get(g.city)) {
            const st = get(g.street).split(/\n|,\s*(?=\S)/);
            a.street1 = clean(st.shift()); a.street2 = clean([...st, get(g.street2)].filter(Boolean).join(', '));
            a.city = get(g.city); a.state = titleState(get(g.state)); a.zip = get(g.zip); a.country = get(g.country);
          } else {
            const f = fromOneLine((a.name ? a.name + ', ' : '') + get(g.full).replace(/\n/g, ', ')) || fromLines([a.name, ...get(g.full).split(/\n/)]);
            if (f) { const nm = a.name || f.name; Object.assign(a, f); a.name = nm; }
          }
          break;
        }
      }
      if (/^\d{3,4}$/.test(a.zip) && /^[A-Z]{2}$/.test(a.state) && !/^(AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)$/.test(a.state)) a.zip = a.zip.padStart(5, '0'); // Excel drops leading zeros
      if (a.name && (a.street1 || a.city)) out.push(a);
    }
    return out;
  }

  /* Lines of text from a PDF page, read in reading order with column detection. */
  function pdfItemsToText(pages) {
    // pages: [{items:[{str,x,y,w,h}]}]. Returns two readings; caller keeps the better one.
    const byColumns = [], byRows = [];
    for (const pg of pages) {
      const items = pg.items.filter(it => clean(it.str));
      if (!items.length) continue;
      const hAvg = items.reduce((s, it) => s + (it.h || 10), 0) / items.length || 10;
      items.sort((a, b) => b.y - a.y || a.x - b.x);
      const lines = [];
      for (const it of items) {
        const L = lines.find(l => Math.abs(l.y - it.y) < hAvg * 0.45);
        if (L) L.items.push(it); else lines.push({ y: it.y, items: [it] });
      }
      lines.sort((a, b) => b.y - a.y);
      // Break each line into segments where there is a wide gap.
      const segs = [];
      for (const l of lines) {
        l.items.sort((a, b) => a.x - b.x);
        let s = null;
        for (const it of l.items) {
          if (s && it.x - s.end < hAvg * 2.2) { s.text += (it.x - s.end > hAvg * 0.15 && !s.text.endsWith(' ') ? ' ' : '') + it.str; s.end = it.x + (it.w || it.str.length * hAvg * 0.5); }
          else { s = { x: it.x, y: l.y, text: it.str, end: it.x + (it.w || it.str.length * hAvg * 0.5) }; segs.push(s); l.segs = (l.segs || []).concat([s]); }
        }
      }
      // Row reading: segments of each line joined with commas.
      let prevY = null;
      for (const l of lines) {
        if (prevY !== null && prevY - l.y > hAvg * 1.9) byRows.push('');
        byRows.push(l.segs.map(s => clean(s.text)).join(', '));
        prevY = l.y;
      }
      byRows.push('');
      // Column reading: cluster segments by left edge.
      const cols = [];
      for (const s of segs.slice().sort((a, b) => a.x - b.x)) {
        const c = cols.find(c => Math.abs(c.x - s.x) < hAvg * 3);
        if (c) c.segs.push(s); else cols.push({ x: s.x, segs: [s] });
      }
      cols.sort((a, b) => a.x - b.x);
      for (const c of cols) {
        c.segs.sort((a, b) => b.y - a.y);
        let py = null;
        for (const s of c.segs) {
          if (py !== null && py - s.y > hAvg * 1.9) byColumns.push('');
          byColumns.push(clean(s.text));
          py = s.y;
        }
        byColumns.push('');
      }
    }
    return { columns: byColumns.join('\n'), rows: byRows.join('\n'), plain: pages.map(p => p.items.map(i => i.str).join(' ')).join(' ') };
  }

  function bestOf(...lists) {
    const score = l => l.reduce((s, a) => s + (a.street1 ? 1 : 0) + (a.zip ? 1 : 0) + (a.city ? 0.5 : 0), 0);
    return lists.sort((a, b) => score(b) - score(a))[0] || [];
  }

  /* Helpers used by the app */
  function lastName(a) {
    const n = clean(a.name).replace(/\b(jr|sr|ii|iii|iv|md|phd|esq)\.?$/i, '').replace(/,$/, '').trim();
    if (/^the\s+\S+\s+family$/i.test(n)) return n.split(/\s+/)[1];
    const w = n.split(/\s+/);
    return (w[w.length - 1] || '').toLowerCase() === 'family' ? w[w.length - 2] || '' : w[w.length - 1] || '';
  }
  function dupKey(a) {
    const norm = s => clean(s).toLowerCase().replace(/[^a-z0-9]/g, '')
      .replace(/street$/, 'st').replace(/avenue$/, 'ave').replace(/road$/, 'rd').replace(/drive$/, 'dr').replace(/lane$/, 'ln');
    return norm(a.name) + '|' + norm(a.street1) + '|' + norm(a.zip).slice(0, 5);
  }
  function problems(a) {
    const p = [];
    if (!clean(a.name)) p.push('No name');
    if (!clean(a.street1)) p.push('No street');
    if (!clean(a.city)) p.push('No city');
    const us = !a.country || US_RE.test(a.country);
    if (us && !clean(a.zip)) p.push('No ZIP code');
    if (us && a.zip && !/^\d{5}(-\d{4})?$/.test(a.zip) && !/^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i.test(a.zip)) p.push('ZIP looks odd');
    return p;
  }
  function toLines(a, caps) {
    const tl = [clean(a.city), [clean(a.state), clean(a.zip)].filter(Boolean).join(' ')].filter(Boolean);
    const town = clean(a.city) && clean(a.state) ? tl.join(', ') : tl.join(' ');
    const showCountry = a.country && !US_RE.test(clean(a.country));
    const out = [a.name, a.org, a.street1, a.street2, town, showCountry ? a.country : ''].map(clean).filter(Boolean);
    return caps ? out.map(s => s.toUpperCase()) : out;
  }

  const api = { parseText, parseVCard, parseRows, pdfItemsToText, bestOf, fromLines, fromOneLine, matchCSZ, lastName, dupKey, problems, toLines, blank, clean };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EBParse = api;
})(this);
