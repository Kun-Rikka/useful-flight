'use strict';

const $ = (id) => document.getElementById(id);
const P = window.Planner;
const F = window.FlightSources;
const E = window.Evidence;
const currency = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 2 });
const dayInChina = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
const local = (value) => String(value || '').replace('T', ' ').slice(0, 16);

const nameOf = (code) => P.cities[code]?.name || P.airports[code]?.name || code;
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const e = escapeHtml;
const read = (key) => {
  try { return JSON.parse(localStorage.getItem(`hanglu-v1-${key}`)) || []; } catch { return []; }
};
function persist(key, value) {
  try { localStorage.setItem(`hanglu-v1-${key}`, JSON.stringify(value)); }
  catch { alert('浏览器无法保存本地数据，这次录入仅在当前页面保留。'); }
}
const state = {
  mode: 'cheap', key: '', status: {}, planSet: { plans: [], queries: [] }, offers: {},
  flights: read('flights'), rails: read('rails'), bookmarks: read('bookmarks'),
  savedOnly: false, demo: false, options: {}, page: 0, resultsLimit: 12, run: 0,
  busy: false, activeFetch: null, itineraries: [], estimatedRail: {}, compared: new Map(), done: new Set(),
};
const kindLabel = { air: '航班', 'rail-air': '火车 + 飞机', self: '分开出票', 'rail-self': '火车 + 分开出票' };

const formOf = (id) => $(id).elements;
const valueOf = (form, name) => String(form[name]?.value ?? '').trim();
const numberOf = (form, name) => valueOf(form, name) === '' ? null : Number(valueOf(form, name));
const link = (label, url) => E.sourceUrl(url) ? `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)} ↗</a>` : '';
const links = (entries = []) => entries.map(({ label, url }) => link(label, url)).join('');
const formatDuration = (minutes) => `${Math.floor(minutes / 60)} 小时 ${Math.round(minutes % 60)} 分`;

function say(message = '', warning = false) {
  $('notice').textContent = message;
  $('notice').classList.toggle('warning', warning);
}

function updateSourceState() {
  const configured = Boolean(state.status.keyConfigured || state.key);
  $('source-state').textContent = state.status.freeFlightProvider ? ('免密钥查价 · Kiwi.com + 携程铁路' + (configured ? ' · SerpApi 已启用' : '')) : '外部查价入口';
  $('network-note').textContent = state.status.liveAvailable ? '点击搜索会先查所选日期和主要组合。可逐条继续查价，或按批次拓展路线和日期。Google Flights 和内置评价搜索使用你的 SerpApi 额度。' : '双击压缩包中的 Start.cmd 后，可启用内置联网查询。';
}

function settings() {
  $('network').open = true;
  $('network').scrollIntoView({ block: 'center' });
  $('api-key').focus({ preventScroll: true });
}

function getOptions() {
  const form = formOf('search-form');
  return {
    origin: form.origin.value, destination: form.destination.value, date: form.date.value,
    flexDays: Number(form.flexDays.value), adults: Number(form.adults.value),
    allowRail: form.allowRail.checked, allowSelf: form.allowSelf.checked,
    via: form.via.value, hubs: form.via.value ? [form.via.value] : undefined, lccSearch: form.lccSearch.checked, carrierSet: form.carrierSet.value, holdBag: form.holdBag.checked, railNextDay: form.railNextDay.checked, maxRailCities: 4, maxHubs: 2, earliestDate: dayInChina(),
  };
}

function filters() {
  const form = formOf('filter-form');
  return {
    mode: state.mode, routeKind: form.routeKind.value, trainType: form.trainType.value, lowCost: form.lowCost.value, maxPrice: numberOf(form, 'maxPrice'),
    maxHours: numberOf(form, 'maxHours'), maxStops: numberOf(form, 'maxStops'),
    maxSelfMinutes: numberOf(form, 'maxSelfMinutes'), minSelfMinutes: numberOf(form, 'minSelfMinutes'), baggageFee: numberOf(form, 'baggageFee'),
    extraCost: numberOf(form, 'extraCost'), checkedBags: form.checkedBags.checked || state.options.holdBag ? 1 : 0,
    noOvernight: form.noOvernight.checked, requireProtected: form.requireProtected.checked,
    allowUnknownFees: form.allowUnknownFees.checked, railSeat: form.railSeat.value,
    railComfort: form.railComfort.value, airComfort: form.airComfort.value,
  };
}

