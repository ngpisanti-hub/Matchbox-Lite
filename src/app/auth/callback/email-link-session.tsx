"use client";

import { useEffect, useRef } from "react";

import { completeEmailLink } from "@/lib/auth/email-link";
import { createClient } from "@/lib/supabase/client";

export function EmailLinkSession() {
  // Preserve the operation during effect replay, but start fresh on a new visit.
  const completion = useRef<Promise<string> | null>(null);
  useEffect(() => {
    let active = true;
    completion.current ??= completeEmailLink(new URL(window.location.href), {
      clearUrl: () => window.history.replaceState(null, "", "/auth/callback"),
      createAuth: () => createClient().auth,
    });
    void completion.current.then((destination) => {
      // A full navigation ensures server components read the new auth cookies.
      if (active) window.location.replace(destination);
    });
    return () => { active = false; };
  }, []);

  return <p role="status">กำลังยืนยันบัญชี…</p>;
}
