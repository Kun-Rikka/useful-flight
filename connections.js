'use strict';

const Connections = (() => {
  const lcc = '9C,IJ,MM,GK,7C,LJ,TW,BX,ZE,RS,UO,IT,TR,AK,D7,FD,VJ,5J,PN,KN,AQ';
  let seaController;
  let editing;

  function starter(plans, date) {
    const sameDay = plans.filter(p => p.date === date && p.airDate === date);
    const first = new Map();
    for (const p of sameDay) if (!first.has(p.kind)) first.set(p.kind, p);
    const gateways = sameDay.filter(p => p.kind === 'rail-air').slice(0, 2);
    return [...new Set([...first.values(), ...gateways])];
  }

  function reset() {
    seaController?.abort();
    const result = $('sea-result');
    if (result) result.replaceChildren();
    $('load-space').hidden = true;
    $('base-fare').value = '';
  }

  function loading(done, total) {
    $('load-space').hidden = false;
    $('load-meter').max = total;
    $('load-meter').value = done;
    $('load-caption').textContent = `已完成 ${done} / ${total} 项，先返回的报价会先显示`;
  }

  function gateways() {
    const panel = $('gateways');
    const opts = state.options;
    const day = opts.date;
    const routes = state.planSet.plans.filter(p => !p.hub && p.date === day && p.airDate === day);
    const manual = state.flights.filter(x => x.adults === opts.adults);
    const added = P.manualOffers({queries:state.planSet.queries.filter(q => routes.some(p => p.queryIds[0] === q.id))}, manual);
    const lines = [];
    const benchmark = Number($('base-fare').value);
    for (const plan of routes) {
      const key = plan.queryIds[0];
      const offers = [...(state.offers[key] || []), ...(added[key] || [])];
      if (!offers.length) continue;
      const best = offers.reduce((a,b) => a.price <= b.price ? a : b);
      const headroom = benchmark - best.price;
      const complete = plan.railCity ? state.itineraries.filter(i => i.railCity === plan.railCity && i.date === day && i.priceComplete) : [];
      const detail = plan.railCity ? (complete.length ? '已知费用齐全的组合最低 ' + currency.format(complete.reduce((n,x) => Math.min(n,x.price),Infinity)) :
        day > P.shiftDate(dayInChina(),14) ? '铁路尚在常规预售期外' : '铁路及到机场费用另计') : '本地起飞';
      const difference = benchmark > 0 ? (headroom > 0 ? `比对照价低 ${currency.format(headroom)}，可用于${plan.railCity ? '车票、接驳及其他差额' : '附加费用'}` : `机票已${headroom === 0 ? '达到对照价' : '高出对照价 ' + currency.format(-headroom)}`) : '';
      lines.push(`<div class="gate-row"><div><b>${e(nameOf(plan.airOrigin))}起飞</b><small>${e(best.segments.map(s=>s.number).join(' → '))} · ${e(best.source)}</small></div><div><strong>${currency.format(best.price)}</strong><small>${e(detail)}</small></div><span>${e(difference)}</span></div>`);
    }
    panel.hidden = state.demo || state.savedOnly || !lines.length;
    const official = ['9C', 'IJ', 'MM', 'GK'].flatMap(carrier =>
      E.airlineLinks({carrier}).filter(row => row.label.includes('官网购票')));
    $('gate-list').innerHTML = lines.join('') + '<div class="link-row">廉航官网补查　' + links(official) + '</div>';
  }

  const signature = offer => offer.segments.map(s => [s.origin,s.destination,s.number,s.departure,s.arrival].join('|')).join('/');
  function fareButtons(item) {
    return `<div class="channel-links">${item.offers.map((offer,index) =>
      `<button type="button" class="text-button" data-channel="${e(item.id)}" data-order="${index}">比较${e(offer.segments.map(s=>s.number || s.carrier).join('＋'))}的渠道价</button>`).join('')}</div>`;
  }
  function openQuote(button) {
    const item = state.itineraries.find(x => x.id === button.dataset.channel);
    const offer = item?.offers[Number(button.dataset.order)];
    if (!offer) return;
    editing = {offer,adults:state.options.adults};
    const matches = [...Object.values(state.offers).flat(), ...state.flights.filter(x=>x.adults===editing.adults), offer].filter(x=>signature(x)===signature(offer));
    const unique = new Map(matches.map(x=>[[x.source,x.price,x.terms || '',x.baggageIncluded].join('|'),x]));
    $('fare-dialog').innerHTML = `<header><h2>同班同日比价</h2><button type="button" class="button-secondary" data-dismiss>关闭</button></header>
      <p>${e(offer.segments.map(s=>s.number+' '+s.departure+' '+s.origin+' → '+s.destination).join(' ／ '))} · ${editing.adults} 成人</p>
      ${[...unique.values()].sort((a,b)=>a.price-b.price).map(x=>`<div class="saved-row"><b>${e(x.source)}　${currency.format(x.price)}</b>　${e(x.terms || (x.baggageIncluded ? '含托运，重量待核对' : '行李条款待核对'))} ${link('核对来源',x.url)}</div>`).join('')}
      <form id="add-channel"><p>填入其他渠道结算页的全员含税金额，计入必选服务。请核对同一航班、行李重量和退改条款。</p><div class="fields data-fields">
      <label>报价来源<input name="source" required maxlength="50" placeholder="携程 / 航司官网"></label><label>实际总价 ¥<input name="price" required type="number" min="0.01" step=".01"></label><label>是否含所需托运<select name="bag"><option value="">待核对</option><option value="yes">已含</option><option value="no">未含</option></select></label><label>行李、附加费及退改条款<input name="terms" maxlength="200"></label><label>报价链接（可选）<input type="url" name="url"></label><button class="button-primary">保存并重新比价</button></div></form>`;
    $('fare-dialog').showModal();
    $('add-channel').onsubmit = event => {
      event.preventDefault();
      const f=event.target.elements;
      if (f.url.value && !E.sourceUrl(f.url.value)) { f.url.setCustomValidity('请使用 HTTPS 报价网址'); f.url.reportValidity(); f.url.setCustomValidity(''); return; }
      state.flights.push({id:crypto.randomUUID(),segments:offer.segments.map(s=>({...s})), adults:editing.adults,price:Number(f.price.value),currency:'CNY', source:f.source.value.trim(),
        terms:f.terms.value.trim(), url:f.url.value, verifiedAt:new Date().toISOString(), baggageIncluded:({yes:true,no:false})[f.bag.value]});
      persist('flights',state.flights);
      $('fare-dialog').close();
      renderRecords(); render();
    };
  }

  function seaForm() {
    const field = (name,label,type,extra='') => `<label>${label}<input type="${type}" name="${name}" required ${extra}></label>`;
    const cash = (name,label) => field(name,label,'number','min="0" step=".01"');
    const clock = (name,label) => field(name,label,'datetime-local');
    $('sea-panel').innerHTML = `<details class="manage-panel"><summary>海陆空联运 · 经山东港口、仁川飞往目的地</summary>
      <form id="sea-form" class="manage-form"><p>先核实客船是否载客，再填铁路、港口交通和船票。系统按仁川当地时间查后续航班，将可衔接的方案与当前目的地对齐。港口入境、取行李和机场值机均需预留时间。</p>
      <div class="link-row">${link('仁川港客轮及船公司', 'https://www.icpa.or.kr/icferry/meng/content/view.do?contentKey=149&menuKey=868')} ${link('威东航运', 'https://www.weidong.com/')} ${link('上海至日本客运状态', 'https://jzh.chinjif.com/tickets/ticketing/search')}</div>
      <div class="fields data-fields"><label>乘船口岸<select name="port"><option>青岛</option><option>威海</option></select></label>${clock('railDep','铁路出发（中国时间）')}${clock('railArr','抵达港口城市车站')}${cash('rail','全体铁路票价 ¥')}${field('before','下火车到登船最少分钟（含手续）','number','min="1"')}${clock('shipDep','客船离港（中国时间）')}${clock('shipArr','抵达仁川港（韩国时间）')}${cash('ship','全体船票及港务费 ¥')}${cash('ground','两端地面交通合计 ¥')}${field('after','下船至航班起飞最少分钟（含入境、接驳、值机）','number','min="1"')}${field('day','从仁川起飞日期','date')}<button class="button-primary">匹配仁川航班</button></div></form><div id="sea-result" class="recorded" aria-live="polite"></div></details>`;
    $('sea-form').onsubmit=matchSea;
  }

  async function matchSea(event) {
    event.preventDefault();
    seaController?.abort();
    const controller = new AbortController();
    seaController = controller;
    const fields = Object.fromEntries(new FormData(event.target));
    const opts = {...state.options};
    const out = $('sea-result');
    const railFrom = P.utc(fields.railDep,'TAO'), railTo=P.utc(fields.railArr,'TAO');
    const shipFrom=P.utc(fields.shipDep,'TAO'), shipTo=P.utc(fields.shipArr,'ICN');
    if (!P.cities[opts.origin]?.rail || opts.destination==='SEL' || fields.railDep.slice(0,10)!==opts.date ||
      railTo<=railFrom || shipFrom-railTo < Number(fields.before)*60000 || shipTo<=shipFrom || fields.day<fields.shipArr.slice(0,10)) {
      out.textContent='请核对主搜索出发地、出发日、铁路与船班的先后顺序，以及登船缓冲。'; return;
    }
    out.textContent='正在查询仁川起飞的航班…';
    try {
      const rows=await F.searchFlights({origin:'ICN',destination:opts.destination,date:fields.day,adults:opts.adults,mode:'free',holdBag:opts.holdBag,signal:controller.signal});
      if(controller.signal.aborted) return;
      const base=Number(fields.rail)+Number(fields.ship)+Number(fields.ground);
      const valid=rows.filter(x=>P.utc(x.segments[0].departure,'ICN')-shipTo>=Number(fields.after)*60000);
      out.innerHTML=valid.length ? valid.map(x=>{
        const first=x.segments[0], last=x.segments.at(-1);
        return `<div class="sea-match"><b>${e(nameOf(opts.origin))} → ${e(fields.port)}港 → 仁川港 → ${e(nameOf(opts.destination))}　${currency.format(base+x.price)}</b><div>铁路 ${formatDuration((railTo-railFrom)/60000)} · ${currency.format(fields.rail)} ／ 到港及候船 ${formatDuration((shipFrom-railTo)/60000)} ／ 海上 ${formatDuration((shipTo-shipFrom)/60000)} · ${currency.format(fields.ship)}</div><div>下船至起飞 ${formatDuration((P.utc(first.departure,'ICN')-shipTo)/60000)} · 两端地面交通 ${currency.format(fields.ground)} ／ ${e(x.segments.map(s=>s.number).join('＋'))} ${e(first.departure)} → ${e(last.arrival)} · ${currency.format(x.price)}</div><small>输入的铁路、客船及地面费用 ＋ Kiwi.com 航班报价 · 全程 ${formatDuration((P.utc(last.arrival,last.destination)-railFrom)/60000)}</small> ${link('核对航班',x.url)}</div>`;
      }).join(''):'这个日期没有找到满足你所填缓冲时间的航班。可改查次日。';
    } catch(error) { if(!controller.signal.aborted) out.textContent=error.message; }
  }

  document.addEventListener('DOMContentLoaded',()=>{
    seaForm();
    $('base-fare').addEventListener('input',gateways);
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-channel]');
      if(button) openQuote(button);
      if(event.target.closest('[data-dismiss]')) $('fare-dialog').close();
    });
  });
  return {starter,reset,loading,gateways,fareButtons,lcc};
})();
