"use client";

import React, { useState } from "react";
import Filters from "@/components/table/filters";
import Table from "@/components/table/table";
import PaymentSuccessModal from "@/components/modals/payment-success";
import ReportsDashboard from "@/components/reports/reports-dashboard";

export default function PageWrapper() {
  const [station, setStation] = useState("");
  const [dj, setDj] = useState("");

  return (
    <>
      <div className="flex flex-col gap-5">
        <ReportsDashboard onPickDj={(id) => { setDj(id); setStation(""); }} />
        <div className="border-b border-neutral-200 pb-3">
          <h1 className="text-2xl font-bold text-[#1e4b8e]">Search spins</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Live is a DJ on the air. Rotation is the station playlist. They are counted separately.
            Last 90 days are free. Older searches are a paid report.
          </p>
        </div>
        <Filters station={station} onStationChange={setStation} dj={dj} onDjChange={setDj} />
        <Table station={station} dj={dj} onStationChange={setStation} />
      </div>
      <PaymentSuccessModal />
    </>
  );
}
