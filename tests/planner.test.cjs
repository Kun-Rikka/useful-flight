'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
require('../airports-data.js');
const planner = require('../planner.js');
const { normalizeKiwiItinerary } = require('../server.js');

const request = { origin: 'NKG', destination: 'TYO', date: '2026-12-14', allowRail: true, allowSelf: true };
const plans = planner.createPlans(request);
const demo = planner.demo(plans);
const items = planner.assemble(plans, demo.flightsById, { railOptions: demo.railOptions, airportGeo: globalThis.AirportGeo });
const qingdao = items.filter(x => x.railCity === 'TAO' && x.hub === 'ICN');
const order = (collection, options) => planner.rank(collection, options).map(x => x.id);

test('elapsed stage times including buffers and layovers reconcile with trip duration', () => {
  assert.ok(qingdao.length >= 2);
  const first = planner.rank(qingdao, { mode: 'cheap' })[0];
  assert.equal(first.price, 921);
  assert.deepEqual(first.stages.map(s => s.kind), ['rail','ground','buffer','flight','layover','flight']);
  for (const item of items) {
    assert.equal(item.stages.reduce((sum, s) => sum + s.duration, 0), item.duration);
    assert.ok(item.stages.every(s => s.duration >= 0));
  }
  const rail = first.stages[0];
  assert.ok(rail.speedKmh > 0);
  assert.match(rail.speedBasis, /直线|铁路里程/);
  assert.ok(first.stages.filter(x => x.kind === 'flight').every(x => x.speedKmh > 0 && x.speedBasis));
});

test('rail-only comfort favors a sleeper and ignores every change to airline comfort', () => {
  const opts = { mode:'custom', railComfort:'prefer', airComfort:'ignore' };
  const sorted = planner.rank(qingdao, opts);
  assert.match(sorted[0].rail.seat, /卧/);
  assert.deepEqual(order(qingdao, opts), order(qingdao.map(x => ({...x, airComfort:100-x.airComfort})), opts));
  const airOnly = { mode:'custom', railComfort:'ignore', airComfort:'prefer' };
  assert.deepEqual(order(qingdao, airOnly), order(qingdao.map(x => ({...x, railComfort:100-x.railComfort})), airOnly));
});

test('rail/air routing and minimum comfort filters remain independent', () => {
  const trains = planner.rank(items, { routeKind:'rail', trainType:'普速列车', railSeat:'sleeper', railComfort:'require', airComfort:'ignore' });
  assert.ok(trains.length);
  assert.ok(trains.every(x => x.rail && /卧/.test(x.rail.seat) && x.railComfort >= 70));
  assert.ok(planner.rank(items, { routeKind:'air' }).every(x => !x.rail));
  assert.equal(planner.rank([{ ...items[0], airComfort:99, airComfortKnown:false }], { airComfort:'require' }).length, 0);
});

test('single through-fare is not assigned to individual flight segments', () => {
  const item = items.find(x => x.offers.length === 1 && x.segments.length > 1);
  assert.ok(item);
  const stages = item.stages.filter(x => x.kind === 'flight');
  assert.ok(stages.every(s => s.price === null && s.fare.scope === 'through' && s.fare.amount === item.offers[0].price));
});

test('Kiwi provider preserves queried party price, local times, and booking-site provenance', () => {
  const segments = [{from:'NKG',to:'NRT',departureTime:'2026-12-14T08:30:00',arrivalTime:'2026-12-14T12:20:00',
    durationSeconds:10200,carrier:'MU',carrierName:'China Eastern',flightNumber:'MU123'}];
  const offer = {tripType:'oneway',price:2300,outbound:{segments},bookingUrl:'https://www.kiwi.com/en/booking/'};
  const q = {adults:2,date:request.date,departureIds:['NKG'],arrivalIds:['HND','NRT'],stops:1};
  const result = normalizeKiwiItinerary(offer,q,'2026-12-02T00:00:00Z');
  assert.equal(result.price,2300);
  assert.equal(result.adults,2);
  assert.equal(result.segments[0].arrival,'2026-12-14 12:20');
  assert.equal(normalizeKiwiItinerary(offer,{...q,arrivalIds:['ICN']},''),null);
  assert.equal(normalizeKiwiItinerary({...offer,bookingUrl:'https://example.com/'},q,'').url,undefined);
});

test('separate fare connection spanning 20h45 honors configured maximum', () => {
  const ps = planner.createPlans({origin:'NKG', destination:'TYO', date:'2027-04-03', allowRail:false, allowSelf:true, hubs:['HKG']});
  const segments = [
    {origin:'NKG', destination:'HKG', number:'HX221', carrier:'HX', departure:'2027-04-03 08:35', arrival:'2027-04-03 11:20'},
    {origin:'HKG', destination:'NRT', number:'HX604', carrier:'HX', departure:'2027-04-04 08:05', arrival:'2027-04-04 13:55'}
  ];
  const quotes = planner.manualOffers(ps, segments.map(segment=>({segments:[segment],price:100,currency:'CNY'})));
  const valid = planner.assemble(ps,quotes).find(item=>item.selfTransfer);
  assert.equal(valid.duration,28*60+20);
  assert.equal(valid.stages.find(s=>s.kind==='layover').duration,20*60+45);
  assert.ok(!planner.assemble(ps,quotes,{maxSelfMinutes:1200}).some(item=>item.selfTransfer));
});
