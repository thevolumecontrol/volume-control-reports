"use client";

import React from "react";
import StationSelect from "./station-select";
import DjSelect from "./dj-select";

export default function Filters({ station, onStationChange, dj, onDjChange, stationOptions, className = "" }) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row sm:items-end ${className}`}>
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-500">DJ</p>
        <DjSelect value={dj} onChange={onDjChange} />
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-500">Station</p>
        <StationSelect value={station} onChange={onStationChange} options={stationOptions} />
      </div>
    </div>
  );
}