function search(isDemo = false, lookup = false) {
  const options = getOptions();
  if (options.origin === options.destination || options.date < dayInChina()) {
    say('请选择不同的出发和到达城市，并填写今天或之后的出发日期。', true);
    return;
  }
  state.activeFetch?.abort();
  state.run += 1;
  state.busy = false;
  state.options = options;
  state.planSet = P.createPlans(options);
  state.planSet.plans = state.planSet.plans.filter((plan) => plan.date >= dayInChina());
  const queryIds = new Set(state.planSet.plans.flatMap((plan) => plan.queryIds));
  state.planSet.queries = state.planSet.queries.filter((query) => queryIds.has(query.id));
  state.offers = {};
  Connections.reset();
  state.estimatedRail = {};
  state.done.clear();
  state.compared.clear();
  railQuotes.clear();
  state.demo = isDemo;
  state.demoData = isDemo ? P.demo(state.planSet, options.adults) : null;
  state.savedOnly = false;
  state.page = 0;
  state.resultsLimit = 12;
  $('candidates').open = true;
  say(isDemo ? '示例模式 · 以下车次、航班、时刻和价格均为演示数据。点「搜索组合」回到联网查询。' : '', isDemo);
  $('results-title').innerHTML = `${e(nameOf(options.origin))} <span>→</span> ${e(nameOf(options.destination))}`;
  render();
  if (lookup && state.status.liveAvailable) live('starter');
}

function combine() {
  const available = state.demoData?.flightsById || state.offers;
  const manual = state.demo ? {} : P.manualOffers(state.planSet, state.flights.filter((item) => item.adults === state.options.adults));
  const quotations = Object.fromEntries(state.planSet.queries.map(({ id }) => [id, [...(available[id] || []), ...(manual[id] || [])]]));
  const reviews = E.list();
  state.itineraries = P.assemble(state.planSet, quotations, {
    ...filters(), railOptions: state.demoData?.railOptions || [...state.rails.filter((item) => item.adults === state.options.adults), ...Object.values(state.estimatedRail).flat()],
    estimateGround: true, adults: state.options.adults,
    reviewSummary: (segments) => E.summary(segments, reviews), allowSelf: state.options.allowSelf,
  });
}

function itineraryCard(item) {
  const card = TripCards.render(item, {
    demo: state.demo && !state.savedOnly, mode: state.mode, adults: item.adults || state.options.adults,
    pinned: state.bookmarks.some(entry => entry.id === item.id), compared: state.compared.has(item.id),
    nameOf, flightLinks: F.flightLinks, airlineLinks: E.airlineLinks, safeUrl: E.sourceUrl,
  });
  return state.demo || state.savedOnly ? card : card.replace('</article>', Connections.fareButtons(item) + '</article>');
}

function planTitle(plan) {
  return [plan.origin, plan.railCity, plan.hub, plan.destination].filter(Boolean).map(nameOf).join(' → ');
}

function candidateCard(plan, queries) {
  const rail = plan.railCity ? `<div><b>火车 ${e(nameOf(plan.origin))} → ${e(nameOf(plan.railCity))} · ${e(plan.date)}</b>${links(F.railLinks({ origin: nameOf(plan.origin), destination: nameOf(plan.railCity), date: plan.date }))} <button class="text-button" type="button" data-action="rail-live" data-plan="${e(plan.id)}">查看车次价格</button><button class="text-button" type="button" data-action="fill-rail" data-plan="${e(plan.id)}">录入火车</button></div><div data-trains="${e(plan.id)}"></div>` : '';
  const legs = plan.queryIds.map((id) => {
    const q = queries.get(id);
    return `<div><b>${e(nameOf(q.origin))} → ${e(nameOf(q.destination))} · ${e(q.date)}${q.stops === 1 ? ' · 直飞' : ''}</b>${links(F.flightLinks({ ...q, adults: state.options.adults }))}<button class="text-button" type="button" data-action="fill-flight" data-query="${e(q.id)}">录入航班</button></div>`;
  }).join('');
  return `<details class="candidate"><summary>${e(planTitle(plan))} <span class="muted">· ${e(kindLabel[plan.kind])} · ${e(plan.date)}</span></summary><div class="candidate-legs">${state.status.liveAvailable ? `<button class="button-secondary" type="button" data-action="live-plan" data-plan="${e(plan.id)}" ${state.busy ? 'disabled' : ''}>查询这条组合</button>` : ''}${rail}${legs}</div></details>`;
}

