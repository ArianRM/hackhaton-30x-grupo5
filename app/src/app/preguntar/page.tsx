import { Suspense } from "react";
import Ask from "@/components/Ask";

export default function Preguntar() {
  return (
    <Suspense fallback={null}>
      <Ask />
    </Suspense>
  );
}
