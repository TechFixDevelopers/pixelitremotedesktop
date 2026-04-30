"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("pixelit_token");

    if (!token) {
      router.push("/login");
      return;
    }

    // Verify token is still valid
    // #18: Only clear tokens/redirect on 401 (handled by api module).
    // On network errors, just stop checking and let user stay.
    api.get("/api/auth/verify")
      .catch(() => {
        // Network error or 401 already handled by api module — don't clear tokens here
      })
      .finally(() => setChecking(false));
  }, [router]);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-muted-foreground">
          <div className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-cyan opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-brand-cyan" />
          </div>
          <span className="text-sm">Verificando sesión...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