function render(rebuild = true) {
  if (rebuild) combine();
  Connections.gateways();
  $('compare-count').textContent = state.compared.size;
  const all = state.itineraries.map((item) => ({ ...item, adults: state.options.adults }));
  const shown = state.savedOnly ? state.bookmarks : P.rank(all, filters());
  $('bookmark-toggle').setAttribute('aria-pressed', String(state.savedOnly));
  $('bookmark-count').textContent = state.bookmarks.length;
  $('result-meta').textContent = state.savedOnly ? '历史报价快照 · 购票前重新查价' :
    `${shown.length} 个有报价行程 · ${state.options.adults || 1} 成人 · 人民币`;
  $('cards').innerHTML = shown.slice(0, state.resultsLimit).map(itineraryCard).join('');
  if (shown.length > state.resultsLimit) $('cards').insertAdjacentHTML('beforeend', '<button class="button-secondary" type="button" data-action="more-results">查看更多报价</button>');
  if (state.savedOnly && !shown.length) $('cards').innerHTML = '<p class="notice">收藏一条有报价的行程，之后可以回来比较。</p>';
  if (!state.savedOnly && !shown.length && !state.busy) {
    $('cards').innerHTML = `<p class="notice">${all.length ? '当前筛选没有符合条件的报价。' : '点击「搜索组合」获取在线报价，或展开候选逐条查价。'}</p>`;
  }
  $('candidates').hidden = state.savedOnly || state.demo;
  if (state.savedOnly || state.demo) return;
  const plans = state.planSet.plans;
  const pending = P.pendingPlans(state.planSet, state.itineraries).length;
  $('candidate-count').textContent = `${plans.length} 条路线 · ${pending} 条待补报价`;
  const queries = new Map(state.planSet.queries.map((query) => [query.id, query]));
  const size = 12;
  state.page = Math.max(0, Math.min(state.page, Math.ceil(plans.length / size) - 1));
  const page = plans.slice(state.page * size, (state.page + 1) * size);

  const left = state.planSet.queries.filter(q => !state.done.has('free:' + q.id)).length;
  const batch = Math.min(left, 12);
  const searchButton = (label, action) => '<button class="button-secondary" type="button" data-action="' + action + '" ' + (state.busy ? 'disabled' : '') + '>' + label + '</button>';
  const quote = state.status.liveAvailable ? '<div class="pagination">' +
    (left ? searchButton('继续查航班（本批 ' + batch + ' 项）', 'live') : '<span class="muted">本次航班候选已查完</span>') +
    (state.key || state.status.keyConfigured ? searchButton('补充 Google Flights（最多 12 项）', 'paid') : '') + '</div>' : '';
  const pager = plans.length > size ? `<div class="pagination"><button class="button-secondary" type="button" data-action="previous" ${state.page === 0 ? 'disabled' : ''}>上一页</button><span class="muted">${state.page + 1} / ${Math.ceil(plans.length / size)}</span><button class="button-secondary" type="button" data-action="next" ${(state.page + 1) * size >= plans.length ? 'disabled' : ''}>下一页</button></div>` : '';
  $('candidate-list').innerHTML = quote + page.map((plan) => candidateCard(plan, queries)).join('') + pager;
}

function railKey(plan) {
  return [plan.origin, plan.railCity, plan.date].join(':');
}

function addRailEstimates(plan, rows) {
  const airports = P.cities[plan.railCity]?.airports || [];
  const adjusted = rows.filter(row => airports.some(airport => P.estimateRailAccess(row.destination, airport, row.arrival)))
    .map(row => ({ ...row, originStation: row.origin, destinationStation: row.destination, origin: plan.origin,
      destination: plan.railCity, price: row.price * state.options.adults }));
  state.estimatedRail[railKey(plan)] = adjusted;
  return adjusted.length;
}

function starterPlans() {
  return Connections.starter(state.planSet.plans, state.options.date);
}

