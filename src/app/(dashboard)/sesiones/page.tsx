"use client";

import { useState, useEffect } from "react";
import { Clock, Monitor, User, Lock, Eye, X, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";

interface ActiveSession {
  id: string;
  clientId: string;
  clientName: string;
  soporteName: string;
  startedAt: string;
  duration: number;
  type: string;
  status: string;
  meshNodeId?: string;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

export default function SesionesPage() {
  const [tab, setTab] = useState<"activas" | "pendientes">("activas");
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
  }, []);

  async function fetchSessions() {
    try {
      const res = await api.get("/api/sessions/active");
      if (res.ok) {
        const data = await res.json();
        setActiveSessions(data.sessions);
      }
    } catch {
      // API not available
    } finally {
      setLoading(false);
    }
  }

  const handleEndSession = async (sessionId: string) => {
    try {
      await api.post("/api/sessions/end", { sessionId });
      setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch {
      console.error("Error ending session");
    }
  };

  return (
    <div className="space-y-8 p-10">
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-[0.2em]">Sesiones</p>
          <h1 className="text-2xl font-semibold tracking-tight">Sesiones activas</h1>
        </div>
        <button
          onClick={() => window.location.href = "/sesiones/nueva"}
          className="flex items-center gap-2 rounded-lg bg-brand-cyan px-4 py-2 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
        >
          <RefreshCw className="size-4" />
          Nueva sesión
        </button>
      </div>

      <div className="flex items-center gap-1 rounded-lg bg-card p-1 w-fit">
        <button
          onClick={() => setTab("activas")}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            tab === "activas"
              ? "bg-brand-cyan text-gray-950"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-lime opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-brand-lime" />
          </span>
          <span>Activas ({activeSessions.length})</span>
        </button>
        <button
          onClick={() => setTab("pendientes")}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            tab === "pendientes"
              ? "bg-brand-cyan text-gray-950"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Clock className="size-4" />
          <span>Pendientes (0)</span>
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="flex items-center gap-2 text-muted-foreground">
            <div className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-cyan opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-brand-cyan" />
            </div>
            <span className="text-sm">Cargando...</span>
          </div>
        </div>
      )}

      {!loading && tab === "activas" && (
        <div className="space-y-3">
          {activeSessions.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 rounded-xl bg-card text-center">
              <Monitor className="size-10 text-muted-foreground mb-3" />
              <p className="text-sm font-medium">No hay sesiones activas</p>
              <p className="text-xs text-muted-foreground mt-1">Iniciá una nueva sesión de soporte</p>
              <button
                onClick={() => window.location.href = "/sesiones/nueva"}
                className="mt-4 flex items-center gap-2 rounded-lg bg-brand-cyan px-4 py-2 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
              >
                Nueva sesión
              </button>
            </div>
          )}

          {activeSessions.map((session) => (
            <div key={session.id} className="rounded-xl bg-card p-6 border border-brand-lime/10">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-brand-cyan/10">
                    <Monitor className="size-5 text-brand-cyan" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{session.clientName}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <User className="size-3" />
                        {session.soporteName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="size-3" />
                        hace {formatDuration(session.duration)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Lock className="size-3 text-brand-lime" />
                      <span className="text-xs text-brand-lime">{session.type}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.location.href = `/sesiones/${session.id}/viewer`}
                    className="flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Eye className="size-3.5" />
                    Ver pantalla
                  </button>
                  <button
                    onClick={() => handleEndSession(session.id)}
                    className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20 transition-colors"
                  >
                    <X className="size-3.5" />
                    Finalizar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
