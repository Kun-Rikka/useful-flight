(function (root) {
  'use strict';

  const storeKey = 'airfare-review-evidence-v1';
  const daysInMilliseconds = 86_400_000;
  const airlines = {
    '9C': ['春秋航空', 'Spring Airlines', 'https://www.ch.com/', 'https://news.springairlines.cn/news/2026-07-06-00-00.html', '春航'],
    IJ: ['春秋日本', 'Spring Japan', 'https://jp.ch.com/', 'https://en.springairlines.cn/pages/flights/IJ/int/chekedbaggage', '春秋航空日本', 'Spring Airlines Japan'],
    MU: ['中国东方航空', 'China Eastern Airlines', 'https://www.ceair.com/', 'https://global.ceair.com/global/static/Announcement/TravelTips/dsGeneralCondition/chinaEasternLuggageRules/', '东方航空', '东航', 'China Eastern'],
    HO: ['吉祥航空', 'Juneyao Airlines', 'https://www.juneyaoair.com/', 'https://www.juneyaoair.com/flight-readiness/baggage/baggage-free', 'Juneyao Air'],
    CA: ['中国国际航空', 'Air China', 'https://www.airchina.com.cn/', 'https://www.airchina.com.cn/zh-CN/content/travel_info/preparing/conditions/contact_us/baggage_transport/', '中国国航', '国航'],
    CZ: ['中国南方航空', 'China Southern Airlines', 'https://www.csair.com/', 'https://www.csair.com/sg/zh/tourguide/faq/free-baggage-allowance.shtml', '南方航空', '南航', 'China Southern'],
    MF: ['厦门航空', 'Xiamen Airlines', 'https://www.xiamenair.com/', 'https://www.xiamenair.com/zh-cn/brandnew_CN/travel-transport-condition.html', '厦航', 'XiamenAir'],
    SC: ['山东航空', 'Shandong Airlines', 'https://www.sda.cn/', '', '山航'],
    ZH: ['深圳航空', 'Shenzhen Airlines', 'https://www.shenzhenair.com/', '', '深航'],
    FM: ['上海航空', 'Shanghai Airlines', 'https://www.ceair.com/', '', '上航'],
    KE: ['大韩航空', 'Korean Air', 'https://www.koreanair.com/', 'https://www.koreanair.com/contents/plan-your-travel/baggage/checked-baggage/free-baggage?hl=zh-hk', 'Korean Airlines'],
    OZ: ['韩亚航空', 'Asiana Airlines', 'https://flyasiana.com/', 'https://flyasiana.com/C/US/EN/contents/free-baggage', 'Asiana'],
    '7C': ['济州航空', 'Jeju Air', 'https://www.jejuair.net/', 'https://www.jejuair.net/en/linkService/boardingProcessGuide/trustBaggage.do'],
    LJ: ['真航空', 'Jin Air', 'https://www.jinair.com/', '', 'JinAir'],
    TW: ['德威航空', 'Trinity Airways', 'https://www.twayair.com/', '', 'Tway Air', "T'way Air", 'T Way Air'],
    ZE: ['易斯达航空', 'Eastar Jet'],
    BX: ['釜山航空', 'Air Busan'],
    RS: ['首尔航空', 'Air Seoul'],
    MM: ['乐桃航空', 'Peach Aviation', 'https://www.flypeach.com/', 'https://cs.flypeach.com/hc/en-us/articles/4659210434846-I-would-like-to-know-about-the-fees-for-checked-baggage', 'Peach'],
    GK: ['捷星日本', 'Jetstar Japan', 'https://www.jetstar.com/', '', '捷星航空'],
    NH: ['全日空', 'All Nippon Airways', 'https://www.ana.co.jp/', 'https://www.ana.co.jp/en/jp/guide/boarding-procedures/baggage/international/checked-in/', '全日本空输', '全日本航空', 'ANA'],
    JL: ['日本航空', 'Japan Airlines', 'https://www.jal.co.jp/', 'https://www.jal.co.jp/jp/en/inter/baggage/checked/', '日航', 'JAL'],
    CX: ['国泰航空', 'Cathay Pacific', 'https://www.cathaypacific.com/', '', '国泰'],
    UO: ['香港快运', 'HK Express', 'https://www.hkexpress.com/', '', '香港快运航空', 'Hong Kong Express'],
    CI: ['中华航空', 'China Airlines', 'https://www.china-airlines.com/', 'https://www.china-airlines.com/cn/en/prepare-for-the-fly/information/baggage/checked-baggage', '华航'],
    BR: ['长荣航空', 'EVA Air', 'https://www.evaair.com/'],
    TR: ['酷航', 'Scoot', 'https://www.flyscoot.com/'],
    D7: ['亚洲航空长途', 'AirAsia X', 'https://www.airasia.com/'],
    FD: ['泰国亚洲航空', 'Thai AirAsia', 'https://www.airasia.com/', '', '泰国亚航'],
    '5J': ['宿务太平洋航空', 'Cebu Pacific', 'https://www.cebupacificair.com/']
  };

  const cities = {
    NKG: ['南京', 'Nanjing'], TAO: ['青岛', 'Qingdao'],
    SHA: ['上海', 'Shanghai', 'PVG'], BJS: ['北京', 'Beijing', 'PEK', 'PKX'],
    HFE: ['合肥', 'Hefei'], WUX: ['无锡', 'Wuxi'], HGH: ['杭州', 'Hangzhou'],
    NGB: ['宁波', 'Ningbo'], TNA: ['济南', 'Jinan'], DLC: ['大连', 'Dalian'],
    YNT: ['烟台', 'Yantai'], WEH: ['威海', 'Weihai'], TSN: ['天津', 'Tianjin'],
    WUH: ['武汉', 'Wuhan'], XMN: ['厦门', 'Xiamen'], FOC: ['福州', 'Fuzhou'],
    CAN: ['广州', 'Guangzhou'], SZX: ['深圳', 'Shenzhen'], HKG: ['香港', 'Hong Kong'],
    CTU: ['成都', 'Chengdu', 'TFU'], CKG: ['重庆', 'Chongqing'],
    SEL: ['首尔', 'Seoul', 'ICN', 'GMP'], PUS: ['釜山', 'Busan'], CJU: ['济州', 'Jeju'],
    TYO: ['东京', 'Tokyo', 'HND', 'NRT'], OSA: ['大阪', 'Osaka', 'KIX', 'ITM', 'UKB'],
    NGO: ['名古屋', 'Nagoya', 'NKM'], FUK: ['福冈', 'Fukuoka'], CTS: ['札幌', 'Sapporo'],
    TPE: ['台北', 'Taipei', 'TSA'], MFM: ['澳门', 'Macau'], OKA: ['冲绳', 'Okinawa', 'Naha'],
    BKK: ['曼谷', 'Bangkok', 'DMK'], SIN: ['新加坡', 'Singapore'], MNL: ['马尼拉', 'Manila']
  };

  function word(value) {
    if (typeof value === 'string') return value.normalize('NFKC').trim();
    return '';
  }

  function identity(value) {
    return word(value).toUpperCase().replace(/[\s.'’_-]/g, '');
  }

  function code(value) {
    if (value && typeof value === 'object') {
      return word(value.iata ?? value.iata_code ?? value.code ?? value.id ?? value.name);
    }
    return word(value);
  }

  function airlineCode(value) {
    const key = identity(value);
    if (Object.hasOwn(airlines, key)) return key;
    for (const [iata, details] of Object.entries(airlines)) {
      if ([details[0], details[1], ...details.slice(4)].some(alias => identity(alias) === key)) return iata;
    }
    return key;
  }

  function routeEnd(value) {
    const key = identity(value);
    if (!key) return { city: '', airport: '', zh: '', en: '' };
    for (const [city, [zh, en, ...aliases]] of Object.entries(cities)) {
      if ([city, zh, en, ...aliases].some(alias => identity(alias) === key)) {
        // Some metropolitan area codes also identify a specific airport (for example SHA).
        const airport = /^[A-Z]{3}$/.test(key) && !['BJS', 'SEL', 'TYO', 'OSA'].includes(key) ? key : '';
        return { city, airport, zh, en };
      }
    }
    return { city: key, airport: /^[A-Z]{3}$/.test(key) ? key : '', zh: value, en: value };
  }

  function cabinIdentity(value) {
    const key = identity(value);
    const aliases = { ECONOMY: '经济舱', PREMIUMECONOMY: '超级经济舱', BUSINESS: '商务舱', FIRST: '头等舱', 公务舱: '商务舱', 豪华经济舱: '超级经济舱' };
    return aliases[key] || key;
  }

  function scope(data = {}) {
    const airline = word(data.operatingAirline?.name ?? data.airline?.name ?? data.airline);
    let carrier = code(data.operatingCarrier || data.operatingAirline?.iata_code || data.carrier || data.airlineCode || data.airline?.iata_code) || airline;
    let flight = identity(data.operatingFlightNumber || data.flight || data.number || data.flightNumber || data.flight_number);
    if (!carrier && /^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(flight)) carrier = flight.slice(0, 2);
    const iata = airlineCode(carrier);
    if (iata.length === 2 && /^\d{1,4}[A-Z]?$/.test(flight)) flight = iata + flight;
    return {
      airline,
      carrier: iata,
      flight,
      from: code(data.from || data.origin || data.departure_airport),
      to: code(data.to || data.destination || data.arrival_airport),
      cabin: cabinIdentity(data.cabin || data.travel_class),
      aircraft: word(data.aircraft || data.airplane)
    };
  }

  function seed(input) {
    const fields = scope(input);
    const details = airlines[fields.carrier];
    return {
      ...fields,
      zh: details?.[0] || fields.airline || fields.carrier,
      en: details?.[1] || fields.airline || fields.carrier,
      origin: routeEnd(fields.from),
      destination: routeEnd(fields.to)
    };
  }

  function reviewQueries(input) {
    const item = seed(input);
    const routeZh = [item.origin.zh, item.destination.zh].filter(Boolean).join(' ');
    const routeEn = [item.from || item.origin.en, item.to || item.destination.en].filter(Boolean).join(' ');
    const routeTitle = [item.origin.en, item.destination.en].filter(Boolean).join(' ');
    const zh = [item.zh, item.flight, routeZh, item.cabin || '经济舱', item.aircraft, '乘坐体验 座椅 准点'].filter(Boolean).join(' ');
    const cabinEn = { 经济舱: 'economy', 超级经济舱: 'premium economy', 商务舱: 'business class', 头等舱: 'first class' };
    const en = [item.en, item.flight, routeEn, item.aircraft, cabinEn[item.cabin] || 'economy', 'seat trip report'].filter(Boolean).join(' ');
    const vertical = [item.en, routeEn || routeTitle, 'review'].filter(Boolean).join(' ');
    return [
      { label: '百度 · 中文乘坐体验', engine: 'baidu', query: zh },
      { label: '必应 · 航线与机型体验', engine: 'bing', query: en },
      { label: 'Flight-Report · 乘机报告', engine: 'bing', query: `site:flight-report.com ${vertical}` },
      { label: 'AirlineQuality · 旅客评论', engine: 'bing', query: `site:airlinequality.com ${vertical}` }
    ];
  }

  function searchUrl(engine, query) {
    const url = new URL(engine === 'baidu' ? 'https://www.baidu.com/s' : 'https://www.bing.com/search');
    url.searchParams.set(engine === 'baidu' ? 'wd' : 'q', query);
    return url.href;
  }

  function reviewLinks(input) {
    return reviewQueries(input).map(({ label, engine, query }) => ({ label, url: searchUrl(engine, query) }));
  }

  function airlineLinks(input) {
    const item = seed(input);
    if (!item.zh) return [];
    const details = airlines[item.carrier];
    const links = details?.[2] ? [{ label: `${item.zh}官网购票`, url: details[2] }] : [];
    links.push(details?.[3] ?
      { label: `${item.zh}行李规则`, url: details[3] } :
      { label: `查找${item.zh}行李规则`, url: searchUrl('bing', [details?.[2] && `site:${new URL(details[2]).hostname.replace(/^www\./, '')}`, item.zh, '官网 行李规定'].filter(Boolean).join(' ')) });
    return links;
  }

  function sourceUrl(input) {
    try {
      const url = new URL(word(input));
      return url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  function sourceKey(input) {
    const url = new URL(input);
    url.hash = '';
    for (const param of [...url.searchParams.keys()]) {
      if (param.startsWith('utm_') || ['gclid', 'fbclid', 'msclkid'].includes(param)) url.searchParams.delete(param);
    }
    url.searchParams.sort();
    return `${url.hostname.replace(/^www\./, '')}${url.pathname.replace(/\/$/, '')}${url.search}`;
  }

  function reviewDate(input) {
    const date = word(input);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
    const time = Date.parse(date);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date ? time : NaN;
  }

  function calendarDay(input) {
    const day = new Date(input);
    return Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
  }

  let memoryRecords = [];

  function list() {
    try {
      const saved = root.localStorage?.getItem(storeKey);
      if (saved) {
        const records = JSON.parse(saved);
        if (Array.isArray(records)) memoryRecords = records.filter(record => record && sourceUrl(record.source));
      }
    } catch {
      // The current page still works if the browser disables persistent storage.
    }
    return memoryRecords.map(record => ({ ...record }));
  }

  function write(records) {
    memoryRecords = records;
    try {
      root.localStorage?.setItem(storeKey, JSON.stringify(records));
    } catch {
      // Keep the records available until the current page is closed.
    }
  }

  function save(input) {
    const fields = scope(input);
    const rating = Number(input.rating);
    const count = Number(input.count);
    const date = word(input.date);
    const source = sourceUrl(input.source || input.url);
    if (!fields.carrier) throw new Error('请输入航司名称或代码。');
    if (Boolean(fields.from) !== Boolean(fields.to)) throw new Error('请同时填入出发地和目的地，或两项均留空。');
    if (!(rating >= 1 && rating <= 5)) throw new Error('评分须在 1 至 5 之间。');
    if (!Number.isInteger(count) || count < 1 || count > 10000) throw new Error('评价条数须为 1 至 10000 的整数。');
    if (!Number.isFinite(reviewDate(date)) || reviewDate(date) > calendarDay(new Date())) throw new Error('请填写有效且不晚于今天的评价日期。');
    if (!source) throw new Error('请输入以 https:// 开头的评价来源链接。');
    const records = list();
    const existing = records.find(record => record.carrier === fields.carrier && record.flight === fields.flight &&
      identity(record.from) === identity(fields.from) && identity(record.to) === identity(fields.to) &&
      record.cabin === fields.cabin && sourceKey(record.source) === sourceKey(source));
    const id = existing?.id || root.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const entry = { id, ...fields, rating, count, date, source, notes: word(input.notes).slice(0, 400) };
    write([entry, ...records.filter(record => record.id !== id)]);
    return entry;
  }

  function remove(id) {
    const records = list();
    write(records.filter(record => record.id !== id));
  }

  function alignedRoute(record, leg) {
    const start = routeEnd(record.from);
    const end = routeEnd(record.to);
    const legStart = routeEnd(leg.from);
    const legEnd = routeEnd(leg.to);
    return start.city === legStart.city && end.city === legEnd.city
      && (!start.airport || !legStart.airport || start.airport === legStart.airport)
      && (!end.airport || !legEnd.airport || end.airport === legEnd.airport);
  }

  function specificity(record, leg) {
    if (!leg.carrier || record.carrier !== leg.carrier) return 0;
    if (record.cabin && record.cabin !== leg.cabin) return 0;
    if (record.from && !alignedRoute(record, leg)) return 0;
    if (record.flight) return record.flight === leg.flight ? 3 : 0;
    return record.from ? 2 : 1;
  }

  function summary(segments = [], records = list(), today = new Date()) {
    const legs = segments.filter(leg => !leg.kind || ['flight', 'air'].includes(leg.kind)).map(scope);
    const now = calendarDay(today);
    const recent = records.flatMap(record => {
      const source = sourceUrl(record.source ?? record.url);
      const rating = Number(record.rating);
      const count = Number(record.count);
      const age = Math.floor((now - reviewDate(record.date)) / daysInMilliseconds);
      if (!source || !(age >= 0 && age <= 730) || !(rating >= 1 && rating <= 5) || !Number.isInteger(count) || count < 1 || count > 10000) return [];
      return [{ ...record, ...scope(record), source, rating, count, age }];
    });
    const matchedBySource = new Map();
    const legRatings = [];
    let specificCoverage = 0;
    for (const leg of legs) {
      const matches = recent.map(record => ({ ...record, level: specificity(record, leg) })).filter(record => record.level);
      if (!matches.length) continue;
      const best = Math.max(...matches.map(record => record.level));
      const bySource = new Map();
      for (const record of matches.filter(record => record.level === best).sort((a, b) => a.age - b.age)) {
        const key = sourceKey(record.source);
        if (!bySource.has(key)) bySource.set(key, record);
        const previous = matchedBySource.get(key);
        if (!previous || previous.level < record.level || (previous.level === record.level && previous.age > record.age)) matchedBySource.set(key, record);
      }
      let ratingValue = 10.5;
      let totalWeight = 3;
      for (const record of bySource.values()) {
        const scopeWeight = best === 3 ? 1 : best === 2 ? 0.7 : 0.35;
        const weight = Math.min(record.count, 15) * scopeWeight * Math.pow(0.5, record.age / 365);
        ratingValue += record.rating * weight;
        totalWeight += weight;
      }
      legRatings.push(ratingValue / totalWeight);
      if (best >= 2 && [...bySource.values()].some(record => record.age <= 365)) specificCoverage++;
    }
    const matched = [...matchedBySource.values()];
    const count = matched.reduce((total, record) => total + record.count, 0);
    const sources = [...new Set(matched.map(record => new URL(record.source).hostname.replace(/^www\./, '')))];
    const recentSpecific = matched.filter(record => record.age <= 365 && record.level >= 2);
    const recentCount = recentSpecific.reduce((total, record) => total + record.count, 0);
    const recentSources = new Set(recentSpecific.map(record => new URL(record.source).hostname.replace(/^www\./, '')));
    let confidence = '暂无匹配评价';
    if (matched.length) confidence = '低';
    if (matched.length && specificCoverage === legs.length && recentCount >= 5) confidence = '中';
    if (confidence === '中' && recentCount >= 15 && recentSources.size >= 2) confidence = '高';
    const rating = legRatings.length ? Math.round(10 * legRatings.reduce((total, value) => total + value, 0) / legRatings.length) / 10 : null;
    return { rating, count, sources, confidence, matched, covered: legRatings.length, total: legs.length };
  }

  const api = { reviewLinks, reviewQueries, airlineLinks, sourceUrl, list, save, remove, summary };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Evidence = api;
})(globalThis);
