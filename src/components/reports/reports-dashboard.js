"use client";

import React, { useEffect, useState, useCallback } from "react";
import { getSongs, getDJs } from "@/network/actions-api";

const LIVE_DAYS = 14;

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

export default function ReportsDashboard({ onPickDj }) {
  const [loading, setLoading] = useState(true);
  const [djs, setDjs] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const cutoff = Date.now() - LIVE_DAYS * 24 * 60 * 60 * 1000;
      const list = await getDJs();
      const rows = [];
      await Promise.all(
        (list || []).map(async (dj) => {
          try {
            const { items } = await getSongs("", 1, "lastPlayedDecrease", null, dj.value);
            let spins = 0;
            let latest = null;
            let song = "";
            for (const it of items || []) {
              if (blocked(it.title)) continue;
              const when = playedAt(it.last_played_at);
              if (!when || when.getTime() < cutoff) continue;
              const live = Number(it.counts_live_streams || 0);
              if (live <= 0) continue;
              spins += live;
              if (!latest || when > latest) {
                latest = when;
                song = it.title;
              }
            }
            if (latest) rows.push({ id: dj.value, name: dj.label, spins, latest, song });
          } catch {
            /* skip a DJ that fails */
          }
        })
      );
      rows.sort((a, b) => b.latest - a.latest);
      setDjs(rows);
    } catch (e) {
      setError(e?.message || "Could not load live DJs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-4">
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1e4b8e]">Live DJ feed</p>
          <h2 className="text-lg font-bold text-neutral-900">DJs who went live · last 14 days</h2>
        </div>
        <p className="text-xs text-neutral-500">{loading ? "Loading…" : `${djs.length} live`}</p>
      </div>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      {!loading && djs.length === 0 && <p className="text-sm text-neutral-500">No live DJ spins in the last 14 days.</p>}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {djs.map((dj) => (
          <button
            key={dj.id}
            type="button"
            onClick={() => onPickDj && onPickDj(String(dj.id))}
            className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-left hover:border-[#1e4b8e]"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-900">{dj.name}</span>
              <span className="rounded-full bg-[#1e4b8e] px-2 py-0.5 text-xs text-white">Live</span>
            </div>
            <p className="truncate text-sm text-neutral-600">{dj.song}</p>
            <p className="text-xs text-neutral-500">{dj.spins} live spins · {dj.latest.toLocaleString()}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
