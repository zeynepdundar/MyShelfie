'use client';

import { Suspense } from "react";

import { RecapPage } from "@/components/pages/recap-page";

export default function Recap() {
  // useSearchParams (?year=) Suspense sınırı ister
  return (
    <Suspense fallback={null}>
      <RecapPage />
    </Suspense>
  );
}
