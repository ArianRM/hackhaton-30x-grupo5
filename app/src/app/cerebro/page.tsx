import { Suspense } from "react";
import Ask from "@/components/Ask";

/** Cerebro: questions about the whole organization, from any area. */
export default function Cerebro() {
  return (
    <Suspense fallback={null}>
      <Ask modo="cerebro" />
    </Suspense>
  );
}
