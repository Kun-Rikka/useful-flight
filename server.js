"use strict";

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { cities } = require("./planner.js");

const runFile = promisify(execFile);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};
const SERPAPI_ENDPOINT = "https://serpapi.com/search.json";
const RAIL_ENDPOINT = "https://trains.ctrip.com/trainbooking/Search.aspx";
const KIWI_ENDPOINT = new URL("https://mcp.kiwi.com");
const IATA = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const WINDOWS_HTTP_REQUEST = [
  '$ErrorActionPreference = "Stop"',
  '$ProgressPreference = "SilentlyContinue"',
  'try {',
  '  $headers = @{ Accept = $env:FLIGHTSEARCH_HTTP_ACCEPT; "Accept-Language" = "zh-CN,zh;q=0.9" }',
  '  $params = @{ UseBasicParsing = $true; Uri = $env:FLIGHTSEARCH_HTTP_URL; Headers = $headers; MaximumRedirection = 0; TimeoutSec = ([int] $env:FLIGHTSEARCH_HTTP_TIMEOUT) }',
  '  if ($env:FLIGHTSEARCH_HTTP_JSON) {',
  '    $headers["MCP-Protocol-Version"] = "2025-03-26"',
  '    $params.Method = "Post"',
  '    $params.ContentType = "application/json; charset=utf-8"',
  '    $params.Body = $env:FLIGHTSEARCH_HTTP_JSON',
  '  }',
  '  $result = Invoke-WebRequest @params',
  '  [Console]::WriteLine([int] $result.StatusCode)',
  '  [Console]::WriteLine([Convert]::ToBase64String($result.RawContentStream.ToArray()))',
  '} catch {',
  '  if ($null -eq $_.Exception.Response) { exit 1 }',
  '  $result = $_.Exception.Response',
  '  [Console]::WriteLine([int] $result.StatusCode)',
  '  $body = $result.GetResponseStream()',
  '  if ($null -ne $body) {',
  '    $buffer = New-Object IO.MemoryStream',
  '    try {',
  '      $body.CopyTo($buffer)',
  '      [Console]::WriteLine([Convert]::ToBase64String($buffer.ToArray()))',
  '    } finally { $body.Dispose(); $buffer.Dispose() }',
  '  }',
  '}',
].join("\n");
const kiwiCityNames = {
  SHA: "Shanghai", CTU: "Chengdu", TPE: "Taipei", NGO: "Nagoya",
  CTS: "Sapporo", BKK: "Bangkok", KUL: "Kuala Lumpur",
};
const kiwiFareCache = new Map();
const KIWI_CACHE_TTL = 4 * 60 * 1000;
const KIWI_CACHE_LIMIT = 100;

class QueryError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function sendJson(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  if (!request.headers["content-type"]?.toLowerCase().startsWith("application/json")) {
    throw new QueryError(415, "bad_format", "查询参数需要使用 JSON 格式。");
  }
  if (Number(request.headers["content-length"]) > 8192) {
    throw new QueryError(413, "too_large", "查询参数过长。");
  }
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 8192) throw new QueryError(413, "too_large", "查询参数过长。");
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    // A malformed body receives the same error as a non-object payload.
  }
  throw new QueryError(400, "bad_format", "查询参数格式有误。");
}

function endpoint(base, params) {
  const url = new URL(base);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  return url;
}

function safeUrl(value, host) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return undefined;
    if (host && url.hostname !== host) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

function cleanText(value, limit) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, limit) : "";
}

