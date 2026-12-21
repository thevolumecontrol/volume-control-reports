"use client";
import React, { useState, useEffect, useMemo } from "react";
import SearchBar from "@/components/table/search-bar";
import { getSongs, getStations, getDJs, getDjSongs } from "@/network/actions-api";
import { formatDate } from "@/utils/date-formatter";

const PAGE_SIZE = 25;
const FREE_DAYS = 90;

function playedAt(value) {
  const n = Number(value || 0);
  if (!n) return null;
  const ms = n < 1e12 ? n * 1000 : n;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 2020) return null;
  return d;
}

function blocked(title) {
  return String(title || "").trim().toLowerCase() === "messi";
}

function matches(item, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  return `${item.title} ${item.artist}`.toLowerCase().includes(q);
}

export default function Table({ station, dj, onStationChange }) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stations, setStations] = useState([]);
  const [djs, setDjs] = useState([]);
  const [djStations, setDjStations] = useState([]);
  const [paid, setPaid] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getStations().then(setStations).catch(() => {});
    getDJs().then(setDjs).catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
    setPaid(false);
  }, [station, dj]);

  useEffect(() => {
    let mounted = true;
    if (!dj) {
      setDjStations([]);
      return;
    }
    const run = async () => {
      const list = stations.length ? stations : await getStations();
      const hits = [];
      await Promise.all(
        list.map(async (st) => {
          try {
            const { items } = await getSongs(st.value, 1, "lastPlayedDecrease", null, dj);
            if (items.some((it) => !blocked(it.title))) hits.push(st);
          } catch {
            /* skip */
          }
        })
      );
      if (!mounted) return;
      hits.sort((a, b) => a.label.localeCompare(b.label));
      setDjStations(hits);
      if (station && !hits.some((st) => String(st.value) === String(station))) {
        onStationChange && onStationChange("");
      }
    };
    run();
    return () => {
      mounted = false;
    };
  }, [dj, stations]);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!station && !dj && !query) {
        setRows([]);
        setPages(1);
        setReady(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const cutoff = Date.now() - FREE_DAYS * 24 * 60 * 60 * 1000;
        let items = [];
        let pageTotal = 1;
        if (dj) {
          items = (await getDjSongs(station, dj)).filter((it) => matches(it, query) && !blocked(it.title));
          if (!paid) items = items.filter((it) => {
            const when = playedAt(it.last_played_at);
            return when && when.getTime() >= cutoff;
          });
          pageTotal = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
        } else {
          const res = await getSongs(station, page, "lastPlayedDecrease", query, null);
          items = (res.items || []).filter((it) => !blocked(it.title));
          if (!paid) items = items.filter((it) => {
            const when = playedAt(it.last_played_at);
            return when && when.getTime() >= cutoff;
          });
          pageTotal = res.meta.pageTotal || (res.meta.nextPage ? page + 1 : page);
        }
        if (!mounted) return;
        setRows(items);
        setPages(pageTotal);
        setReady(true);
      } catch (e) {
        if (mounted) setError(e?.message || "Could not load spins");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    run();
    return () => {
      mounted = false;
    };
  }, [station, dj, query, page, paid]);

  const visible = useMemo(() => {
    if (dj) return rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return rows;
  }, [rows, page, dj]);

  const stationName = (stations.find((s) => String(s.value) === String(station)) || {}).label || "";
  const djName = (djs.find((d) => String(d.value) === String(dj)) || {}).label || "";
  const mode = dj ? "Live DJ" : "Station rotation";

  return (
    <div className="flex flex-col gap-3">
      {dj && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Stations {djName || "this DJ"} streamed on</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => onStationChange && onStationChange("")} className={`rounded-full border px-3 py-1 text-sm ${!station ? "bg-[#1e4b8e] text-white" : "bg-white"}`}>All their stations</button>
            {djStations.map((st) => (
              <button key={st.value} type="button" onClick={() => onStationChange && onStationChange(String(st.value))} className={`rounded-full border px-3 py-1 text-sm ${String(station) === String(st.value) ? "bg-[#1e4b8e] text-white" : "bg-white"}`}>{st.label}</button>
            ))}
            {!djStations.length && <span className="text-sm text-neutral-500">Checking stations…</span>}
          </div>
        </div>
      )}

      <SearchBar onSearch={(text) => { setQuery((text || "").trim()); setPage(1); }} placeholder="Search a song or artist" />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-neutral-600">{ready ? [mode, djName, stationName, query].filter(Boolean).join(" · ") : "Pick a live DJ above, or a station."}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${dj ? "bg-[#1e4b8e] text-white" : "bg-neutral-200 text-neutral-700"}`}>{dj ? "Live" : "Rotation"}</span>
      </div>

      <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <span>Last 90 days are free. Older than 90 days is a paid search.</span>
        <button type="button" onClick={() => setPaid((v) => !v)} className="rounded border border-amber-300 bg-white px-2 py-1 text-xs font-semibold">{paid ? "Showing paid range" : "Search older (paid)"}</button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!ready && !loading && <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-neutral-500">Choose a DJ from the live feed, or a station.</div>}
      {loading && <p className="text-sm text-neutral-500">Loading spins…</p>}
      {ready && !loading && visible.length === 0 && <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-neutral-500">No spins in this range.</div>}

      {visible.length > 0 && (
        <div className="overflow-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[#1e4b8e] text-left text-white">
              <tr>
                <th className="px-3 py-2 font-semibold">Type</th>
                <th className="px-3 py-2 font-semibold">Song</th>
                <th className="px-3 py-2 font-semibold">Artist</th>
                <th className="px-3 py-2 font-semibold">Spins</th>
                <th className="px-3 py-2 font-semibold">Last played</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row, i) => {
                const when = playedAt(row.last_played_at);
                const live = Number(row.counts_live_streams || 0);
                const rotation = Math.max(0, Number(row.counts_all_time || 0) - live);
                const isLive = Boolean(dj) || live > 0;
                return (
                  <tr key={`${row.title}-${i}`} className={i % 2 ? "bg-neutral-50" : "bg-white"}>
                    <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${isLive ? "bg-[#1e4b8e] text-white" : "bg-neutral-200 text-neutral-700"}`}>{isLive ? "Live" : "Rotation"}</span></td>
                    <td className="px-3 py-2 font-medium">{row.title || "Untitled"}</td>
                    <td className="px-3 py-2 text-neutral-600">{row.artist}</td>
                    <td className="px-3 py-2">{isLive ? live || row.counts_all_time : rotation || row.counts_all_time}</td>
                    <td className="px-3 py-2 text-neutral-500">{when ? formatDate(when.getTime()) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {ready && pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded border px-3 py-1 disabled:text-neutral-300">Prev</button>
          <span>Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:text-neutral-300">Next</button>
        </div>
      )}
    </div>
  );
}
