import createApiClient, { API_URL } from "./network";

const ACTIONS_API_KEY = process.env.NEXT_PUBLIC_ACTIONS_API_KEY;
const BASE_URL = `${API_URL.replace(/\/$/, "")}/${ACTIONS_API_KEY}`;

const request = createApiClient(BASE_URL);

export const endpoints = {
  submitRequest: "support/request",
  stripeCheckout: "stripe/checkout",
  queryStations: "stations/query",
  queryDjs: "djs/query",
  querySongs: "songs/query",
};

export async function submitContact(topic, email, message) {
  const params = new URLSearchParams();
  if (topic != null) params.set("topic", String(topic));
  if (email != null) params.set("email", String(email));
  if (message != null) params.set("message", String(message));
  return request(`${endpoints.submitRequest}?${params.toString()}`, { method: "GET" });
}

export async function createStripeCheckout(song_id, customer_email, cancel_url = null, success_url = null) {
  if ((cancel_url == null || success_url == null) && typeof window !== "undefined") {
    const origin = window.location.origin;
    const pathname = window.location.pathname || "/";
    if (cancel_url == null) cancel_url = `${origin}/`;
    if (success_url == null) success_url = `${origin}${pathname}#success`;
  }
  const params = new URLSearchParams();
  if (song_id != null) params.set("song_id", String(song_id));
  if (customer_email != null) params.set("customer_email", String(customer_email));
  if (cancel_url != null) params.set("cancel_url", String(cancel_url));
  if (success_url != null) params.set("success_url", String(success_url));
  return request(`${endpoints.stripeCheckout}?${params.toString()}`, { method: "GET" });
}

export async function getStations() {
  const json = await request(endpoints.queryStations, { method: "GET", caching: true });
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.map((s) => (s ? { label: s.name ?? String(s.id ?? ""), value: String(s.id ?? s.name ?? "") } : null)).filter(Boolean);
}

export async function getDJs() {
  const json = await request(endpoints.queryDjs, { method: "GET", caching: true });
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.map((dj) => (dj ? { label: dj.name ?? String(dj.id ?? ""), value: String(dj.id ?? "") } : null)).filter(Boolean);
}

function mapItems(itemsArr) {
  return itemsArr.map((item) => {
    const song = item?.song ?? {};
    return {
      title: song.title ?? "",
      artist: song.artist ?? "",
      genre: song.genre ?? "",
      counts_all_time: item.counts_all_time ?? 0,
      counts_live_streams: item.counts_live_streams ?? item.count_live_streams ?? 0,
      last_played_at: item.last_played_at ?? null,
      _raw: item,
    };
  });
}

export async function getSongs(stationId, pageId = 1, sortBy = "lastPlayedDecrease", searchInput = null, djId = null) {
  const params = new URLSearchParams();
  if (stationId) params.set("station_id", String(stationId));
  if (djId) params.set("dj_id", String(djId));
  params.set("page_id", String(pageId));
  params.set("sortBy", sortBy || "lastPlayedDecrease");
  if (!djId && searchInput) params.set("search_input", String(searchInput));
  const json = await request(`${endpoints.querySongs}?${params.toString()}`, { method: "GET", caching: 0 });
  const itemsArr = Array.isArray(json?.data?.items) ? json.data.items : [];
  return {
    items: mapItems(itemsArr),
    meta: {
      curPage: json?.data?.curPage ?? pageId,
      nextPage: json?.data?.nextPage ?? null,
      prevPage: json?.data?.prevPage ?? null,
      pageTotal: json?.data?.pageTotal ?? null,
      itemsTotal: json?.data?.itemsTotal ?? 0,
    },
  };
}

export async function getDjSongs(stationId, djId, maxPages = 20) {
  const all = [];
  let page = 1;
  while (page <= maxPages) {
    const { items, meta } = await getSongs(stationId, page, "lastPlayedDecrease", null, djId);
    if (!items.length) break;
    all.push(...items);
    if (!meta.nextPage) break;
    page = meta.nextPage;
  }
  return all;
}