function parseDate(value) {
  if (typeof value !== "string" || !DATE.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value ? date : undefined;
}

function adultsCount(value) {
  const count = Number(value ?? 1);
  if (!Number.isInteger(count) || count < 1 || count > 9) {
    throw new QueryError(400, "bad_adults", "成人乘客人数请输入 1 至 9。");
  }
  return count;
}

function apiKey(value) {
  const key = (typeof value === "string" ? value.trim() : "") || process.env.SERPAPI_API_KEY?.trim();
  if (!key) throw new QueryError(401, "key_required", "请先填写 SerpApi 密钥，或使用下方的外部查询入口。");
  if (!/^[A-Za-z0-9_-]{8,160}$/.test(key)) throw new QueryError(400, "bad_key", "SerpApi 密钥格式有误。");
  return key;
}

async function getUpstream(url, accept, seconds, requestSignal, json) {
  const timeout = AbortSignal.timeout(seconds * 1000);
  const signal = requestSignal ? AbortSignal.any([requestSignal, timeout]) : timeout;
  if (process.platform === "win32") {
    // The Windows HTTP client uses the system proxy. Pass the URL via the
    // child environment so credentials stay out of the process command line.
    const { stdout } = await runFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", WINDOWS_HTTP_REQUEST], {
      env: {
        ...process.env,
        FLIGHTSEARCH_HTTP_URL: url.href,
        FLIGHTSEARCH_HTTP_ACCEPT: accept,
        FLIGHTSEARCH_HTTP_TIMEOUT: String(seconds),
        FLIGHTSEARCH_HTTP_JSON: json ?? "",
      },
      windowsHide: true,
      maxBuffer: 8 * 1024 * 1024,
      signal,
    });
    const [statusLine, data] = stdout.trim().split(/\r?\n/, 2);
    const status = Number(statusLine);
    if (status < 100 || status > 599 || !Number.isInteger(status)) throw new Error("Invalid upstream status");
    return { ok: status >= 200 && status < 300, status, text: data ? Buffer.from(data, "base64").toString("utf8") : "" };
  }
  const headers = { Accept: accept };
  if (json) {
    headers["Content-Type"] = "application/json; charset=utf-8";
    headers["MCP-Protocol-Version"] = "2025-03-26";
  }
  const response = await fetch(url, { headers, signal, redirect: "error", method: json ? "POST" : "GET", body: json });
  return { ok: response.ok, status: response.status, text: await response.text() };
}

async function requestSerpApi(params, key, requestSignal) {
  let response;
  try {
    response = await getUpstream(endpoint(SERPAPI_ENDPOINT, { ...params, api_key: key }), "application/json", 24, requestSignal);
  } catch {
    throw new QueryError(502, "provider_unavailable", "SerpApi 暂时无法连接，请稍后重试或直接打开查询来源。");
  }
  let payload;
  try {
    payload = JSON.parse(response.text);
  } catch {
    payload = null;
  }
  if (response.status === 401 || response.status === 403) {
    throw new QueryError(401, "provider_key_rejected", "SerpApi 拒绝了密钥，请核对账户和访问权限。");
  }
  if (response.status === 429) {
    throw new QueryError(429, "provider_limit", "SerpApi 搜索额度或频率已达上限，请查看账户用量。");
  }
  const noResults = /hasn.t returned any results|no flights found|no results/i.test(payload?.error ?? "");
  if (noResults && [200, 404].includes(response.status)) return {};
  if (!response.ok || payload?.error || !payload || typeof payload !== "object") {
    throw new QueryError(502, "provider_error", "SerpApi 暂未返回可用结果，请核对查询条件或在来源网站复查。");
  }
  return payload;
}

function normalizeFlight(flight) {
  const origin = flight?.departure_airport?.id;
  const destination = flight?.arrival_airport?.id;
  const departure = flight?.departure_airport?.time;
  const arrival = flight?.arrival_airport?.time;
  const duration = Number(flight?.duration);
  const number = cleanText(flight?.flight_number, 18).replaceAll(" ", "");
  const carrier = number.match(/^[A-Z\d]{2}(?=\d)/)?.[0] ?? "";
  const pitch = cleanText(flight?.legroom, 25).match(/^(\d+(?:\.\d+)?)\s*(in|cm)(?:\b|$)/i);
  const legroom = pitch ? Math.round(Number(pitch[1]) * (pitch[2].toLowerCase() === "cm" ? 10 / 2.54 : 10)) / 10 : undefined;
  const validTime = (time) => typeof time === "string" && time.length === 16 && /[ T]/.test(time[10]) && parseDate(time.slice(0, 10)) && TIME.test(time.slice(11));
  if (!IATA.test(origin) || !IATA.test(destination) || !validTime(departure) || !validTime(arrival) || !(duration > 0)) return null;
  return {
    origin, destination, departure, arrival, duration, carrier, number,
    airline: cleanText(flight.airline, 70) || carrier,
    aircraft: cleanText(flight.airplane, 70) || undefined,
    legroom,
    oftenDelayed: Boolean(flight.often_delayed_by_over_30_min) || undefined,
  };
}

