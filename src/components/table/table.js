"use client";
import React, { useState, useEffect, useMemo } from "react";
import SearchBar from "@/components/table/search-bar";
import { getSongs, getStations, getDJs, getDjSongs } from "@/network/actions-api";
import { formatDate } from "@/utils/date-formatter";

const PAGE_SIZE = 25;

function playedAtMs(value) {
  const n = Number(value || 0);
  if (!n) return 0;
  return n < 10 ** 12 ? n * 1000 : n;
}

function matches(item, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  return `${item.title} ${item.artist}`.toLowerCase().includes(q);
}

export default function Table({ station, dj }) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stations, setStations] = useState([]);
  const [djs, setDjs] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getStations().then(setStations).catch(() => {});
    getDJs().then(setDjs).catch(() => {});
  }, []);

  const onSearch = (text) => {
    setQuery((text || "").trim());
    setPage(1);
  };

  useEffect(() => {
    setPage(1);
  }, [station, dj]);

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
        if (dj) {
          const all = await getDjSongs(station, dj);
          const filtered = all.filter((it) => matches(it, query));
          if (!mounted) return;
          setRows(filtered);
          setPages(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
          setReady(true);
        } else {
          const { items, meta } = await getSongs(station, page, "lastPlayedDecrease", query, null);
          if (!mounted) return;
          setRows(items);
          setPages(meta.pageTotal || (meta.nextPage ? page + 1 : page));
          setReady(true);
        }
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
  }, [station, dj, query, page]);

  const visible = useMemo(() => {
    if (dj) return rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return rows;
  }, [rows, page, dj]);

  const stationName = (stations.find((s) => String(s.value) === String(station)) || {}).label || (station ? "Station" : "All stations");
  const djName = (djs.find((d) => String(d.value) === String(dj)) || {}).label || "";
  const summary = [station ? stationName : "", djName, query].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col gap-3">
      <SearchBar onSearch={onSearch} placeholder="Search a song or artist" />
      <div className="flex items-center justify-between gap-3 text-sm text-neutral-600">
        <span>{ready ? summary || "All stations" : "Pick a station or a DJ to start."}</span>
        <span>{ready && dj ? `${rows.length} songs` : ""}</span>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!ready && !loading && (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-neutral-500">
          Choose a station, a DJ, or type a song.
        </div>
      )}
      {loading && <p className="text-sm text-neutral-500">Loading spins…</p>}
      {ready && !loading && visible.length === 0 && (
        <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-neutral-500">
          No spins found for that search.
        </div>
      )}
      {visible.length > 0 && (
        <div className="overflow-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[#1e4b8e] text-left text-white">
              <tr>
                <th className="px-3 py-2 font-semibold">Song</th>
                <th className="px-3 py-2 font-semibold">Artist</th>
                <th className="px-3 py-2 font-semibold">Spins</th>
                <th className="px-3 py-2 font-semibold">Last played</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row, i) => (
                <tr key={`${row.title}-${i}`} className={i % 2 ? "bg-neutral-50" : "bg-white"}>
                  <td className="px-3 py-2 font-medium">{row.title || "Untitled"}</td>
                  <td className="px-3 py-2 text-neutral-600">{row.artist}</td>
                  <td className="px-3 py-2">{dj ? row.counts_live_streams || row.counts_all_time : row.counts_all_time}</td>
                  <td className="px-3 py-2 text-neutral-500">{formatDate(playedAtMs(row.last_played_at))}</td>
                </tr>
              ))}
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
