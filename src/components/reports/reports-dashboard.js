"use client";

import React, { useEffect, useState } from "react";

const LIVE_URL = "https://thevolumecontrol.com/reports/live-dj-spins.json";

export default function ReportsDashboard({ onPickDj }) {
  const [feed, setFeed] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetch(LIVE_URL, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (mounted) setFeed(data.feed || []);
      })
      .catch((e) => {
        if (mounted) setError(e?.message || "Could not load live DJs");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-4">
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1e4b8e]">Live DJ stream</p>
          <h2 className="text-lg font-bold text-neutral-900">DJs on the air · last 14 days</h2>
          <p className="text-xs text-neutral-500">Only songs this DJ actually played. Not station rotation.</p>
        </div>
        <p className="text-xs text-neutral-500">{loading ? "Loading…" : `${feed.length} live`}</p>
      </div>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      {!loading && feed.length === 0 && <p className="text-sm text-neutral-500">No live DJ spins in the last 14 days.</p>}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {feed.map((dj) => (
          <button
            key={dj.id}
            type="button"
            onClick={() => onPickDj && onPickDj(String(dj.id))}
            className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-left hover:border-[#1e4b8e]"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-900">{dj.name}</span>
              <span className="rounded-full bg-[#1e4b8e] px-2 py-0.5 text-xs text-white">Live DJ spin</span>
            </div>
            <p className="truncate text-sm text-neutral-600">{dj.last_song}</p>
            <p className="text-xs text-neutral-500">{dj.spins} live DJ spins · {(dj.stations || []).join(", ")}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