function kiwiPayload(text) {
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("data:")) return JSON.parse(line.slice(5));
  }
  return JSON.parse(text);
}

function normalizeKiwiSegment(segment) {
  const formatTime = (time) => typeof time === "string" ? time.slice(0, 16).replace("T", " ") : undefined;
  const normalized = normalizeFlight({
    departure_airport: { id: segment?.from, time: formatTime(segment?.departureTime) },
    arrival_airport: { id: segment?.to, time: formatTime(segment?.arrivalTime) },
    duration: Math.round(Number(segment?.durationSeconds) / 60),
    flight_number: segment?.flightNumber,
    airline: segment?.carrierName,
  });
  if (normalized && /^[A-Z\d]{2}$/.test(segment?.carrier)) normalized.carrier = segment.carrier;
  return normalized;
}

function kiwiBookingUrl(value) {
  const safe = safeUrl(value);
  if (!safe) return undefined;
  const url = new URL(safe);
  return url.protocol === "https:" && ["kiwi.com", "www.kiwi.com"].includes(url.hostname) ? safe : undefined;
}

function normalizeKiwiItinerary(itinerary, query, verifiedAt) {
  const { adults, date, departureIds, arrivalIds, stops } = query;
  const price = Number(itinerary?.price);
  const outbound = itinerary?.outbound;
  if (!(price > 0) || !Number.isFinite(price) || itinerary.tripType !== "oneway" || !Array.isArray(outbound?.segments) || !outbound.segments.length) return null;
  const segments = outbound.segments.map(normalizeKiwiSegment);
  if (segments.some((segment) => !segment) || segments[0].departure.slice(0, 10) !== date) return null;
  if (!departureIds.includes(segments[0].origin) || !arrivalIds.includes(segments.at(-1).destination)) return null;
  if (stops > 0 && segments.length > stops) return null;
  const checkedBagsIncluded = itinerary.baggage?.checkedBag;
  return {
    price, adults, currency: "CNY", source: "Kiwi.com", verifiedAt, segments,
    baggageIncluded: Number.isInteger(checkedBagsIncluded) ? checkedBagsIncluded >= adults : undefined,
    checkedBagsIncluded: Number.isInteger(checkedBagsIncluded) ? checkedBagsIncluded : undefined,
    url: kiwiBookingUrl(itinerary.bookingUrl),
  };
}

async function searchKiwi(query, signal) {
  const { origin, destination, date, adults, stops } = query;
  const key = [origin, destination, date, adults, stops, query.airlines, query.via, query.holdBag].join(":");
  const cached = kiwiFareCache.get(key);
  if (cached && Date.now() < cached.expires) return cached.offers;
  let results;
  try {
    results = await fetchKiwi(query, signal);
  } catch (error) {
    if (signal?.aborted || error.code !== "free_provider_unavailable") throw error;
    results = await fetchKiwi(query, signal);
  }
  kiwiFareCache.delete(key);
  kiwiFareCache.set(key, { offers: results, expires: Date.now() + KIWI_CACHE_TTL });
  if (kiwiFareCache.size > KIWI_CACHE_LIMIT) kiwiFareCache.delete(kiwiFareCache.keys().next().value);
  return results;
}

