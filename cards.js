(function (root) {
  'use strict';

  const money = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 2 });
  const stageInfo = {
    'rail-access': { label: '前往车站', icon: '↗', theme: 'ground' },
    rail: { label: '铁路', icon: '▣', theme: 'rail' },
    ground: { label: '地面接驳', icon: '↗', theme: 'ground' },
    buffer: { label: '候机', icon: '◷', theme: 'wait' },
    flight: { label: '航班', icon: '✈︎', theme: 'air' },
    layover: { label: '中转等候', icon: '⇄', theme: 'wait' },
  };
  const protections = {
    direct: '直飞', protected: '已标注联程', separate: '分开出票', unknown: '保障待确认',
  };
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
  const validNumber = (value) => typeof value === 'number' && Number.isFinite(value);
  const localTime = (value) => String(value || '').replace('T', ' ').slice(0, 16);

  function duration(value) {
    if (!validNumber(value) || value < 0) return '待确认';
    const minutes = Math.round(value);
    const hours = Math.floor(minutes / 60);
    return [hours ? `${hours} 小时` : '', minutes % 60 || !hours ? `${minutes % 60} 分` : ''].filter(Boolean).join(' ');
  }

  function linked(label, url, safeUrl) {
    const approved = safeUrl && safeUrl(url);
    return approved ? `<a href="${escape(approved === true ? url : approved)}" target="_blank" rel="noopener noreferrer">${escape(label)} <span aria-hidden="true">↗</span></a>` : '';
  }

  function linkList(entries, safeUrl) {
    return (entries || []).map(({ label, url }) => linked(label, url, safeUrl)).join('');
  }

  function place(code, context, withCode = false, airport = false) {
    if (!code) return '';
    const airportName = airport && (context.airportOf?.(code) || root.Planner?.airports?.[code]?.name);
    const name = airportName || context.nameOf?.(code) || code;
    return withCode && name !== code && /^[A-Z]{3}$/.test(code) ? `${name} ${code}` : name;
  }

  function routeCodes(item) {
    const stops = [];
    if (item.rail) stops.push(item.origin);
    for (const segment of item.segments || []) {
      if (stops.at(-1) !== segment.origin) stops.push(segment.origin);
      if (stops.at(-1) !== segment.destination) stops.push(segment.destination);
    }
    if (!stops.length) return [item.origin, item.destination].filter(Boolean);
    return stops;
  }

  function legacyStages(item) {
    const stages = [];
    const segments = item.segments || [];
    if (item.rail) {
      const rail = item.rail;
      stages.push({ kind: 'rail', rail, origin: rail.originStation || rail.origin, destination: rail.destinationStation || rail.destination,
        departure: rail.departure, arrival: rail.arrival, duration: (rail.arrivalTime - rail.departureTime) / 60000,
        price: rail.price, comfortNote: rail.seat, source: rail.source, url: rail.url });
      if (validNumber(rail.groundMinutes)) {
        stages.push({ kind: 'ground', origin: rail.destinationStation || rail.destination, destination: segments[0]?.origin,
          duration: rail.groundMinutes, price: rail.groundPrice, priceNote: rail.groundEstimated ? '接驳估算' : '' });
      }
      const wait = (segments[0]?.departureTime - rail.arrivalTime) / 60000 - (rail.groundMinutes || 0);
      if (validNumber(wait) && wait > 0) stages.push({ kind: 'buffer', origin: segments[0].origin, duration: wait });
    }
    for (const segment of segments) {
      const previous = stages.findLast((stage) => stage.kind === 'flight')?.segment;
      if (previous) {
        stages.push({ kind: 'layover', origin: previous.destination, destination: segment.origin,
          departure: previous.arrival, arrival: segment.departure,
          duration: (segment.departureTime - previous.arrivalTime) / 60000, connection: item.protection });
      }
      const quote = (item.offers || []).find((offer) => offer.segments.some((part) =>
        part.origin === segment.origin && part.destination === segment.destination && part.departure === segment.departure));
      const multiple = quote?.segments?.length > 1;
      stages.push({ ...segment, segment, kind: 'flight', price: multiple ? null : quote?.price,
        priceNote: multiple ? '含在联程报价中' : '', source: quote?.source, url: quote?.url,
        fare: quote ? { index: item.offers.indexOf(quote), amount: quote.price, scope: multiple ? 'through' : 'segment' } : null });
    }
    return stages;
  }

  function stageTitle(stage, info) {
    if (stage.kind === 'flight') {
      return [stage.segment?.airline || stage.segment?.carrier || stage.label || info.label, stage.segment?.number].filter(Boolean).join(' ');
    }
    if (stage.kind === 'rail') {
      return [stage.label || info.label, stage.rail?.number, stage.rail?.seat].filter(Boolean).join(' · ');
    }
    const label = stage.label || info.label;
    if (stage.kind === 'layover' && stage.connection === 'separate') return '分票中转';
    if (stage.kind === 'layover' && stage.connection === 'protected') return '联程中转';
    return label;
  }

  function stageClock(stage) {
    const from = localTime(stage.departure);
    const to = localTime(stage.arrival);
    const full = [from, to].filter(Boolean).join(' → ');
    if (!full) return '';
    const dates = from.slice(0, 10) === to.slice(0, 10);
    const time = from && to && dates ? `${from.slice(11)}–${to.slice(11)}` : full;
    return `<span class="stage-clock" title="${escape(full)}（当地时间）">${escape(time)}</span>`;
  }

  function renderStage(stage, context, firstInFare) {
    const info = stageInfo[stage.kind];
    if (!info) return '';
    const segment = stage.segment;
    const airLocation = ['flight', 'layover', 'buffer'].includes(stage.kind);
    const from = place(stage.origin, context, false, airLocation);
    const to = place(stage.destination, context, false, airLocation || stage.kind === 'ground');
    const route = from && to && from !== to ? `${escape(from)}<span aria-hidden="true"> → </span>${escape(to)}` : escape(from || to);
    const travel = ['flight', 'rail', 'ground', 'rail-access'].includes(stage.kind);
    const speed = validNumber(stage.speedKmh) && stage.speedKmh > 0
      ? `<span class="stage-speed" title="${escape(stage.speedBasis || '按两地距离和用时估算')}">${/大圆|直线/.test(stage.speedBasis) ? '直线均速' : '区间均速'}约 ${Math.round(stage.speedKmh)} km/h</span>`
      : travel ? '<span class="stage-speed">速度待核实</span>' : '';
    const seat = validNumber(segment?.legroom) ? `${segment.legroom} 英寸` : segment?.legroom;
    const equipment = [segment?.aircraft, seat && !stage.comfortNote?.includes('座距') && `座距 ${seat}`].filter(Boolean).join(' · ');
    const comfortNote = stage.comfortNote || equipment;
    const rating = stage.review?.rating;
    const ratingHint = validNumber(rating) ? `<span class="stage-rating">评价 ${rating.toFixed(1)}/5 · ${escape(stage.review.count || 0)} 个样本</span>` : '';
    const comfort = validNumber(stage.comfort) ? `<span class="stage-rating" title="${escape(comfortNote || '按已知信息估算')}">舒适 ${Math.round(stage.comfort)}/100</span>` : '';
    const conciseNote = ratingHint ? comfortNote?.replace(/(?:^| · )乘客评价 [\d.]+\/5，\d+ 个样本$/, '') : comfortNote;
    const note = [
      stage.kind === 'rail' && stage.rail?.seat && stage.comfortNote === `席别 ${stage.rail.seat}` ? '' : conciseNote,
      equipment && equipment !== comfortNote && equipment,
      segment?.oftenDelayed && '供应方提示较常延误',
    ].filter(Boolean).join(' · ');
    const bundled = stage.fare?.scope === 'through' && validNumber(stage.fare.amount);
    const wait = stage.kind === 'buffer' || stage.kind === 'layover';
    const fare = validNumber(stage.price) ? money.format(stage.price) : wait ? '' : '费用待确认';
    const priced = validNumber(stage.price) || bundled && firstInFare;
    const priceNote = stage.priceNote || '';
    const fareDisplay = bundled ? firstInFare ? money.format(stage.fare.amount) : '同一笔报价' : !priced && priceNote ? priceNote : fare;
    const fareLabel = bundled && firstInFare ? '同笔航班合计' : priced && priceNote ? priceNote : '';
    const waitLabel = stage.kind === 'buffer' ? '预留 ' : wait ? '等候 ' : '';
    const stageMeta = [stageClock(stage), route && `<span class="stage-route">${route}</span>`].filter(Boolean).join('');
    return `<li class="trip-stage stage-${info.theme}" data-stage="${escape(stage.kind)}">
      <div class="stage-symbol" aria-hidden="true">${info.icon}</div>
      <div class="stage-main"><strong>${escape(stageTitle(stage, info))}</strong><div class="stage-meta">${stageMeta}</div></div>
      <div class="stage-metrics">
        <div class="stage-measures"><span>${waitLabel}${duration(stage.duration)}</span>${speed}${comfort}${ratingHint}</div>
        ${note ? `<div class="stage-note">${escape(note)}</div>` : ''}
      </div>
      <div class="stage-fare${priced ? '' : ' is-estimate'}">
        ${fareLabel ? `<span class="stage-fare-note">${escape(fareLabel)}</span>` : ''}${fareDisplay ? `<strong>${escape(fareDisplay)}</strong>` : '<span aria-hidden="true">—</span>'}
      </div>
    </li>`;
  }

  function details(item, context, stages) {
    const { demo, adults, flightLinks, airlineLinks, safeUrl } = context;
    const rail = item.rail;
    const railLinks = rail ? `<div class="journey-leg"><strong>铁路 ${escape(rail.number || '')}</strong><div class="link-row">${demo ? '' : linked('车次来源', rail.url, safeUrl)}${linked('铁路 12306', 'https://www.12306.cn/index/', safeUrl)}</div></div>` : '';
    const segments = (item.segments || []).map((segment, index) => {
      const carrierLinks = airlineLinks?.({ ...segment, flight: segment.number, from: segment.origin, to: segment.destination }) || [];
      return `<div class="journey-leg"><strong>航段 ${index + 1} · ${escape(segment.airline || segment.carrier || '航司待确认')} ${escape(segment.number || '')}</strong><div class="link-row">${linkList(carrierLinks, safeUrl)}<button class="text-button" type="button" data-action="leg-review" data-itinerary="${escape(item.id)}" data-leg="${index}">查乘客评价</button></div></div>`;
    }).join('');
    const offerLinks = !demo ? (item.offers || []).map((offer) => {
      const first = offer.segments?.[0];
      const last = offer.segments?.at(-1);
      if (!first || !last) return '';
      const route = { origin: first.origin, destination: last.destination, date: first.departure.slice(0, 10), adults };
      const operator = escape(offer.source || '手动录入');
      const stamp = Date.parse(offer.verifiedAt);
      const date = Number.isFinite(stamp) ? ` · ${escape(new Date(stamp).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }))} 北京时间` : '';
      const quoteLinks = linked('原报价', offer.url, safeUrl) + linkList(flightLinks?.(route)?.slice(0, 2), safeUrl);
      return `<div class="line-data"><strong>${escape(first.origin)} → ${escape(last.destination)} ${money.format(offer.price)}</strong> · ${operator}${date}<div class="link-row">${quoteLinks}</div></div>`;
    }).join('') : '';
    const sourceNotes = item.review?.matched?.length ? `<div class="notes">匹配评价 <span class="link-row">${item.review.matched.map((sample) =>
      linked(`${sample.count} 个样本 · ${sample.date}`, sample.source, safeUrl)).join('')}</span></div>` : '';
    const distanceLinks = stages.filter((stage) => stage.kind === 'rail' || stage.kind === 'ground').map((stage) => [
      stage.kind === 'ground' && linked(stage.source || '接驳信息', stage.url, safeUrl),
      linked(stage.kind === 'rail' ? '铁路距离依据' : '接驳距离依据', stage.distanceSource, safeUrl),
    ].filter(Boolean).join('')).join('');
    const transferGuide = item.hub === 'ICN' && item.selfTransfer ? linked('仁川机场转机指南', 'https://www.airport.kr/ap_en/1453/subview.do', safeUrl) : '';
    const warnings = item.warnings?.length ? `<ul class="trip-warnings">${item.warnings.map((warning) => `<li>${escape(warning)}</li>`).join('')}${transferGuide ? `<li>${transferGuide}</li>` : ''}</ul>` : '';
    const extras = validNumber(item.baggageFee) ? money.format(item.baggageFee) : '待确认';
    const other = item.otherCostsUnknown || item.airportChange && !item.priceComplete && !item.extraCost ? '待确认' : money.format(item.extraCost || 0);
    return `<details class="trip-details"><summary>费用明细、提醒及购票入口</summary>
      <p class="notes">航空票价 ${money.format(item.airPrice ?? 0)} · 行李及选座 ${extras} · 其他开销 ${other}</p>
      ${warnings}${railLinks}${distanceLinks ? `<div class="notes link-row">${distanceLinks}</div>` : ''}${segments}${offerLinks}${sourceNotes}</details>`;
  }

  function render(item, context = {}) {
    const { demo, mode, pinned, compared } = context;
    const stages = item.stages?.length ? item.stages : legacyStages(item);
    const seenFares = new Set();
    const stageRows = stages.map((stage) => {
      const firstInFare = stage.fare && !seenFares.has(stage.fare.index);
      if (stage.fare) seenFares.add(stage.fare.index);
      return renderStage(stage, context, firstInFare);
    }).join('');
    const title = routeCodes(item).map((code) => escape(place(code, context, true))).join('<span class="route-arrow" aria-hidden="true"> → </span>');
    const priceLabel = demo ? '演示总价' : item.priceComplete ? '费用合计' : '已知费用合计';
    const waitStages = stages.filter((stage) => stage.kind === 'buffer' || stage.kind === 'layover');
    const wait = waitStages.reduce((total, stage) => total + (validNumber(stage.duration) ? stage.duration : 0), 0);
    const badges = [
      item.rail && ['火车 + 飞机', 'rail-badge'],
      item.protection && [protections[item.protection] || item.protection, ['unknown', 'separate'].includes(item.protection) ? 'warn' : ''],
      item.isLowCost && ['含廉航', ''],
      item.overnight && ['跨夜', 'warn'],
      item.airportChange && ['换机场', 'warn'],
    ].filter(Boolean).map(([text, extra]) => `<span class="badge ${extra}">${escape(text)}</span>`).join('');
    const review = validNumber(item.review?.rating) ? `评价 ${item.review.rating.toFixed(1)}/5 · ${item.review.count} 个样本 · ${item.review.covered}/${item.review.total} 航段` : '暂无匹配评价';
    const comfort = mode === 'balanced' || mode === 'custom' ? [
      validNumber(item.comfort) && item.airComfortKnown !== false && `舒适度 ${item.comfort}/100`,
      validNumber(item.railComfort) && `火车 ${item.railComfort}`,
      item.airComfortKnown === false ? '飞机舒适度待核实' : validNumber(item.airComfort) && `飞机 ${item.airComfort}`,
    ].filter(Boolean).join(' · ') : '';
    const actions = `<button class="button-secondary" type="button" data-action="compare" data-itinerary="${escape(item.id)}" aria-pressed="${Boolean(compared)}">${compared ? '移出对比' : '加入对比'}</button>${demo ? '' : `<button class="button-secondary" type="button" data-action="pin" data-itinerary="${escape(item.id)}" aria-pressed="${Boolean(pinned)}">${pinned ? '取消收藏' : '收藏'}</button>`}`;
    return `<article class="itinerary">
      <div class="itinerary-main">
        <div><div class="badges">${badges}</div><h3>${title}</h3>
        <div class="trip-times"><span class="trip-duration">${duration(item.duration)}</span><span>${escape(localTime(item.departure))} → ${escape(localTime(item.arrival))} · 当地时间</span>${wait ? `<span>等候及预留 ${duration(wait)}</span>` : ''}</div></div>
        <div class="price"><small>${priceLabel}${item.adults ? ` · ${escape(item.adults)} 成人` : ''}</small><strong>${money.format(item.price)}</strong></div>
      </div>
      <ol class="trip-stages" aria-label="分段行程">${stageRows}</ol>
      <div class="card-actions"><span class="muted">${comfort ? `${escape(comfort)} · ` : ''}${escape(review)}</span><div class="card-buttons">${actions}</div></div>
      ${details(item, context, stages)}
    </article>`;
  }

  const api = Object.freeze({ render });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TripCards = api;
})(globalThis);