async function live(scope = 'batch', selectedPlan) {
  if (state.busy || state.demo) return;
  const provider = scope === 'paid' ? 'serpapi' : 'free';
  const { queries, plans } = state.planSet;
  const activePlans = selectedPlan ? [selectedPlan] : scope === 'starter' ? starterPlans() : plans;
  const ids = new Set(activePlans.flatMap(plan => plan.queryIds));
  const flightTasks = queries.filter(q => ids.has(q.id) && !state.done.has(provider + ':' + q.id)).slice(0, 12);
  const relevant = new Set(flightTasks.map(q => q.id));
  const railPlans = new Map();
  for (const plan of activePlans) {
    if (plan.railCity && (selectedPlan || scope === 'starter' || plan.queryIds.some(id => relevant.has(id))) && !state.done.has('rail:' + railKey(plan))) railPlans.set(railKey(plan), plan);
  }
  const lowTasks = provider === 'free' && state.options.lccSearch ? flightTasks.filter(q => !q.stops && !state.done.has('lcc:' + q.id)).map(q => ({ q, lcc: true })) : [];
  const railTasks = [...railPlans.values()].filter(p => p.date <= P.shiftDate(dayInChina(), 14)).slice(0, 4);
  const tasks = [...flightTasks.map(q => ({ q })), ...railTasks.map(plan => ({ plan })), ...lowTasks];
  if (!tasks.length) { say('这些候选已完成查询。可以更改日期后再搜，或打开报价来源复核。'); return; }
  const run = state.run;
  state.activeFetch = new AbortController();
  const { signal } = state.activeFetch;
  state.busy = true;
  const errors = [];
  let cursor = 0, completed = 0, fares = 0, trains = 0;
  const report = () => { Connections.loading(completed, tasks.length); say(progress()); };
  const progress = () => '已查询 ' + completed + ' / ' + tasks.length + ' 项 · 航班报价 ' + fares + ' 条 · 铁路席别 ' + trains + ' 项';
  report();
  render(false);
  async function work() {
    while (cursor < tasks.length && !signal.aborted) {
      const { q, plan, lcc } = tasks[cursor++];
      try {
        if (q) {
          const rows = await F.searchFlights({  ...q, mode: provider, via: q.stops ? '' : state.options.via, airlines: lcc ? (state.options.carrierSet || Connections.lcc) : undefined, holdBag: state.options.holdBag, adults: state.options.adults, apiKey: provider === 'serpapi' ? state.key : undefined, signal });
          if (run !== state.run || signal.aborted) return;
          state.offers[q.id] = [...(state.offers[q.id] || []), ...rows];
          fares += rows.length;
          state.done.add((lcc ? 'lcc' : provider) + ':' + q.id);
        } else {
          const rows = await F.searchRail({ origin: nameOf(plan.origin), destination: nameOf(plan.railCity), date: plan.date, adults: state.options.adults, signal });
          if (run !== state.run || signal.aborted) return;
          railQuotes.set(railKey(plan), rows);
          addRailEstimates(plan, rows);
          trains += rows.length;
          state.done.add('rail:' + railKey(plan));
        }
      } catch (error) {
        if (run !== state.run || signal.aborted) return;
        errors.push(error.message);
        if (error.code === 'free_provider_limit' || error.code === 'bad_api_key') cursor = tasks.length;
      }
      completed++;
      report();
      if (completed === 1 || completed % 4 === 0) render();
    }
  }
  await Promise.all([work(), work()]);
  if (run !== state.run || signal.aborted) return;
  state.busy = false;
  $('load-space').hidden = true;
  say(progress() + (errors.length ? '。' + errors.length + ' 项查询失败，' + errors[0] : '。可展开购票入口核对余票。'), errors.length > 0);
  render();
}

const cities = Object.keys(P.cities);
const cityOptions = cities.map((code) => `<option value="${code}">${e(nameOf(code))} · ${code}</option>`).join('');
const airportOptions = Object.keys(P.airports).map((code) => `<option value="${code}">${e(nameOf(code))} · ${code}</option>`).join('');
const legInputs = (n) => `<label>出发机场<select name="from${n}" required>${airportOptions}</select></label><label>到达机场<select name="to${n}" required>${airportOptions}</select></label><label>出发时间<input type="datetime-local" name="departure${n}" required></label><label>到达时间<input type="datetime-local" name="arrival${n}" required></label><label>航司<input name="airline${n}" maxlength="60" placeholder="如春秋航空"></label><label>航班号<input name="number${n}" maxlength="12" required placeholder="如 9C1234" pattern="[A-Za-z0-9]{2,12}"></label>`;
$('origin').innerHTML = cityOptions;
$('destination').innerHTML = cityOptions;
$('origin').value = 'NKG';
$('destination').value = 'TYO';
$('date').min = dayInChina();
$('date').value = P.shiftDate(dayInChina(), 7);
$('leg-inputs').innerHTML = legInputs(1);
$('second-leg').innerHTML = legInputs(2);
formOf('rail-form').origin.innerHTML = cityOptions;
formOf('rail-form').destination.innerHTML = cityOptions;
formOf('rail-form').origin.value = 'NKG';
formOf('rail-form').destination.value = 'TAO';
formOf('review-form').date.value = dayInChina();
formOf('review-form').date.max = dayInChina();

function dateInput(value) {
  return String(value || '').replace(' ', 'T').slice(0, 16);
}

function showPanel(id) {
  $(id).open = true;
  $(id).scrollIntoView({ block: 'start' });
}

function toggleLeg() {
  $('through-details').hidden = !$('through').checked;
  for (const input of $('through-details').querySelectorAll('input,select')) input.disabled = !$('through').checked;
}
toggleLeg();

function populateFlight(query) {
  const form = formOf('flight-form');
  $('through').checked = false;
  toggleLeg();
  form.from1.value = P.cities[query.origin]?.airports[0] || query.origin;
  form.to1.value = P.cities[query.destination]?.airports[0] || query.destination;
  form.departure1.value = `${query.date}T09:00`;
  form.arrival1.value = '';
  form.source.value = F.flightLinks({ ...query, adults: state.options.adults })[0].url;
  showPanel('flight-panel');
}