async function fetchKiwi(query, signal) {
  const { origin, destination, date, adults, stops } = query;
  const args = {
    flyFrom: kiwiCityNames[origin] ?? origin,
    flyTo: kiwiCityNames[destination] ?? destination,
    departureDate: date.split("-").reverse().join("/"),
    adults, currency: "CNY", cabinClass: "M", locale: "en", sort: "price",
    allow_self_transfer: false, allow_diff_airport_connection: false,
  };
  if (query.airlines) args.select_airlines = query.airlines;
  if (query.via) args.stopover_airports = query.via;
  if (query.holdBag) args.adults_hold_bags = Array(adults).fill(1);
  if (stops > 0) args.max_sector_stopovers = stops - 1;
  const body = {
    jsonrpc: "2.0", id: 1, method: "tools/call",
    params: { name: "search-flight", arguments: args },
  };
  let response;
  let reply;
  try {
    response = await getUpstream(KIWI_ENDPOINT, "application/json, text/event-stream", 18, signal, JSON.stringify(body));
    if (response.ok) reply = kiwiPayload(response.text);
  } catch {
    throw new QueryError(502, "free_provider_unavailable", "Kiwi.com 暂时无法连接，请稍后重试或打开票价来源。");
  }
  if (response.status === 429) throw new QueryError(429, "free_provider_limit", "Kiwi.com 暂时限制查询频率，请稍后重试。");
  const result = reply?.result;
  if (!response.ok || reply?.error || result?.isError) {
    throw new QueryError(502, "free_provider_error", "Kiwi.com 暂未返回可用结果，请稍后重试或打开票价来源。");
  }
  const data = result?.structuredContent;
  if (!Array.isArray(data?.itineraries) || data.currency !== "CNY" || data.passengers?.adults !== adults) {
    throw new QueryError(502, "free_provider_format", "Kiwi.com 返回的票价格式暂时无法读取，请打开来源直接查看。");
  }
  const verifiedAt = new Date().toISOString();
  return data.itineraries.map((itinerary) => normalizeKiwiItinerary(itinerary, query, verifiedAt)).filter(Boolean).sort((a, b) => a.price - b.price);
}

async function searchFlights(body, signal) {
  const origin = cleanText(body.origin, 12).toUpperCase();
  const destination = cleanText(body.destination, 12).toUpperCase();
  const { date } = body;
  const adults = adultsCount(body.adults);
  const stops = Number(body.stops ?? 0);
  if (!IATA.test(origin) || !IATA.test(destination) || origin === destination || !parseDate(date) || ![0, 1, 2, 3].includes(stops)) {
    throw new QueryError(400, "bad_flight_query", "请核对出发、到达机场或城市三字码，以及出发日期。");
  }
  const departureIds = cities[origin]?.airports ?? [origin];
  const arrivalIds = cities[destination]?.airports ?? [destination];
  const keyed = body.mode === "serpapi" || (body.mode !== "free" && (cleanText(body.apiKey, 160) || process.env.SERPAPI_API_KEY?.trim()));
  if (!keyed) {
    const airlines = String(body.airlines || "").toUpperCase();
    const via = String(body.via || "").toUpperCase();
    if ((airlines && !/^[A-Z0-9]{2}(,[A-Z0-9]{2}){0,24}$/.test(airlines)) || (via && !IATA.test(via))) {
      throw new QueryError(400, "invalid_filter", "请核对航司代码和中转机场。");
    }
    return searchKiwi({ origin, destination, date, adults, stops, departureIds, arrivalIds, airlines, via, holdBag: body.holdBag === true }, signal);
  }
  const payload = await requestSerpApi({
    engine: "google_flights", departure_id: departureIds.join(","), arrival_id: arrivalIds.join(","), outbound_date: date,
    type: 2, travel_class: 1, currency: "CNY", hl: "en", gl: "us", adults, stops, sort_by: 2,
  }, apiKey(body.apiKey), signal);
  const processedAt = String(payload.search_metadata?.processed_at ?? "").replace(/ UTC$/, "Z").replace(" ", "T");
  const checked = new Date(processedAt);
  const verifiedAt = Number.isNaN(checked.valueOf()) ? new Date().toISOString() : checked.toISOString();
  const url = safeUrl(payload.search_metadata?.google_flights_url, "www.google.com");
  const offers = [payload.best_flights, payload.other_flights].flatMap((results) => Array.isArray(results) ? results : []);
  const normalized = new Map();
  for (const offer of offers) {
    // The fare on a Google Flights result covers the passengers in the query.
    const price = Number(offer?.price);
    if (!(price > 0) || !Number.isFinite(price) || !Array.isArray(offer.flights) || !offer.flights.length) continue;
    const segments = offer.flights.map(normalizeFlight);
    if (segments.some((segment) => !segment) || segments[0].departure.slice(0, 10) !== date) continue;
    if (!departureIds.includes(segments[0].origin) || !arrivalIds.includes(segments.at(-1).destination)) continue;
    const fingerprint = segments.map((segment) => `${segment.number}:${segment.origin}:${segment.destination}:${segment.departure}`).join("|");
    const earlier = normalized.get(fingerprint);
    if (earlier && earlier.price <= price) continue;
    normalized.set(fingerprint, { price, adults, currency: "CNY", source: "Google Flights · SerpApi", verifiedAt, segments, url });
  }
  return [...normalized.values()].sort((a, b) => a.price - b.price).slice(0, 50);
}

