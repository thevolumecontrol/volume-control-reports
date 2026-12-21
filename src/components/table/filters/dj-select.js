"use client";

import React, { useState, useEffect, useMemo } from "react";
import Selector from "@/uikit/selector";
import { getDJs } from "@/network/actions-api";

function uniqueDjs(list) {
  const seen = new Map();
  for (const dj of list || []) {
    const key = String(dj.label || "").trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.set(key, dj);
  }
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export default function DjSelect({ value, onChange }) {
  const [djs, setDjs] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    getDJs()
      .then((list) => {
        if (mounted) setDjs(uniqueDjs(list));
      })
      .catch((e) => {
        if (mounted) setError(e?.message ?? "Failed to load DJs");
      });
    return () => {
      mounted = false;
    };
  }, []);

  const options = useMemo(
    () => [{ value: "", label: "All DJs" }, ...djs],
    [djs]
  );

  return (
    <div className="flex flex-col gap-2">
      {error && <div className="text-sm text-red-500">{error}</div>}
      <div className="w-56">
        <Selector
          value={value}
          onChange={onChange}
          options={options}
          placeholder="Choose a DJ"
          clearable
        />
      </div>
    </div>
  );
}