function populateRail(plan, quote = null) {
  const form = formOf('rail-form');
  form.origin.value = plan.origin;
  form.destination.value = plan.railCity;
  airportSelectForRail();
  form.originStation.value = quote?.origin || '';
  form.destinationStation.value = quote?.destination || '';
  form.departure.value = quote ? dateInput(quote.departure) : '';
  form.arrival.value = quote ? dateInput(quote.arrival) : '';
  form.number.value = quote?.number || '';
  form.seat.value = [...form.seat.options].some(({ value }) => value === quote?.seat) ? quote.seat : '其他';
  form.price.value = quote ? ((quote.price * state.options.adults).toFixed(2)) : '';
  form.groundMinutes.value = '';
  form.groundPrice.value = '';
  $('rail-form').quote = quote;
  showPanel('rail-panel');
  (quote ? form.groundMinutes : form.departure).focus({ preventScroll: true });
}

function reviewRecordKey() {
  const form = formOf('review-search');
  return Object.fromEntries(['airline', 'carrier', 'flight', 'from', 'to'].map((key) => [key, valueOf(form, key)]));
}

function openLegReview(item, index) {
  const segment = item.segments[index];
  const form = formOf('review-search');
  form.airline.value = segment.airline || '';
  form.carrier.value = segment.carrier || '';
  form.flight.value = segment.number || '';
  form.from.value = segment.origin || '';
  form.to.value = segment.destination || '';
  showPanel('review-panel');
  showReviewSearch({ live: false });
}

let reviewSequence = 0;
async function showReviewSearch({ live: optIn }) {
  const key = reviewRecordKey();
  if (!(key.airline || key.carrier || key.flight)) {
    $('review-hits').textContent = '请输入航司名称、代码或航班号。';
    return;
  }
  const sequence = ++reviewSequence;
  const lookup = links(E.reviewLinks(key));
  const list = $('review-hits');
  list.innerHTML = `<div class="saved-row link-row">${lookup}</div>`;
  if (!optIn || !state.status.liveAvailable || !(state.key || state.status.keyConfigured)) return;
  list.insertAdjacentHTML('beforeend', '<div class="saved-row">正在搜索公开评价…</div>');
  try {
    const found = await F.searchReviews({ ...key, apiKey: state.key });
    if (sequence !== reviewSequence) return;
    list.innerHTML = `<div class="saved-row link-row">${lookup}</div>` + found.map((hit) =>
      `<div class="saved-row">${link(hit.title, hit.url)}<button type="button" class="text-button" data-action="use-review-source" data-url="${e(hit.url)}">填入来源</button><p>${e(hit.snippet)}</p></div>`
    ).join('') + (found.length ? '' : '<div class="saved-row">接口没有返回匹配结果。</div>');
  } catch (error) {
    if (sequence === reviewSequence) list.innerHTML = `<div class="saved-row link-row">${lookup}</div><div class="saved-row">${e(error.message)}</div>`;
  }
}

function renderRecords() {
  const reviews = E.list();
  $('flight-count').textContent = state.flights.length;
  $('rail-count').textContent = state.rails.length;
  $('review-count').textContent = reviews.length;
  $('recorded-flights').innerHTML = state.flights.map((offer) => {
    const route = [offer.segments[0].origin, ...offer.segments.map((s) => s.destination)].join(' → ');
    return `<div class="saved-row"><b>${e(route)}</b> ${e(local(offer.segments[0].departure))} · ${currency.format(offer.price)} · ${e(offer.adults)} 成人 <button class="text-button" data-action="delete-flight" data-id="${e(offer.id)}">移除</button></div>`;
  }).join('');
  $('recorded-rails').innerHTML = state.rails.map((rail) => `<div class="saved-row"><b>${e(rail.originStation || nameOf(rail.origin))} → ${e(rail.destinationStation || nameOf(rail.destination))}</b> ${e(rail.number)} ${e(local(rail.departure))} · ${currency.format(rail.price)} · ${e(rail.adults)} 成人 <button class="text-button" data-action="delete-rail" data-id="${e(rail.id)}">移除</button></div>`).join('');
  $('recorded-reviews').innerHTML = reviews.map((item) => `<div class="saved-row"><b>${e(item.airline || item.carrier || item.flight)}</b> ${e(item.rating)}/5 · ${e(item.count)} 个样本 · ${e(item.date)} ${link('来源', item.source)} <button class="text-button" data-action="delete-review" data-id="${e(item.id)}">移除</button>${item.notes ? `<p>${e(item.notes)}</p>` : ''}</div>`).join('');
}