function normalizeRail(markup, query, url, verifiedAt) {
  const match = markup.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  let state;
  try {
    if (match) state = JSON.parse(match[1])?.props?.pageProps?.initialState;
  } catch {
    // A changed upstream markup format receives an actionable source error.
  }
  const rows = state?.trainSearchInfo?.trainInfoList;
  if (!Array.isArray(rows) || state.dDate !== query.date || state.dStation !== query.origin || state.aStation !== query.destination) {
    throw new QueryError(502, "rail_format", "携程页面暂未返回匹配的车次，请通过车次来源或 12306 复查。");
  }
  const results = [];
  for (const train of rows) {
    const number = cleanText(train?.trainNumber, 15);
    const origin = cleanText(train?.departureStationName, 24);
    const destination = cleanText(train?.arrivalStationName, 24);
    const duration = Number(train?.runTime);
    if (!origin || !destination || !number || !TIME.test(train.departureTime) || !TIME.test(train.arrivalTime) || !Number.isFinite(duration) || !(duration > 0) || train.isSaleStop || train.isAdjustRoute || !Array.isArray(train.seatItemInfoList)) continue;
    const [hour, minute] = train.departureTime.split(":").map(Number);
    const days = Math.floor((hour * 60 + minute + duration) / 1440);
    const nextDay = new Date(query.day.valueOf() + days * 86400000).toISOString().slice(0, 10);
    for (const item of train.seatItemInfoList) {
      const price = Number(item?.showSeatPrice ?? item?.price);
      const seat = cleanText(item?.seatName ?? item?.seatTypeName, 24);
      const inventory = Number(item?.seatInventory ?? item?.inventory);
      const available = Boolean(train.isBookable && (item?.seatBookable ?? item?.bookable) && inventory >= query.adults && !item?.isHBSeat);
      if (!seat || !(price > 0) || !Number.isFinite(price) || (!available && !query.includeIndicative)) continue;
      results.push({
        number, origin, destination, originStation: origin, destinationStation: destination, duration, price, seat, available,
        inventory: Number.isSafeInteger(inventory) && inventory >= 0 && inventory < 99 ? inventory : undefined,
        departure: `${query.date} ${train.departureTime}`, arrival: `${nextDay} ${train.arrivalTime}`,
        source: "携程火车票", verifiedAt, url,
      });
    }
  }
  return results.sort((a, b) => Number(b.available) - Number(a.available) || a.departure.localeCompare(b.departure) || a.price - b.price);
}

async function searchRail(body, signal) {
  const origin = cleanText(body.origin, 25);
  const destination = cleanText(body.destination, 25);
  const { date } = body;
  const day = parseDate(date);
  const adults = adultsCount(body.adults);
  if (!/^[\p{Script=Han}·]{1,24}$/u.test(origin) || !/^[\p{Script=Han}·]{1,24}$/u.test(destination) || origin === destination || !day) {
    throw new QueryError(400, "bad_rail_query", "请用中文填写不同的出发和到达城市或车站，并选择日期。");
  }
  const url = endpoint(RAIL_ENDPOINT, { from: origin, to: destination, day: date });
  let markup;
  try {
    const response = await getUpstream(url, "text/html", 12, signal);
    if (!response.ok) throw new Error("Unexpected response");
    markup = response.text;
  } catch {
    throw new QueryError(502, "rail_unavailable", "携程公开车次页暂时无法连接，请打开携程或 12306 查票。");
  }
  return normalizeRail(markup, { origin, destination, date, day, adults, includeIndicative: body.includeIndicative === true }, url.href, new Date().toISOString());
}

