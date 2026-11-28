import { Suspense } from "react";
import ClientView from "@/components/ClientView";

export default function ClientePage() {
  return (
    <Suspense fallback={null}>
      <ClientView />
    </Suspense>
  );
}
