"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function VersionWatch() {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 12000);
    return () => window.clearInterval(timer);
  }, [router]);
  return null;
}
