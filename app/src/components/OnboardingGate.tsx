"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useProfile } from "@/lib/useBrain";

/** Sends anyone who has not finished the first-run setup to /onboarding, from any page. */
export default function OnboardingGate() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, ready } = useProfile();
  const pending = ready && !profile?.completedAt && !pathname.startsWith("/onboarding") && pathname!=="/demo";
  useEffect(() => {
    if (pending) router.replace("/onboarding");
  }, [pending, router]);
  return null;
}
