(function () {
  "use strict";

  function urlWithParams(path, params) {
    const url = new URL(path);
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") url.searchParams.set(name, value);
    }
    return url.href;
  }

  function flightLinks({ origin, destination, date, adults = 1, stops = 0 }) {
    const skyscannerCode = (code) => ({ TYO: "TYOA", SEL: "SELA", OSA: "OSAA", SHA: "CSHA", BJS: "BJSA" })[code.toUpperCase()] || code;
    const from = encodeURIComponent(skyscannerCode(origin).toLowerCase());
    const to = encodeURIComponent(skyscannerCode(destination).toLowerCase());
    const calendarDate = encodeURIComponent(date.slice(2).replaceAll("-", ""));
    const route = `${encodeURIComponent(origin.toLowerCase())}-${encodeURIComponent(destination.toLowerCase())}`;
    return [
      {
        label: "携程机票",
        url: urlWithParams(`https://flights.ctrip.com/online/list/oneway-${route}`, {
          depdate: date, cabin: "y_s_c_f", adult: adults, child: 0, infant: 0, direct: stops === 1 ? "true" : undefined,
        }),
      },
      {
        label: "Skyscanner 天巡",
        url: urlWithParams(`https://www.skyscanner.com/transport/flights/${from}/${to}/${calendarDate}/`, {
          adultsv2: adults, cabinclass: "economy", currency: "CNY", preferdirects: stops === 1 ? "true" : undefined,
        }),
      },
      {
        label: "Google 航班",
        url: urlWithParams("https://www.google.com/travel/flights", {
          q: `${stops === 1 ? "Nonstop " : ""}one-way flights from ${origin} to ${destination} on ${date} for ${adults} adults`,
          hl: "zh-CN", curr: "CNY",
        }),
      },
    ];
  }

  function railLinks({ origin, destination, date }) {
    return [
      { label: "铁路 12306 官网", url: "https://www.12306.cn/index/" },
      {
        label: "携程车次与价格",
        url: urlWithParams("https://trains.ctrip.com/trainbooking/Search.aspx", {
          from: origin, to: destination, day: date,
        }),
      },
    ];
  }

  function reviewsLinks({ airline, carrier, flight, from, to }) {
    const details = [airline || carrier, flight, from, to].filter(Boolean).join(" ");
    return [
      { label: "中文乘机体验", url: urlWithParams("https://www.baidu.com/s", { wd: `${details} 乘机体验 座椅 行李 中转` }) },
      { label: "Flight-Report 乘客飞行报告", url: urlWithParams("https://www.google.com/search", { q: `site:flight-report.com ${details} economy flight review` }) },
      { label: "英文乘机体验", url: urlWithParams("https://www.google.com/search", { q: `${details} economy flight seat review` }) },
    ];
  }

  function servedLocally() {
    return window.location.protocol === "http:" && ["127.0.0.1", "localhost"].includes(window.location.hostname);
  }

  async function status() {
    if (!servedLocally()) return { liveAvailable: false, keyConfigured: false };
    try {
      const response = await fetch("/api/status", { cache: "no-store" });
      if (response.ok) return await response.json();
    } catch {
      // External links remain available if the local service stops.
    }
    return { liveAvailable: false, keyConfigured: false };
  }

  async function query(path, params, label) {
    if (!servedLocally()) throw new Error("请先启动本地搜索服务，再使用内置联网查询。");
    const { signal, ...body } = params;
    let response;
    try {
      response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
        signal,
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new Error(`本地${label}服务连接失败。`);
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !Array.isArray(payload.results)) {
      const error = new Error(payload.error || `${label}暂时不可用。`);
      error.code = payload.code;
      throw error;
    }
    return payload.results;
  }

  window.FlightSources = Object.freeze({
    status,
    flightLinks,
    railLinks,
    reviewsLinks,
    searchFlights: (params) => query("/api/flights", params, "航班查询"),
    searchRail: (params) => query("/api/rail", params, "车次查询"),
    searchReviews: (params) => query("/api/reviews", params, "评价搜索"),
  });
})();
