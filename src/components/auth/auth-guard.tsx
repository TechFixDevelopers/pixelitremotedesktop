"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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
    fetch("http://localhost:3002/api/auth/verify", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Invalid token");
      })
      .catch(() => {
        localStorage.removeItem("pixelit_token");
        localStorage.removeItem("pixelit_user");
        router.push("/login");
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
