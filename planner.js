(function (root) {
  'use strict';

  const cities = {
    NKG: { name: '南京', airports: ['NKG'], offset: 480, rail: ['TAO', 'SHA', 'HGH', 'WUX', 'HFE'] },
    SHA: { name: '上海', airports: ['PVG', 'SHA'], offset: 480, rail: ['HGH', 'NKG', 'WUX', 'TAO', 'NGB'] },
    TAO: { name: '青岛', airports: ['TAO'], offset: 480, rail: ['TNA', 'NKG', 'BJS', 'TSN', 'SHA'] },
    HGH: { name: '杭州', airports: ['HGH'], offset: 480, rail: ['SHA', 'NKG', 'NGB', 'WUX', 'HFE'] },
    BJS: { name: '北京', airports: ['PEK', 'PKX'], offset: 480, rail: ['TSN', 'TNA', 'TAO', 'SJW'] },
    CAN: { name: '广州', airports: ['CAN'], offset: 480, rail: ['SZX', 'HKG', 'CSX', 'XMN', 'NNG'] },
    SZX: { name: '深圳', airports: ['SZX'], offset: 480, rail: ['CAN', 'HKG', 'XMN', 'CSX'] },
    CTU: { name: '成都', airports: ['TFU', 'CTU'], offset: 480, rail: ['CKG', 'KWE', 'XIY', 'KMG'] },
    CKG: { name: '重庆', airports: ['CKG'], offset: 480, rail: ['CTU', 'KWE', 'KMG', 'CSX'] },
    WUH: { name: '武汉', airports: ['WUH'], offset: 480, rail: ['CSX', 'HFE', 'NKG', 'CGO', 'SHA'] },
    XIY: { name: '西安', airports: ['XIY'], offset: 480, rail: ['CGO', 'CTU', 'CKG', 'WUH'] },
    XMN: { name: '厦门', airports: ['XMN'], offset: 480, rail: ['FOC', 'SZX', 'CAN', 'HGH'] },
    FOC: { name: '福州', airports: ['FOC'], offset: 480, rail: ['XMN', 'HGH', 'NGB', 'SHA'] },
    CSX: { name: '长沙', airports: ['CSX'], offset: 480, rail: ['WUH', 'CAN', 'SZX', 'KWE'] },
    KMG: { name: '昆明', airports: ['KMG'], offset: 480, rail: ['KWE', 'NNG', 'CKG', 'CTU'] },
    CGO: { name: '郑州', airports: ['CGO'], offset: 480, rail: ['XIY', 'WUH', 'TNA', 'BJS'] },
    TNA: { name: '济南', airports: ['TNA'], offset: 480, rail: ['TAO', 'BJS', 'TSN', 'NKG', 'CGO'] },
    TSN: { name: '天津', airports: ['TSN'], offset: 480, rail: ['BJS', 'TNA', 'TAO', 'SJW'] },
    HFE: { name: '合肥', airports: ['HFE'], offset: 480, rail: ['NKG', 'SHA', 'WUH', 'HGH', 'TAO'] },
    WUX: { name: '无锡', airports: ['WUX'], offset: 480, rail: ['SHA', 'NKG', 'HGH', 'TAO'] },
    NGB: { name: '宁波', airports: ['NGB'], offset: 480, rail: ['HGH', 'SHA', 'FOC', 'NKG'] },
    DLC: { name: '大连', airports: ['DLC'], offset: 480, rail: ['SHE', 'TSN', 'BJS'] },
    SHE: { name: '沈阳', airports: ['SHE'], offset: 480, rail: ['DLC', 'HRB', 'BJS', 'TSN'] },
    HRB: { name: '哈尔滨', airports: ['HRB'], offset: 480, rail: ['SHE', 'DLC', 'BJS'] },
    KWE: { name: '贵阳', airports: ['KWE'], offset: 480, rail: ['KMG', 'CKG', 'CSX', 'CAN'] },
    NNG: { name: '南宁', airports: ['NNG'], offset: 480, rail: ['CAN', 'KMG', 'KWE', 'SZX'] },
    SJW: { name: '石家庄', airports: ['SJW'], offset: 480, rail: ['BJS', 'TSN', 'TNA', 'CGO'] },
    HKG: { name: '香港', airports: ['HKG'], offset: 480, rail: ['SZX', 'CAN'] },
    MFM: { name: '澳门', airports: ['MFM'], offset: 480 },
    TPE: { name: '台北', airports: ['TPE', 'TSA'], offset: 480 },
    KHH: { name: '高雄', airports: ['KHH'], offset: 480 },
    TYO: { name: '东京', airports: ['NRT', 'HND'], offset: 540 },
    OSA: { name: '大阪', airports: ['KIX', 'ITM', 'UKB'], offset: 540 },
    NGO: { name: '名古屋', airports: ['NGO', 'NKM'], offset: 540 },
    FUK: { name: '福冈', airports: ['FUK'], offset: 540 },
    CTS: { name: '札幌', airports: ['CTS', 'OKD'], offset: 540 },
    OKA: { name: '冲绳（那霸）', airports: ['OKA'], offset: 540 },
    SEL: { name: '首尔', airports: ['ICN', 'GMP'], offset: 540 },
    PUS: { name: '釜山', airports: ['PUS'], offset: 540 },
    CJU: { name: '济州', airports: ['CJU'], offset: 540 },
    BKK: { name: '曼谷', airports: ['BKK', 'DMK'], offset: 420 },
    SIN: { name: '新加坡', airports: ['SIN'], offset: 480 },
    KUL: { name: '吉隆坡', airports: ['KUL', 'SZB'], offset: 480 },
    SGN: { name: '胡志明市', airports: ['SGN'], offset: 420 },
    HAN: { name: '河内', airports: ['HAN'], offset: 420 },
    MNL: { name: '马尼拉', airports: ['MNL'], offset: 480 },
    DAD: { name: '岘港', airports: ['DAD'], offset: 420 },
    CEB: { name: '宿务', airports: ['CEB'], offset: 480 },
    DPS: { name: '巴厘岛', airports: ['DPS'], offset: 480 },
    JKT: { name: '雅加达', airports: ['CGK', 'HLP'], offset: 420 },
    HKT: { name: '普吉', airports: ['HKT'], offset: 420 }
  };

  const airportNames = {
    NKG: '南京禄口', TAO: '青岛胶东', PVG: '上海浦东', SHA: '上海虹桥', HGH: '杭州萧山', WUX: '苏南硕放',
    PEK: '北京首都', PKX: '北京大兴', NRT: '东京成田', HND: '东京羽田', ICN: '首尔仁川', GMP: '首尔金浦',
    KIX: '关西国际', ITM: '大阪伊丹', UKB: '神户', TFU: '成都天府', CTU: '成都双流', TPE: '台湾桃园',
    TSA: '台北松山', BKK: '曼谷素万那普', DMK: '曼谷廊曼', NGO: '中部国际', CTS: '新千岁'
  };

  const airports = Object.fromEntries(Object.entries(cities).flatMap(([key, city]) =>
    city.airports.map(code => [code, { name: airportNames[code] || city.name, city: key, offset: city.offset }])
  ));

  const lowCostCodes = new Set(['9C', 'IJ', 'MM', 'GK', 'ZG', '7C', 'LJ', 'TW', 'BX', 'ZE', 'RS', 'RF', 'YP',
    'UO', 'IT', 'GS', 'PN', 'KN', 'AQ', 'JD', 'TR', 'AK', 'D7', 'FD', 'XJ', 'QZ', 'Z2', 'VJ', 'VZ', '5J', 'SL', 'DD', 'JQ', '3K']);
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const localDateTime = /^(\d{4}-\d{2}-\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/;
  const minute = 60000;
  const seatScores = {
    '无座': 16, '硬座': 53, '软座': 64, '二等座': 72, '一等座': 82, '商务座': 93,
    '硬卧': 83, '软卧': 91, '二等卧': 86, '一等卧': 93, '动卧': 85, '高级软卧': 96
  };

  const groundRoutes = {
    '青岛机场:TAO': { minutes: 25, price: 0, mode: '步行', url: 'https://www.qingdao.gov.cn/ywdt/zwyw/202108/t20210810_3211704.shtml' },
    '青岛北:TAO': { minutes: 65, price: 7, mode: '地铁8号线', from: '06:30', until: '21:30', url: 'https://www.qingdao.gov.cn/ywdt/tpxw/202512/t20251216_10407127.shtml' },
    '青岛:TAO': { minutes: 95, price: 10, mode: '地铁1号线换8号线', from: '06:45', until: '20:45', url: 'https://www.qingdao.gov.cn/ywdt/tpxw/202512/t20251216_10407127.shtml' },
    '上海虹桥:PVG': { minutes: 75, price: 26, mode: '机场联络线', from: '05:30', until: '21:15', url: 'https://english.shanghai.gov.cn/en-Transportation/20241231/f66f14bbd4b549ab88e6f3aec375790c.html' },
    '上海虹桥:SHA': { minutes: 40, price: 0, mode: '步行及航站楼接驳', url: 'https://www.shanghai.gov.cn/nw4411/20241228/01a8626719e143c3866317803b03ef6e.html?siteId=1' },
    '杭州东:HGH': { minutes: 65, price: null, mode: '地铁19号线', from: '06:30', until: '21:30', url: 'https://www.hzairport.com/mobile/guide/subway.html' },
    '杭州西:HGH': { minutes: 100, price: null, mode: '地铁19号线', from: '06:30', until: '20:45', url: 'https://www.hzairport.com/mobile/guide/subway.html' }
  };

  function codeOf(value) {
    if (typeof value !== 'string') return '';
    const code = value.trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(code)) return code;
    return Object.keys(cities).find(key => cities[key].name === value.trim()) || '';
  }

  function cityOf(code) {
    return airports[code]?.city || code;
  }

  function matches(code, airport) {
    return code === airport || Boolean(cities[code]?.airports.includes(airport));
  }

  function shiftDate(date, days) {
    if (typeof date !== 'string' || !datePattern.test(date)) return '';
    const time = Date.parse(`${date}T00:00:00Z`);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return '';
    return new Date(time + days * 86400000).toISOString().slice(0, 10);
  }

  function createPlans(options) {
    const origin = codeOf(options.origin);
    const destination = codeOf(options.destination);
    const date = shiftDate(options.date, 0);
    if (!origin || !destination || cityOf(origin) === cityOf(destination) || !date) return { queries: [], plans: [] };

    const flex = Math.min(3, Math.max(0, Math.trunc(Number(options.flexDays) || 0)));
    const requestedDays = [0];
    for (let offset = 1; offset <= flex; offset += 1) requestedDays.push(-offset, offset);
    const railNeighbors = options.railCities || cities[cityOf(origin)]?.rail || [];
    const railCities = options.allowRail === false ? [] : [...new Set(railNeighbors.map(codeOf))]
      .filter(code => code && cityOf(code) !== cityOf(origin) && cityOf(code) !== cityOf(destination))
      .slice(0, Math.max(0, options.maxRailCities ?? 3));
    const defaultHubs = ['ICN', 'HKG', 'PVG', 'KIX', 'TPE', 'SIN', 'BKK'];
    const hubs = [...new Set((options.hubs || defaultHubs).map(codeOf))].filter(Boolean);
    const limitHubs = Math.max(0, options.maxHubs ?? 2);
    const queries = new Map();
    const plans = [];

    function query(from, to, day, stops) {
      const id = [from, to, day, stops].join(':');
      queries.set(id, { id, origin: from, destination: to, date: day, stops });
      return id;
    }

    for (const offset of requestedDays) {
      const journeyDate = shiftDate(date, offset);
      for (const railCity of [null, ...railCities]) {
        const airOrigin = railCity || origin;
        for (const railOffset of railCity && options.railNextDay ? [0, 1] : [0]) {
          const airDate = shiftDate(journeyDate, railOffset);
          const base = { origin, destination, date: journeyDate, airDate, airOrigin, railCity, hub: null };
          const kind = railCity ? 'rail-air' : 'air';
          const id = [kind, origin, destination, journeyDate, airOrigin, airDate].join(':');
          plans.push({ ...base, id, kind, queryIds: [query(airOrigin, destination, airDate, 0)] });

          if (options.allowSelf === false) continue;
          const candidates = hubs.filter(hub => cityOf(hub) !== cityOf(airOrigin) && cityOf(hub) !== cityOf(destination));
          for (const hub of candidates.slice(0, limitHubs)) {
            const first = query(airOrigin, hub, airDate, 1);
            const second = [query(hub, destination, airDate, 1)];
            if (options.selfNextDay !== false) second.push(query(hub, destination, shiftDate(airDate, 1), 1));
            const splitKind = railCity ? 'rail-self' : 'self';
            plans.push({ ...base, id: `${id}:${hub}`, kind: splitKind, hub, queryIds: [first, ...second] });
          }
        }
      }
    }
    return { queries: Array.from(queries.values()), plans };
  }

  function wallTime(value) {
    if (typeof value !== 'string' || !localDateTime.test(value) || !shiftDate(value.slice(0, 10), 0)) return NaN;
    return Date.parse(`${value.replace(' ', 'T')}Z`);
  }

  function timeAt(value, code) {
    if (typeof value !== 'string') return NaN;
    if (/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return Date.parse(value);
    const offset = airports[code]?.offset ?? cities[code]?.offset;
    return Number.isFinite(offset) ? wallTime(value) - offset * minute : NaN;
  }

  function localAt(value, code) {
    const offset = airports[code]?.offset ?? cities[code]?.offset;
    return Number.isFinite(offset) ? new Date(value + offset * minute).toISOString().slice(0, 16) : new Date(value).toISOString();
  }

  function amount(value) {
    if (value === null || value === '' || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  }

  function estimateRailAccess(station, airport, arrival) {
    const key = `${String(station || '').trim().replace(/站$/, '')}:${codeOf(airport)}`;
    const route = groundRoutes[key];
    if (!route) return null;
    const clock = arrival?.slice(11, 16);
    if (route.from && (!clock || clock < route.from || clock > route.until)) return null;
    return { ...route, estimated: true };
  }

  function normalizeOffer(offer, query) {
    if (!offer || amount(offer.price) === null || !Array.isArray(offer.segments) || !offer.segments.length) return null;
    if (offer.currency && String(offer.currency).toUpperCase() !== 'CNY') return null;
    if (query.stops === 1 && offer.segments.length !== 1) return null;
    const first = offer.segments[0];
    const last = offer.segments.at(-1);
    if (!matches(query.origin, first.origin) || !matches(query.destination, last.destination) || first.departure?.slice(0, 10) !== query.date) return null;

    const segments = [];
    for (const segment of offer.segments) {
      const previous = segments.at(-1);
      let departureTime = timeAt(segment.departure, segment.origin);
      let arrivalTime = timeAt(segment.arrival, segment.destination);
      const flightDuration = amount(segment.duration);
      if (!Number.isFinite(departureTime) && previous?.destination === segment.origin) {
        const difference = wallTime(segment.departure) - wallTime(previous.arrival);
        if (Number.isFinite(difference)) departureTime = previous.arrivalTime + difference;
      }
      if ((!Number.isFinite(departureTime) || !Number.isFinite(arrivalTime)) && flightDuration > 0) {
        if (Number.isFinite(departureTime)) arrivalTime = departureTime + flightDuration * minute;
        if (Number.isFinite(arrivalTime)) departureTime = arrivalTime - flightDuration * minute;
      }
      if (!Number.isFinite(departureTime) || !Number.isFinite(arrivalTime) || arrivalTime <= departureTime) return null;
      if (previous && departureTime <= previous.arrivalTime) return null;
      const carrier = String(segment.carrier || segment.number || '').trim().slice(0, 2).toUpperCase();
      segments.push({ ...segment, carrier, departureTime, arrivalTime,
        duration: (arrivalTime - departureTime) / minute, isLowCost: segment.isLowCost ?? lowCostCodes.has(carrier) });
    }
    return { ...offer, price: amount(offer.price), segments };
  }

  function manualOffers(planSet, offers) {
    const indexed = Object.fromEntries(planSet.queries.map(query => [query.id, []]));
    for (const query of planSet.queries) {
      for (const offer of offers || []) {
        if (normalizeOffer(offer, query)) indexed[query.id].push(offer);
      }
    }
    return indexed;
  }

  function matchRail(plan, railOptions, segments, minRailMinutes, options) {
    const first = segments[0];
    const matches = [];
    for (const rail of railOptions) {
      if (cityOf(codeOf(rail.origin)) !== cityOf(plan.origin) || cityOf(codeOf(rail.destination)) !== cityOf(plan.railCity)) continue;
      if (rail.departure?.slice(0, 10) !== plan.date) continue;
      if (rail.airport && codeOf(rail.airport) !== first.origin) continue;
      const departureTime = timeAt(rail.departure, codeOf(rail.origin));
      const arrivalTime = timeAt(rail.arrival, codeOf(rail.destination));
      const transfer = options.railAirportTransfers?.[`${rail.destinationStation}:${first.origin}`]
        ?? options.railAirportTransfers?.[first.origin]
        ?? (options.estimateGround === true ? estimateRailAccess(rail.destinationStation, first.origin, rail.arrival) : null);
      const groundMinutes = amount(rail.groundMinutes ?? transfer?.minutes);
      const price = amount(rail.price);
      const groundEstimated = Boolean(rail.groundEstimated || (transfer?.estimated && (rail.groundMinutes == null || rail.groundPrice == null)));
      const transferPrice = amount(transfer?.price);
      const groundPrice = amount(rail.groundPrice) ?? (transferPrice === null ? null : transferPrice * (groundEstimated ? (amount(options.adults) || 1) : 1));
      if (price === null || groundMinutes === null || !Number.isFinite(departureTime) || !Number.isFinite(arrivalTime)) continue;
      if (arrivalTime <= departureTime || (first.departureTime - arrivalTime) / minute < minRailMinutes + groundMinutes) continue;
      matches.push({ ...rail, departureTime, arrivalTime, price, groundMinutes, groundPrice, groundEstimated, groundAccess: rail.groundAccess ?? transfer });
    }
    return matches;
  }

  function comfortScore(value) {
    return Math.round(Math.max(0, Math.min(100, value)));
  }

  function railSeatScore(rail) {
    const seat = Object.keys(seatScores).find(type => String(rail.seat || '').startsWith(type));
    if (!seat) return null;
    const hours = (rail.arrivalTime - rail.departureTime) / 3600000;
    const nightJourney = Number(rail.departure.slice(11, 13)) < 6 || Number(rail.departure.slice(11, 13)) >= 22
      || rail.arrival.slice(0, 10) !== rail.departure.slice(0, 10);
    const sittingPenalty = seat.includes('卧') ? 0 : Math.min(18, Math.max(0, hours - 2) * 2.5) + (nightJourney ? 9 : 0);
    return comfortScore(seatScores[seat] - sittingPenalty);
  }

  function trainType(number) {
    const code = String(number || '').trim().toUpperCase();
    if (code.startsWith('G')) return '高铁';
    if (code.startsWith('D')) return '动车';
    if (code.startsWith('C')) return '城际';
    if (/^[KTZ]|^\d/.test(code)) return '普速列车';
    return '铁路';
  }

  function flightCabin(segment, review) {
    const legroom = amount(segment.legroom);
    const rating = Number.isFinite(review?.rating) ? review.rating : null;
    const score = comfortScore(74 + (legroom === null ? 0 : (legroom - 30) * 5) + (rating === null ? 0 : (rating - 3.5) * 8));
    const covered = legroom !== null || rating !== null;
    return { score, covered, note: [legroom !== null ? `座距 ${legroom} 英寸` : '',
      rating !== null ? `乘客评价 ${rating}/5，${review.count || 0} 个样本` : ''].filter(Boolean).join(' · ') || '暂无可用座距或匹配评价' };
  }

  function flightComfort(segments, cabins, waitMinutes, selfTransfer, airportChange) {
    const minutes = segments.reduce((sum, segment) => sum + segment.duration, 0);
    const cabinAverage = segments.reduce((sum, segment, index) => sum + segment.duration * cabins[index].score, 0) / minutes;
    const nightFlight = segments.some(segment => Number(segment.departure.slice(11, 13)) < 6
      || Number(segment.departure.slice(11, 13)) >= 23 || segment.departure.slice(0, 10) !== segment.arrival.slice(0, 10));
    return comfortScore(cabinAverage - 5 * (segments.length - 1) - (selfTransfer ? 12 : 0)
      - (airportChange ? 12 : 0) - (nightFlight ? 8 : 0) - Math.min(16, waitMinutes / 30));
  }

  function flightDistance(origin, destination, geography) {
    const first = geography?.[origin];
    const second = geography?.[destination];
    if (![first, second].every(point => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1])
      && Math.abs(point[0]) <= 90 && Math.abs(point[1]) <= 180)) return null;
    const rad = Math.PI / 180;
    const [lat1, lon1] = first.map(value => value * rad);
    const [lat2, lon2] = second.map(value => value * rad);
    const a = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2;
    return 6371.009 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
  }

  function journeyStage(data) {
    const duration = (data.arrivalTime - data.departureTime) / minute;
    const distance = amount(data.distanceKm);
    return { source: '', url: '', comfort: null, comfortNote: '', price: null, priceNote: '', speedBasis: '', ...data,
      duration, distanceKm: distance === null ? null : Math.round(distance),
      speedKmh: distance > 0 && duration > 0 ? Math.round(distance * 60 / duration) : null };
  }

  function journeyStages(offers, rail, context) {
    const { segments, prices, minRailMinutes, reviews, cabins, railComfort, distanceBetween } = context;
    const stages = [];
    if (rail) {
      const first = segments[0];
      const originStation = rail.originStation || cities[rail.origin]?.name || rail.origin;
      const destinationStation = rail.destinationStation || cities[rail.destination]?.name || rail.destination;
      if (prices.accessMinutes > 0) {
        const departureTime = rail.departureTime - prices.accessMinutes * minute;
        stages.push(journeyStage({ kind: 'rail-access', label: '出发地到车站', origin: '出发地', destination: originStation,
          departure: localAt(departureTime, rail.origin), arrival: rail.departure, departureTime, arrivalTime: rail.departureTime,
          price: prices.accessPrice, priceNote: prices.accessPrice === null ? '赴车站费用待确认' : '', source: '手动录入' }));
      }
      const trackKm = rail.distanceSource || rail.distanceBasis ? amount(rail.distanceKm) : null;
      const start = String(rail.originStation || '').trim().replace(/站$/, '');
      const end = String(rail.destinationStation || '').trim().replace(/站$/, '');
      const railDistance = trackKm ?? flightDistance(start, end, globalThis.StationGeo);
      stages.push(journeyStage({ kind: 'rail', label: trainType(rail.number), origin: originStation, destination: destinationStation,
        departure: rail.departure, arrival: rail.arrival, departureTime: rail.departureTime, arrivalTime: rail.arrivalTime,
        price: rail.price, comfort: railComfort, comfortNote: rail.seat ? `席别 ${rail.seat}` : '席别待确认',
        source: rail.source, url: rail.url, distanceKm: railDistance,
        speedBasis: trackKm ? `铁路里程 ÷ 计划行驶用时 · ${rail.distanceBasis || '来源见链接'}`
          : railDistance ? '两车站直线距离 ÷ 计划乘车用时（含途中停站）' : '',
        distanceSource: rail.distanceSource || (railDistance ? 'https://github.com/wensimehrp/chinese-railway-gtfs' : ''), rail }));

      const groundArrivalTime = rail.arrivalTime + rail.groundMinutes * minute;
      const groundArrival = localAt(groundArrivalTime, first.origin);
      const groundDistance = rail.groundAccess?.distanceSource || rail.groundAccess?.distanceBasis ? amount(rail.groundAccess.distanceKm) : null;
      stages.push(journeyStage({ kind: 'ground', label: '车站到机场', origin: destinationStation, destination: first.origin,
        departure: rail.arrival, arrival: groundArrival, departureTime: rail.arrivalTime, arrivalTime: groundArrivalTime,
        price: rail.groundPrice, priceNote: rail.groundPrice === null ? '接驳费待确认' : rail.groundEstimated ? '接驳费用估算' : '',
        comfortNote: rail.groundAccess?.mode || '按填写的接驳时间计算', estimated: rail.groundEstimated,
        source: rail.groundAccess?.mode || '手动录入', url: rail.groundAccess?.url,
        distanceKm: groundDistance, distanceSource: rail.groundAccess?.distanceSource,
        speedBasis: groundDistance ? `接驳路线里程 ÷ 接驳用时 · ${rail.groundAccess.distanceBasis || '来源见链接'}` : '' }));
      stages.push(journeyStage({ kind: 'buffer', label: '乘机预留时间', origin: first.origin, destination: first.origin,
        departure: groundArrival, arrival: first.departure, departureTime: groundArrivalTime, arrivalTime: first.departureTime,
        minBufferMinutes: minRailMinutes, comfortNote: `计入值机和安检，筛选至少 ${minRailMinutes} 分钟` }));
    }

    let previous = null;
    let index = 0;
    offers.forEach((offer, fareIndex) => {
      const through = offer.segments.length > 1;
      const fare = { index: fareIndex, amount: offer.price, scope: through ? 'through' : 'segment', allocated: !through };
      offer.segments.forEach((segment, withinOffer) => {
        if (previous) {
          const connection = !withinOffer || offer.protected === false ? 'separate' : offer.protected === true ? 'protected' : 'unknown';
          const label = { separate: '分票转机', protected: '联程转机', unknown: '同一报价转机' }[connection];
          const comfortNote = { separate: '核对行李重托、过境和误机责任', protected: '转机权益以出票条款为准', unknown: '联程保障和行李直挂待核对' }[connection];
          stages.push(journeyStage({ kind: 'layover', label, connection, origin: previous.destination, destination: segment.origin,
            departure: previous.arrival, arrival: segment.departure, departureTime: previous.arrivalTime, arrivalTime: segment.departureTime,
            comfortNote }));
        }

        const distanceKm = distanceBetween(segment.origin, segment.destination);
        stages.push(journeyStage({ kind: 'flight', label: '航班', origin: segment.origin, destination: segment.destination,
          departure: segment.departure, arrival: segment.arrival, departureTime: segment.departureTime, arrivalTime: segment.arrivalTime,
          price: through ? null : offer.price, priceNote: through ? '同笔航班总价未按航段分摊' : '', fare, segment, segmentIndex: index,
          comfort: cabins[index].covered ? cabins[index].score : null, comfortNote: cabins[index].note, review: reviews[index],
          source: offer.source, url: offer.url, distanceKm, speedBasis: distanceKm ? '两机场大圆距离 ÷ 计划航段用时' : '' }));
        previous = segment;
        index += 1;
      });
    });
    return stages;
  }

  function buildItinerary(plan, offers, rail, options) {
    const segments = offers.flatMap(offer => offer.segments);
    const first = segments[0];
    const last = segments.at(-1);
    const accessMinutes = rail ? amount(rail.accessMinutes ?? options.railAccessMinutes) ?? 0 : 0;
    const accessPrice = rail ? amount(rail.accessPrice ?? options.railAccessPrice) ?? (accessMinutes > 0 ? null : 0) : 0;
    const departureTime = rail ? rail.departureTime - accessMinutes * minute : first.departureTime;
    const departure = accessMinutes > 0 ? localAt(departureTime, rail.origin) : rail?.departure ?? first.departure;
    const duration = (last.arrivalTime - departureTime) / minute;
    const waitMinutes = segments.slice(1).reduce((total, segment, index) => total + (segment.departureTime - segments[index].arrivalTime) / minute, 0);
    const lowCostCount = segments.filter(segment => segment.isLowCost).length;
    const selfTransfer = offers.length > 1 || offers.some(offer => offer.protected === false);
    const protection = selfTransfer ? 'separate' : segments.length === 1 ? 'direct'
      : offers.every(offer => offer.protected === true) ? 'protected' : 'unknown';
    const airportChange = segments.slice(1).some((segment, index) => segment.origin !== segments[index].destination);
    const overnight = segments.some((segment, index) => segment.departure.slice(0, 10) !== segment.arrival.slice(0, 10)
      || (index > 0 && segment.departure.slice(0, 10) !== segments[index - 1].arrival.slice(0, 10)))
      || Boolean(rail && departure.slice(0, 10) !== first.departure.slice(0, 10));
    const airPrice = offers.reduce((total, offer) => total + offer.price, 0);
    const knownBaggageFee = amount(options.baggageFee);
    const needsBaggage = Number(options.checkedBags) > 0;
    const baggageFee = knownBaggageFee ?? (!needsBaggage || offers.every(offer => offer.baggageIncluded === true) ? 0 : null);
    const extraCost = amount(options.extraCost) ?? 0;
    const priceComplete = baggageFee !== null && accessPrice !== null && (!rail || (rail.groundPrice !== null && !rail.groundEstimated))
      && (!airportChange || amount(options.extraCost) !== null);
    const price = Math.round((airPrice + (rail?.price ?? 0) + (rail?.groundPrice ?? 0) + (accessPrice ?? 0) + (baggageFee ?? 0) + extraCost) * 100) / 100;
    const review = options.reviewSummary(segments);
    const reviews = segments.map(segment => segments.length === 1 ? review : options.reviewSummary([segment]));
    const cabins = segments.map((segment, index) => flightCabin(segment, reviews[index]));
    const railComfort = rail ? railSeatScore(rail) : null;
    const airComfort = flightComfort(segments, cabins, waitMinutes, selfTransfer, airportChange);
    const airComfortKnown = cabins.every(cabin => cabin.covered);
    const comfort = rail ? comfortScore((railComfort ?? 70) * 0.5 + airComfort * 0.5) : airComfort;
    const stages = journeyStages(offers, rail, { segments, reviews, cabins, railComfort,
      prices: { accessMinutes, accessPrice }, minRailMinutes: options.minRailMinutes, distanceBetween: options.distanceBetween });
    const warnings = [];
    if (rail) warnings.push('火车和航班分别购买。请核对车站、机场和进站时间。');
    if (selfTransfer) warnings.push('航班分开出票，先核对每段余票、行李重托、过境要求和误机责任。');
    if (protection === 'unknown') warnings.push('联程保障和行李直挂待出票方确认。');
    if (airportChange) warnings.push('需要更换机场，请核对接驳耗时、费用和入境要求。');
    if (overnight) warnings.push('行程包含跨夜交通或候车转机。');
    if (baggageFee === null) warnings.push('托运行李费待核对，总价只含已知金额。');
    if (rail && rail.groundPrice === null) warnings.push('车站到机场的接驳费待核对。');
    if (rail?.groundEstimated) warnings.push('车站到机场的时间或费用采用接驳估算，请复核首末班和实际耗时。');
    if (accessPrice === null) warnings.push('出发地到车站的费用待确认。');
    const id = [plan.origin, plan.destination, selfTransfer, rail?.number, rail?.originStation, rail?.destinationStation, rail?.departure, rail?.arrival, rail?.seat,
      ...segments.map(segment => [segment.number || segment.carrier, segment.origin, segment.destination, segment.departure, segment.arrival].join('-'))].join('|');
    return { id, planId: plan.id, planIds: [plan.id], kind: plan.kind, origin: plan.origin, destination: plan.destination,
      date: plan.date, railCity: plan.railCity, hub: plan.hub, rail, offers, segments, price, airPrice, baggageFee, extraCost,
      priceComplete, duration, waitMinutes, stops: segments.length - 1, isLowCost: lowCostCount > 0, lowCostCount,
      protection, protectionUnknown: protection === 'unknown', selfTransfer, overnight, airportChange, warnings,
      departure, arrival: last.arrival, departureTime, arrivalTime: last.arrivalTime, railAccessMinutes: accessMinutes, railAccessPrice: accessPrice,
      currency: 'CNY', stages, comfort, railComfort, airComfort, airComfortKnown, review,
      source: [...new Set(offers.map(offer => offer.source).filter(Boolean))].join(' + ') };
  }

  function railKey(origin, destination, date) {
    return `${cityOf(codeOf(origin))}:${cityOf(codeOf(destination))}:${date}`;
  }

  function firstAtOrAfter(offers, target) {
    let left = 0;
    let right = offers.length;
    while (left < right) {
      const middle = (left + right) >>> 1;
      if (offers[middle].segments[0].departureTime < target) left = middle + 1;
      else right = middle;
    }
    return left;
  }

  function assemble(planSet, flightsById, options = {}) {
    const minSelfMinutes = Math.max(0, amount(options.minSelfMinutes) ?? 240);
    const maxSelfMinutes = Math.max(minSelfMinutes, amount(options.maxSelfMinutes) ?? 1200);
    const minRailMinutes = Math.max(0, amount(options.minRailMinutes) ?? 150);
    const railByRoute = new Map();
    for (const rail of options.railOptions || []) {
      const key = railKey(rail.origin, rail.destination, rail.departure?.slice(0, 10));
      if (!railByRoute.has(key)) railByRoute.set(key, []);
      railByRoute.get(key).push(rail);
    }
    const reviewCache = new Map();
    function reviewSummary(segments) {
      if (typeof options.reviewSummary !== 'function') return null;
      const key = segments.map(({ carrier, number, airline, origin, destination, cabin }) => [carrier, number, airline, origin, destination, cabin].join('|')).join('\n');
      if (!reviewCache.has(key)) reviewCache.set(key, options.reviewSummary(segments));
      return reviewCache.get(key);
    }
    const airportGeo = options.airportGeo ?? globalThis.AirportGeo;
    const distanceCache = new Map();
    function distanceBetween(origin, destination) {
      const pair = `${origin}:${destination}`;
      if (!distanceCache.has(pair)) distanceCache.set(pair, flightDistance(origin, destination, airportGeo));
      return distanceCache.get(pair);
    }
    const itineraryOptions = { ...options, reviewSummary, minRailMinutes, distanceBetween };
    const offersById = new Map();
    for (const query of planSet.queries) {
      const offers = flightsById instanceof Map ? flightsById.get(query.id) : flightsById?.[query.id];
      const normalized = (offers || []).map(offer => normalizeOffer(offer, query)).filter(Boolean);
      offersById.set(query.id, normalized);
    }
    const itineraries = new Map();
    const railMatchCache = new Map();

    function getRailMatches(plan, segments) {
      if (!plan.railCity) return [null];
      const route = railKey(plan.origin, plan.railCity, plan.date);
      const first = segments[0];
      const key = `${route}:${first.origin}:${first.departureTime}`;
      if (!railMatchCache.has(key)) {
        railMatchCache.set(key, matchRail(plan, railByRoute.get(route) || [], segments, minRailMinutes, options));
      }
      return railMatchCache.get(key);
    }

    function add(plan, offers) {
      const segments = offers.flatMap(offer => offer.segments);
      if (options.allowSelf === false && (offers.length > 1 || offers.some(offer => offer.protected === false))) return;
      if (segments.slice(1).some((segment, index) => segment.origin !== segments[index].destination) && options.allowAirportChange !== true) return;
      for (const rail of getRailMatches(plan, segments)) {
        const itinerary = buildItinerary(plan, offers, rail, itineraryOptions);
        const old = itineraries.get(itinerary.id);
        if (old) itinerary.planIds = [...new Set([...old.planIds, itinerary.planId])];
        if (!old || (itinerary.priceComplete && !old.priceComplete)
          || (itinerary.priceComplete === old.priceComplete && itinerary.price < old.price)) {
          itineraries.set(itinerary.id, itinerary);
        } else {
          old.planIds = itinerary.planIds;
        }
      }
    }

    for (const plan of planSet.plans) {
      const [firstId, ...secondIds] = plan.queryIds;
      const firstOffers = offersById.get(firstId) || [];
      if (!plan.hub) {
        for (const offer of firstOffers) add(plan, [offer]);
        continue;
      }
      const secondByAirport = new Map();
      for (const second of secondIds.flatMap(id => offersById.get(id) || [])) {
        const airport = second.segments[0].origin;
        if (!secondByAirport.has(airport)) secondByAirport.set(airport, []);
        secondByAirport.get(airport).push(second);
      }
      for (const seconds of secondByAirport.values()) seconds.sort((a, b) => a.segments[0].departureTime - b.segments[0].departureTime);
      for (const first of firstOffers) {
        const arrival = first.segments.at(-1);
        const seconds = secondByAirport.get(arrival.destination) || [];
        const latest = arrival.arrivalTime + maxSelfMinutes * minute;
        for (let index = firstAtOrAfter(seconds, arrival.arrivalTime + minSelfMinutes * minute);
          index < seconds.length && seconds[index].segments[0].departureTime <= latest; index++) {
          add(plan, [first, seconds[index]]);
        }
      }
    }
    return Array.from(itineraries.values());
  }

  function rank(itineraries, options = {}) {
    const maxPrice = amount(options.maxPrice) ?? Infinity;
    const maxHours = amount(options.maxHours) ?? Infinity;
    const maxStops = amount(options.maxStops) ?? Infinity;
    const lowCost = options.lowCost || 'any';
    const mode = options.mode || 'balanced';
    const defaultPreference = mode === 'balanced' ? 'prefer' : 'ignore';
    const railPreference = options.railComfort ?? defaultPreference;
    const airPreference = options.airComfort ?? defaultPreference;
    const timeValue = amount(options.timeValue) ?? (mode === 'custom' ? 30 : 51);
    const railComfortFloor = amount(options.minRailComfort) ?? 70;
    const airComfortFloor = amount(options.minAirComfort) ?? 70;
    const railSeat = options.railSeat || 'any';
    const allowsRailSeat = (item) => !item.rail || railSeat === 'any' || (railSeat === 'sleeper' && /卧|动卧/.test(item.rail.seat || ''))
      || (railSeat === 'assigned' && item.rail.seat && item.rail.seat !== '无座');
    const routeKind = options.routeKind;
    const passRoute = (item) => routeKind === 'rail' ? Boolean(item.rail) : routeKind === 'air' ? !item.rail
      : routeKind === 'split' ? item.selfTransfer : true;
    const passTrain = (item) => !item.rail || !options.trainType || options.trainType === 'all' || trainType(item.rail.number) === options.trainType;
    const filtered = itineraries.filter(item => passRoute(item) && passTrain(item) && item.price <= maxPrice && item.duration / 60 <= maxHours && item.stops <= maxStops
      && (!options.noOvernight || !item.overnight) && (!options.requireProtected || (!item.rail && ['direct', 'protected'].includes(item.protection)))
      && (options.allowSelf !== false || !item.selfTransfer) && (options.allowUnknownFees !== false || item.priceComplete)
      && (lowCost !== 'exclude' || !item.isLowCost) && (lowCost !== 'only' || item.isLowCost) && allowsRailSeat(item)
      && (railPreference !== 'require' || !item.rail || (item.railComfort !== null && item.railComfort >= railComfortFloor))
      && (airPreference !== 'require' || (item.airComfortKnown && item.airComfort >= airComfortFloor)));

    function comparison(item) {
      const considerRail = railPreference === 'prefer' || railPreference === 'require';
      const considerAir = airPreference === 'prefer' || airPreference === 'require';
      const railPenalty = considerRail && item.rail ? (100 - (item.railComfort ?? 70)) * 7 : 0;
      const airPenalty = considerAir ? (100 - (item.airComfort ?? 74)) * 11 : 0;
      const comfortPenalty = railPenalty + airPenalty;
      const feePenalty = item.priceComplete ? 0 : 180;
      const score = mode === 'fast' ? item.duration : mode === 'cheap' ? item.price
        : item.price + item.duration / 60 * timeValue + comfortPenalty + feePenalty;
      return { score, comfortPenalty, item };
    }

    const preferLowCost = (item) => Number(mode === 'cheap' && lowCost === 'prefer' && item.isLowCost);
    return filtered.map(comparison).sort((a, b) => a.score - b.score || Number(b.item.priceComplete) - Number(a.item.priceComplete)
      || preferLowCost(b.item) - preferLowCost(a.item) || a.comfortPenalty - b.comfortPenalty
      || a.item.price - b.item.price || a.item.duration - b.item.duration || a.item.id.localeCompare(b.item.id)).map(({ item }) => item);
  }

  function pendingPlans(planSet, itineraries) {
    const pricedPlans = new Set(itineraries.flatMap(item => item.planIds || [item.planId]));
    return planSet.plans.filter(plan => !pricedPlans.has(plan.id));
  }

  function demo(planSet) {
    const flightsById = Object.fromEntries(planSet.queries.map(query => [query.id, []]));
    const railOptions = [];
    const dates = [...new Set(planSet.plans.filter(plan => plan.origin === 'NKG' && cityOf(plan.destination) === 'TYO').map(plan => plan.date))];

    function fixture(day, price, entries, properties = {}) {
      const segments = entries.map(([origin, destination, departure, arrival, airline, carrier, number, legroom]) => ({
        origin, destination, departure: `${day}T${departure}`, arrival: `${day}T${arrival}`, airline, carrier, number, legroom
      }));
      const offer = { price, currency: 'CNY', source: '演示数据', segments, demo: true, ...properties };
      for (const query of planSet.queries) {
        if (normalizeOffer(offer, query)) flightsById[query.id].push(offer);
      }
    }

    for (const date of dates) {
      fixture(date, 1498, [['NKG', 'NRT', '09:10', '13:25', '中国东方航空', 'MU', 'MU-D01', 32]], { baggageIncluded: true });
      fixture(date, 1049, [['NKG', 'NRT', '18:40', '22:45', '春秋航空', '9C', '9C-D01', 29]]);
      fixture(date, 1320, [
        ['NKG', 'ICN', '08:40', '11:50', '大韩航空', 'KE', 'KE-D11', 33],
        ['ICN', 'NRT', '14:10', '16:35', '大韩航空', 'KE', 'KE-D12', 32]
      ], { protected: true, baggageIncluded: true });
      fixture(date, 499, [['TAO', 'ICN', '11:15', '13:45', '济州航空', '7C', '7C-D21', 29]]);
      fixture(date, 568, [['TAO', 'ICN', '11:30', '14:00', '大韩航空', 'KE', 'KE-D21', 34]], { baggageIncluded: true });
      fixture(date, 299, [['ICN', 'NRT', '18:00', '20:30', '济州航空', '7C', '7C-D22', 29]]);
      fixture(date, 369, [['ICN', 'NRT', '18:05', '20:35', '大韩航空', 'KE', 'KE-D22', 34]], { baggageIncluded: true });
      fixture(date, 890, [['PVG', 'NRT', '14:30', '18:15', '春秋航空', '9C', '9C-D31', 29]]);
      fixture(date, 1099, [['HGH', 'NRT', '16:30', '20:50', '全日空', 'NH', 'NH-D41', 32]], { baggageIncluded: true });
      railOptions.push(
        { origin: 'NKG', destination: 'TAO', originStation: '南京站', destinationStation: '青岛北站', departure: `${date}T00:15`,
          arrival: `${date}T07:10`, price: 116, groundMinutes: 65, groundPrice: 7, number: 'K-D01', seat: '硬座', source: '演示数据', demo: true },
        { origin: 'NKG', destination: 'TAO', originStation: '南京站', destinationStation: '青岛北站', departure: `${date}T00:15`,
          arrival: `${date}T07:10`, price: 224, groundMinutes: 65, groundPrice: 7, number: 'K-D01', seat: '硬卧', source: '演示数据', demo: true },
        { origin: 'NKG', destination: 'SHA', originStation: '南京南站', destinationStation: '上海虹桥站', departure: `${date}T08:05`,
          arrival: `${date}T10:15`, price: 135, groundMinutes: 75, groundPrice: 26, airport: 'PVG', number: 'G-D02', seat: '二等座', source: '演示数据', demo: true },
        { origin: 'NKG', destination: 'HGH', originStation: '南京南站', destinationStation: '杭州东站', departure: `${date}T09:40`,
          arrival: `${date}T11:45`, price: 126, groundMinutes: 65, groundPrice: 8, number: 'G-D03', seat: '二等座', source: '演示数据', demo: true }
      );
    }
    return { flightsById, railOptions };
  }

  const api = { cities, airports, lowCostCodes, codeOf, cityOf, shiftDate, utc: timeAt, estimateRailAccess,
    createPlans, manualOffers, assemble, rank, pendingPlans, demo };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Planner = api;
})(typeof window === 'object' ? window : null);
