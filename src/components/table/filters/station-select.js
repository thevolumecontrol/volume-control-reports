"use client";

import React, { useState, useEffect } from "react";
import Selector from "@/uikit/selector";
import { getStations } from "@/network/actions-api";

export default function StationSelect({ value, onChange, options }) {
  const [stations, setStations] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (options) return;
    let mounted = true;
    getStations()
      .then((list) => {
        if (mounted) setStations([{ value: "", label: "All stations" }, ...list]);
      })
      .catch((e) => {
        if (mounted) setError(e?.message ?? "Failed to load stations");
      });
    return () => {
      mounted = false;
    };
  }, [options]);

  const list = options || stations;

  return (
    <div className="flex flex-col gap-2">
      {error && <div className="text-sm text-red-500">{error}</div>}
      <div className="w-56">
        <Selector value={value} onChange={onChange} options={list} placeholder="Choose a station" />
      </div>
    </div>
  );
}