const railQuotes = new Map();
function estimateRail(plan) {
  const count = addRailEstimates(plan, railQuotes.get(railKey(plan)) || []);
  if (!count) {
    say('这些车站暂无机场接驳估算，可选择车次后手动补入用时和费用。', true);
    return;
  }

  say(`已加入 ${count} 个车次供比较。接驳用时和费用为估算，待核对后可录入实际金额。`);
  render();
}
async function loadRail(plan, button) {
  const holder = [...$('candidate-list').querySelectorAll('[data-trains]')].find((entry) => entry.dataset.trains === plan.id);
  if (!holder) return;
  button.disabled = true;
  holder.textContent = '正在读取公开车次…';
  try {
    const run = state.run;
    const rows = railQuotes.get(railKey(plan)) || await F.searchRail({ origin: nameOf(plan.origin), destination: nameOf(plan.railCity), date: plan.date, adults: state.options.adults });
    if (run !== state.run || !holder.isConnected) return;
    const displayed = rows.slice().sort((a, b) => a.price - b.price);
    railQuotes.set(railKey(plan), displayed);
    holder.innerHTML = displayed.length ? `<p class="muted">${displayed.length} 个席别报价 · 单人价 · 购票前在 12306 核对。 <button class="text-button" type="button" data-action="estimate-rail" data-plan="${e(plan.id)}">加入可估算接驳的车次</button></p><div class="rail-quotes">` + displayed.map((row, index) =>
      `<div class="saved-row"><b>${e(row.number)} · ${e(row.seat)}</b> ${e(row.origin)} ${e(local(row.departure))} → ${e(row.destination)} ${e(local(row.arrival))} · ${currency.format(row.price)} / 人 ${link('报价来源', row.url)} <button type="button" class="button-secondary" data-action="quote-rail" data-plan="${e(plan.id)}" data-index="${index}">录入此车次</button></div>`
    ).join('') + '</div>' : '<p class="muted">接口暂无可用车次，可在 12306 核对后录入。</p>';
  } catch (error) {
    holder.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

function airportSelectForRail() {
  const form = formOf('rail-form');
  const selected = form.airport.value;
  const airports = P.cities[form.destination.value]?.airports || [];
  form.airport.innerHTML = airports.map((code) => `<option value="${code}">${e(P.airports[code]?.name || code)} · ${code}</option>`).join('');
  if (airports.includes(selected)) form.airport.value = selected;
}

function saveFlight(event) {
  event.preventDefault();
  const form = event.currentTarget.elements;
  const segments = [];
  for (const n of ($('through').checked ? [1, 2] : [1])) {
    const departure = valueOf(form, 'departure' + n);
    const arrival = valueOf(form, 'arrival' + n);
    const origin = valueOf(form, 'from' + n);
    const destination = valueOf(form, 'to' + n);
    const number = valueOf(form, 'number' + n).toUpperCase();
    const carrier = number.slice(0, 2);
    const duration = (P.utc(arrival, destination) - P.utc(departure, origin)) / 60000;
    if (origin === destination || !(duration > 0 && duration < 1500)) {
      alert('请核对航段机场和当地日期。到达时刻须晚于出发时刻。');
      return;
    }
    const previous = segments.at(-1);
    if (previous && (previous.destination !== origin || P.utc(departure, origin) <= P.utc(previous.arrival, previous.destination))) {
      alert('请核对联程的中转机场和出发时间。');
      return;
    }
    segments.push({ origin, destination, departure, arrival, carrier, number, duration, airline: valueOf(form, 'airline' + n) || carrier });
  }
  const source = valueOf(form, 'source');
  if (source && !E.sourceUrl(source)) {
    alert('请输入 https:// 开头的报价网址。');
    return;
  }
  const price = numberOf(form, 'price');
  if (price == null) return;
  const bags = { yes: true, no: false }[valueOf(form, 'bags')];
  state.flights.push({ id: crypto.randomUUID(), segments, price, currency: 'CNY', baggageIncluded: bags,
    protected: segments.length > 1 && form.protected.checked ? true : undefined, url: source, source: '手动录入',
    verifiedAt: new Date().toISOString(), adults: state.options.adults,
  });
  persist('flights', state.flights);
  form.price.value = '';
  renderRecords();
  render();
  if (state.demo) alert('报价已保存。点「搜索组合」返回联网查价模式后可以比较这条报价。');
  else say('航班报价已保存，行程已重新计算。');
}

function saveRail(event) {
  event.preventDefault();
  const form = event.currentTarget.elements;
  const origin = form.origin.value;
  const destination = form.destination.value;
  const departure = form.departure.value;
  const arrival = form.arrival.value;
  if (origin === destination || P.utc(arrival, destination) <= P.utc(departure, origin)) {
    alert('请核对火车出发地、到达地与当地日期。');
    return;
  }
  const quote = event.currentTarget.quote;
  const useQuote = quote?.number === valueOf(form, 'number') && local(quote?.departure) === local(departure);
  state.rails.push({
    id: crypto.randomUUID(), origin, destination, departure, arrival,
    originStation: valueOf(form, 'originStation') || (useQuote ? quote.origin : ''),
    destinationStation: valueOf(form, 'destinationStation') || (useQuote ? quote.destination : ''),
    price: numberOf(form, 'price'), airport: form.airport.value, groundMinutes: numberOf(form, 'groundMinutes'),
    groundPrice: numberOf(form, 'groundPrice'), number: valueOf(form, 'number'), seat: form.seat.value,
    source: useQuote ? quote.source : '手动录入', verifiedAt: useQuote ? quote.verifiedAt : new Date().toISOString(),
    url: useQuote ? quote.url : '', adults: state.options.adults,
  });
  persist('rails', state.rails);
  event.currentTarget.quote = null;
  form.price.value = '';
  renderRecords();
  render();
  if (state.demo) alert('报价已保存。点「搜索组合」返回联网查价模式后可以比较这条报价。');
  else say('铁路及接驳报价已保存，行程已重新计算。');
}

$('search-form').addEventListener('submit', (event) => { event.preventDefault(); search(false, true); });
$('swap').onclick = () => {
  [$('origin').value, $('destination').value] = [$('destination').value, $('origin').value];
};
$('demo').onclick = () => {
  $('search-form').reset();
  $('origin').value = 'NKG';
  $('destination').value = 'TYO';
  $('date').value = P.shiftDate(dayInChina(), 7);
  formOf('search-form').adults.value = '1';
  $('filter-form').reset();
  $('modes').querySelector('[data-mode="cheap"]').click();
  search(true);
  $('results').scrollIntoView({ block: 'start' });
};
function applyMode(mode, preset) {
  state.mode = mode;
  const form = formOf('filter-form');
  if (preset) {
    form.railComfort.value = preset === 'rail' ? 'prefer' : 'ignore';
    form.airComfort.value = preset === 'air' ? 'prefer' : 'ignore';
  } else if (mode !== 'custom') {
    form.railComfort.value = form.airComfort.value = mode === 'balanced' ? 'prefer' : 'ignore';
  }
  for (const button of document.querySelectorAll('[data-mode],[data-preset]')) {
    const selected = button.dataset.mode === mode || (preset && button.dataset.preset === preset);
    button.classList.toggle('active', Boolean(selected));
    button.setAttribute('aria-pressed', String(Boolean(selected)));
  }
  state.resultsLimit = 12;
}
$('modes').onclick = event => {
  const button = event.target.closest('[data-mode]');
  if (button) { applyMode(button.dataset.mode); render(false); }
};
$('filter-form').addEventListener('click', event => {
  const button = event.target.closest('[data-preset]');
  if (button) { applyMode('custom', button.dataset.preset); render(false); }
});
let filterTimer;
$('filter-form').addEventListener('input', event => {
  const field = event.target.name;
  if (field === 'railComfort' || field === 'airComfort') applyMode('custom');
  const reassemble = ['minSelfMinutes','maxSelfMinutes','checkedBags','baggageFee','extraCost'].includes(field);
  state.resultsLimit = 12;
  clearTimeout(filterTimer);
  if (event.target.type === 'number') filterTimer = setTimeout(() => render(true), 140);
  else render(reassemble);
});
$('reset-filters').onclick = () => { $('filter-form').reset(); applyMode('cheap'); render(); };

$('jump-settings').onclick = settings;
$('save-key').onclick = () => {
  state.key = $('api-key').value.trim();
  $('api-key').value = '';
  updateSourceState();
  render();
  if (state.key) say('密钥已为当前页面启用。展开候选即可获取在线航班报价。');
  else say('已清除当前页面输入的密钥。');
};
$('bookmark-toggle').onclick = () => { state.savedOnly = !state.savedOnly; state.resultsLimit = 12; render(); };
$('through').onchange = toggleLeg;
$('flight-form').addEventListener('submit', saveFlight);
$('rail-form').addEventListener('submit', saveRail);
formOf('rail-form').destination.onchange = airportSelectForRail;
airportSelectForRail();
$('review-search').addEventListener('submit', (event) => { event.preventDefault(); showReviewSearch({ live: true }); });
$('review-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = event.currentTarget.elements;
  try {
    E.save({ ...reviewRecordKey(), rating: numberOf(fields, 'rating'), count: numberOf(fields, 'count'),
      date: valueOf(fields, 'date'), source: valueOf(fields, 'source'), notes: valueOf(fields, 'notes') });
  } catch (error) { alert(error.message); return; }
  fields.source.value = '';
  fields.rating.value = '';
  fields.count.value = '';
  fields.notes.value = '';
  renderRecords();
  render();
});

function selectAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, plan: planId, query: queryId, itinerary: itineraryId, index, leg, id, url } = button.dataset;
  const plan = planId ? state.planSet.plans.find((entry) => entry.id === planId) : null;
  const query = queryId ? state.planSet.queries.find((entry) => entry.id === queryId) : null;
  const item = itineraryId ? (state.savedOnly ? state.bookmarks : state.itineraries).find((entry) => entry.id === itineraryId) : null;
  switch (action) {
    case 'settings': settings(); return;
    case 'live': live('batch'); return;
    case 'paid': live('paid'); return;
    case 'live-plan': if (plan) live('plan', plan); return;
    case 'compare': if (item) toggleCompare(item); return;
    case 'close-comparison': $('compare-dialog').close(); return;
    case 'rail-live': if (plan) loadRail(plan, button); return;
    case 'next': state.page += 1; break;
    case 'previous': state.page -= 1; break;
    case 'more-results': state.resultsLimit += 12; break;
    case 'fill-flight': if (query) populateFlight(query); return;
    case 'fill-rail': if (plan) populateRail(plan); return;
    case 'quote-rail': if (plan) populateRail(plan, railQuotes.get(railKey(plan))?.[index]); return;
    case 'estimate-rail': if (plan) estimateRail(plan); return;
    case 'leg-review': if (item) openLegReview(item, Number(leg)); return;
    case 'use-review-source': formOf('review-form').source.value = url; formOf('review-form').rating.focus(); return;
    case 'pin':
      if (!item) return;
      state.bookmarks = state.bookmarks.some((entry) => entry.id === item.id)
        ? state.bookmarks.filter((entry) => entry.id !== item.id)
        : [{ ...item, adults: state.options.adults }, ...state.bookmarks];
      persist('bookmarks', state.bookmarks);
      break;
    case 'delete-flight': state.flights = state.flights.filter((entry) => entry.id !== id); persist('flights', state.flights); break;
    case 'delete-rail': state.rails = state.rails.filter((entry) => entry.id !== id); persist('rails', state.rails); break;
    case 'delete-review': E.remove(id); break;
    default: return;
  }
  renderRecords();
  render();
}
document.addEventListener('click', selectAction);
renderRecords();
search();
F.status().then((status) => {
  state.status = status;
  updateSourceState();
  render();
});

