"use client";

import React, { useState } from "react";
import Filters from "@/components/table/filters";
import Table from "@/components/table/table";
import PaymentSuccessModal from "@/components/modals/payment-success";
import ReportsDashboard from "@/components/reports/reports-dashboard";

export default function PageWrapper() {
  const [station, setStation] = useState("");
  const [dj, setDj] = useState("");
  const [mode, setMode] = useState("live");

  return (
    <>
      <div className="flex flex-col gap-5">
        <ReportsDashboard onPickDj={(id) => { setDj(id); setStation(""); setMode("live"); }} />
        <div className="border-b border-neutral-200 pb-3">
          <h1 className="text-2xl font-bold text-[#1e4b8e]">Search spins</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Live DJ spin is a DJ on the air. Radio spin is station rotation. They are not the same.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setMode("live")} className={`rounded-full px-3 py-1 text-sm font-semibold ${mode === "live" ? "bg-[#1e4b8e] text-white" : "bg-neutral-100"}`}>Live DJ spin</button>
            <button type="button" onClick={() => { setMode("rotation"); setDj(""); }} className={`rounded-full px-3 py-1 text-sm font-semibold ${mode === "rotation" ? "bg-neutral-800 text-white" : "bg-neutral-100"}`}>Radio spin</button>
          </div>
        </div>
        <Filters station={station} onStationChange={setStation} dj={dj} onDjChange={(id) => { setDj(id); setMode("live"); }} />
        <Table station={station} dj={dj} mode={mode} onStationChange={setStation} />
      </div>
      <PaymentSuccessModal />
    </>
  );
}