async function searchReviews(body, signal) {
  const airline = cleanText(body.airline, 70) || cleanText(body.carrier, 4);
  const flight = cleanText(body.flight, 20);
  const from = cleanText(body.from, 30);
  const to = cleanText(body.to, 30);
  if (!airline && !flight) throw new QueryError(400, "bad_review_query", "请输入航空公司或航班号来查找评价。");
  const q = [airline, flight, from, to].filter(Boolean).join(" ") + " 经济舱 乘机体验 座椅 行李 flight review";
  const payload = await requestSerpApi({ engine: "google", hl: "zh-cn", gl: "us", q }, apiKey(body.apiKey), signal);
  const found = Array.isArray(payload.organic_results) ? payload.organic_results : [];
  const unique = new Map();
  for (const result of found) {
    const url = safeUrl(result?.link);
    const title = cleanText(result?.title, 180);
    if (!url || !title || unique.has(url)) continue;
    unique.set(url, { title, url, snippet: cleanText(result?.snippet, 350), date: cleanText(result?.date, 40) || undefined });
    if (unique.size >= 6) break;
  }
  return [...unique.values()];
}

const API_HANDLERS = {
  "/api/flights": searchFlights,
  "/api/rail": searchRail,
  "/api/reviews": searchReviews,
};

async function handle(request, response, port) {
  const allowed = [`127.0.0.1:${port}`, `localhost:${port}`];
  if (!allowed.includes(request.headers.host) || (request.headers.origin && !allowed.some((host) => request.headers.origin === `http://${host}`))) {
    throw new QueryError(403, "local_only", "请从本地搜索页面发起请求。");
  }
  const url = new URL(request.url, `http://127.0.0.1:${port}`);
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "no-referrer");
  if (request.method === "GET" && url.pathname === "/api/status") {
    sendJson(response, 200, { liveAvailable: true, keyConfigured: Boolean(process.env.SERPAPI_API_KEY?.trim()), railAvailable: true, freeFlightProvider: "Kiwi.com" });
    return;
  }
  const query = API_HANDLERS[url.pathname];
  if (query) {
    if (request.method !== "POST") throw new QueryError(405, "invalid_method", "请从本地搜索页面发起查询。");
    const abort = new AbortController();
    response.on("close", () => abort.abort());
    const results = await query(await readJson(request), abort.signal);
    if (!response.destroyed) sendJson(response, 200, { results });
    return;
  }
  const filename = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  const type = MIME_TYPES[path.extname(filename).toLowerCase()];
  if (!["GET", "HEAD"].includes(request.method) || !type || !/^(?:assets\/)?[a-z\d][\w.-]*$/i.test(filename) || filename === "server.js") {
    throw new QueryError(404, "not_found", "页面不存在。");
  }
  let data;
  try {
    data = await fs.readFile(path.join(__dirname, filename));
  } catch {
    throw new QueryError(404, "not_found", "页面不存在。");
  }
  response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache", "Content-Length": data.length });
  response.end(request.method === "HEAD" ? undefined : data);
}

function start() {
  const port = Number(process.env.FLIGHTSEARCH_PORT || 8787);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    console.error("FLIGHTSEARCH_PORT must be between 1024 and 65535.");
    process.exitCode = 1;
    return;
  }
  if (typeof AbortSignal.any !== "function") {
    console.error("Node.js 20.3 or newer is required.");
    process.exitCode = 1;
    return;
  }
  const server = http.createServer((request, response) => {
    handle(request, response, port).catch((error) => {
      if (response.destroyed || response.headersSent) return;
      const known = error instanceof QueryError;
      sendJson(response, known ? error.status : 500, {
        error: known ? error.message : "本地服务暂时无法完成查询。",
        code: known ? error.code : "internal_error",
      });
    });
  });
  server.requestTimeout = 35000;
  server.on("error", (error) => {
    console.error(error.code === "EADDRINUSE" ? `Port ${port} is in use. Set FLIGHTSEARCH_PORT to another port.` : "Could not start the local search server.");
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => {
    const url = `http://127.0.0.1:${port}`;
    console.log(`Local search is ready: ${url}`);
    if (process.platform === "win32" && process.argv.includes("--open")) {
      execFile("rundll32.exe", ["url.dll,FileProtocolHandler", url], { windowsHide: true }, () => {});
    }
  });
  return server;
}

if (require.main === module) start();
module.exports = { normalizeFlight, normalizeKiwiItinerary, normalizeRail, searchFlights, searchReviews, start };