function toggleCompare(item) {
  if (state.compared.has(item.id)) state.compared.delete(item.id);
  else if (state.compared.size < 3) state.compared.set(item.id, { ...item, demo: state.demo && !state.savedOnly, adults: item.adults || state.options.adults });
  else { say('最多可同时对比三条行程，先移出一条即可更换。'); return; }
  render(false);
}

function showComparison() {
  const dialog = $('compare-dialog');
  const items = [...state.compared.values()];
  const duration = (x, kind) => {
    const stages = x.stages?.filter(s => kind.includes(s.kind));
    return stages?.length ? formatDuration(stages.reduce((n,s) => n + s.duration, 0)) : '—';
  };
  const cheapest = Math.min(...items.map(x => x.price));
  const oneParty = new Set(items.map(x => x.adults)).size === 1;
  const rows = [
    ['日期及人数', x => x.date + ' · ' + x.adults + ' 成人'],
    ['已知总价', x => (x.demo ? '演示 ' : '') + currency.format(x.price) + (x.priceComplete ? '' : '（含估算或待核价）')],
    ['已知价差', x => !oneParty ? '同行人数不同' : x.price === cheapest ? '最低' : '+' + currency.format(x.price - cheapest)],
    ['全程用时', x => formatDuration(x.duration)],
    ['铁路用时', x => duration(x, ['rail'])], ['航空用时', x => duration(x, ['flight'])],
    ['换乘等待', x => duration(x, ['layover','buffer'])], ['地面接驳', x => duration(x, ['ground','rail-access'])],
    ['铁路舒适度', x => x.rail ? (x.rail.seat || '席别待核对') + (Number.isFinite(x.railComfort) ? ' · ' + x.railComfort + '/100' : '') : '—'],
    ['航空舒适度', x => x.airComfortKnown && Number.isFinite(x.airComfort) ? x.airComfort + '/100' : '资料不足'],
    ['机票保障', x => ({ direct:'直飞', protected:'已确认联程', unknown:'待确认', separate:'分开出票' })[x.protection] || '待核对'],
  ];
  const title = x => [x.rail ? (x.rail.number || x.rail.seat || '火车') : '', ...x.segments.map(s => s.number || s.carrier || s.origin)].filter(Boolean).join(' → ');
  dialog.innerHTML = '<header><h2>行程对比</h2><button class="button-secondary" type="button" data-action="close-comparison">关闭</button></header>' +
    (!items.length ? '<p>在结果卡上点「加入对比」，可同时查看最多三条路线。</p>' :
    '<div class="compare-scroll"><table><thead><tr><th scope="col">比较项</th>' + items.map(x => '<th scope="col">' + e(title(x)) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(([label, fn]) => '<tr><th scope="row">' + e(label) + '</th>' + items.map(x => '<td>' + e(fn(x)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
  dialog.showModal();
}
$('compare-toggle').onclick = showComparison;
