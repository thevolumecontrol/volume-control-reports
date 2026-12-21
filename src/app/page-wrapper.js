"use client";

import React, { useState } from "react";
import Filters from "@/components/table/filters";
import Table from "@/components/table/table";
import PaymentSuccessModal from "@/components/modals/payment-success";

export default function PageWrapper() {
  const [station, setStation] = useState("");
  const [dj, setDj] = useState("");

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="border-b border-neutral-200 pb-3">
          <h1 className="text-2xl font-bold text-[#1e4b8e]">Find spins</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Pick a station, a DJ, or both. Then search a song. Results cover every page.
          </p>
        </div>
        <Filters station={station} onStationChange={setStation} dj={dj} onDjChange={setDj} />
        <Table station={station} dj={dj} />
      </div>
      <PaymentSuccessModal />
    </>
  );
}
