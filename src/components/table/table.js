"use client";
import React, { useState, useEffect, useMemo } from "react";
import SearchBar from "@/components/table/search-bar";
import { getSongs, getStations } from "@/network/actions-api";
import { formatDate } from "@/utils/date-formatter";

const LIVE_URL = "https://thevolumecontrol.com/reports/live-dj-spins.json";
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

function matches(row, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  return `${row.title || ""} ${row.artist || ""}`.toLowerCase().includes(q);
}

export default function Table({ station, dj, mode = "live", onStationChange }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [live, setLive] = useState({ feed: [], spins: [] });
  const [rotation, setRotation] = useState([]);
  const [rotationPages, setRotationPages] = useState(1);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    getStations().then(setStations).catch(() => {});
    fetch(LIVE_URL, { cache: "no-store" })
      .then((r) => r.json())
      .then(setLive)
      .catch((e) => setError(e?.message || "Could not load live DJ spins"));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [station, dj, mode, query]);

  useEffect(() => {
    if (mode !== "rotation") return;
    let mounted = true;
    setLoading(true);
    getSongs(station, page, "lastPlayedDecrease", query, null)
      .then(({ items, meta }) => {
        if (!mounted) return;
        setRotation(items || []);
        setRotationPages(meta.pageTotal || (meta.nextPage ? page + 1 : page));
      })
      .catch((e) => {
        if (mounted) setError(e?.message || "Could not load radio spins");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [mode, station, page, query]);

  const djStations = useMemo(() => {
    if (!dj) return [];
    const ids = new Set((live.spins || []).filter((r) => String(r.dj_id) === String(dj)).map((r) => String(r.station_id)));
    return stations.filter((st) => ids.has(String(st.value)));
  }, [dj, live, stations]);

  const rows = useMemo(() => {
    const cutoff = Date.now() - FREE_DAYS * 24 * 60 * 60 * 1000;
    if (mode === "live") {
      return (live.spins || []).filter((r) => {
        if (dj && String(r.dj_id) !== String(dj)) return false;
        if (station && String(r.station_id) !== String(station)) return false;
        if (!matches(r, query)) return false;
        if (String(r.title || "").trim().toLowerCase() === "messi") return false;
        if (!paid) {
          const when = playedAt(r.played_at);
          if (!when || when.getTime() < cutoff) return false;
        }
        return true;
      });
    }
    return (rotation || []).filter((r) => String(r.title || "").trim().toLowerCase() !== "messi");
  }, [mode, live, rotation, dj, station, query, paid]);

  const pages = mode === "live" ? Math.max(1, Math.ceil(rows.length / PAGE_SIZE)) : rotationPages;
  const visible = mode === "live" ? rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : rows;
  const djName = ((live.feed || []).find((d) => String(d.id) === String(dj)) || {}).name || "";

  return (
    <div className="flex flex-col gap-3">
      {mode === "live" && dj && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Stations {djName || "this DJ"} actually streamed on</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => onStationChange && onStationChange("")} className={`rounded-full border px-3 py-1 text-sm ${!station ? "bg-[#1e4b8e] text-white" : "bg-white"}`}>All their stations</button>
            {djStations.map((st) => (
              <button key={st.value} type="button" onClick={() => onStationChange && onStationChange(String(st.value))} className={`rounded-full border px-3 py-1 text-sm ${String(station) === String(st.value) ? "bg-[#1e4b8e] text-white" : "bg-white"}`}>{st.label}</button>
            ))}
          </div>
        </div>
      )}

      <SearchBar onSearch={(text) => setQuery((text || "").trim())} placeholder={mode === "live" ? "Search a live DJ song" : "Search a radio song"} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-neutral-600">{mode === "live" ? "Live DJ spin · only songs this DJ played" : "Radio spin · station rotation"}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${mode === "live" ? "bg-[#1e4b8e] text-white" : "bg-neutral-800 text-white"}`}>{mode === "live" ? "Live DJ spin" : "Radio spin"}</span>
      </div>

      <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <span>Last 90 days are free. Older than 90 days is a paid search.</span>
        <button type="button" onClick={() => setPaid((v) => !v)} className="rounded border border-amber-300 bg-white px-2 py-1 text-xs font-semibold">{paid ? "Showing paid range" : "Search older (paid)"}</button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {loading && <p className="text-sm text-neutral-500">Loading…</p>}
      {!loading && visible.length === 0 && <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-neutral-500">No spins for this search.</div>}

      {visible.length > 0 && (
        <div className="overflow-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className={mode === "live" ? "bg-[#1e4b8e] text-left text-white" : "bg-neutral-800 text-left text-white"}>
              <tr>
                <th className="px-3 py-2 font-semibold">Type</th>
                <th className="px-3 py-2 font-semibold">Song</th>
                <th className="px-3 py-2 font-semibold">Artist</th>
                <th className="px-3 py-2 font-semibold">{mode === "live" ? "Station" : "Spins"}</th>
                <th className="px-3 py-2 font-semibold">Played</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row, i) => {
                const when = playedAt(row.played_at || row.last_played_at);
                return (
                  <tr key={`${row.title}-${i}`} className={i % 2 ? "bg-neutral-50" : "bg-white"}>
                    <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${mode === "live" ? "bg-[#1e4b8e] text-white" : "bg-neutral-200 text-neutral-700"}`}>{mode === "live" ? "Live DJ spin" : "Radio spin"}</span></td>
                    <td className="px-3 py-2 font-medium">{row.title || "Untitled"}</td>
                    <td className="px-3 py-2 text-neutral-600">{row.artist}</td>
                    <td className="px-3 py-2">{mode === "live" ? row.station : row.counts_all_time}</td>
                    <td className="px-3 py-2 text-neutral-500">{when ? formatDate(when.getTime()) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded border px-3 py-1 disabled:text-neutral-300">Prev</button>
          <span>Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:text-neutral-300">Next</button>
        </div>
      )}
    </div>
  );
}
