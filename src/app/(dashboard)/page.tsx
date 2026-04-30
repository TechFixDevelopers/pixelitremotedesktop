"use client";

import { useState, useEffect } from "react";
import { Wifi, Monitor, Clock, CheckCircle, Plus, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";

interface Stats {
  equiposOnline: number;
  sesionesHoy: number;
  slaMedio: string;
  resolucion: string;
}

interface Client {
  id: string;
  name: string;
  os: string;
  online: boolean;
  lastSeen: string;
}

interface ActiveSession {
  id: string;
  clientName: string;
  soporteName: string;
  startedAt: string;
  type: string;
  status: string;
}

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Ahora";
  if (mins < 60) return `Hace ${mins} min`;
  return `Hace ${Math.floor(mins / 60)}h`;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    equiposOnline: 0,
    sesionesHoy: 0,
    slaMedio: "—",
    resolucion: "—",
  });
  const [recentClients, setRecentClients] = useState<Client[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    try {
      const [clientsRes, sessionsRes] = await Promise.all([
        api.get("/api/clients"),
        api.get("/api/sessions/active"),
      ]);

      if (clientsRes.ok) {
        const clientsData = await clientsRes.json();
        setRecentClients(clientsData.clients.slice(0, 5));
        setStats((s) => ({ ...s, equiposOnline: clientsData.online }));
      }

      if (sessionsRes.ok) {
        const sessionsData = await sessionsRes.json();
        setActiveSessions(sessionsData.sessions);
        setStats((s) => ({ ...s, sesionesHoy: sessionsData.count }));
      }
    } catch {
      // API not available, show placeholder
    } finally {
      setLoading(false);
    }
  }

  const statsList = [
    { label: "Equipos online", value: stats.equiposOnline, icon: Wifi, color: "text-brand-lime" },
    { label: "Sesiones hoy", value: stats.sesionesHoy, icon: Monitor, color: "text-brand-cyan" },
    { label: "SLA medio", value: stats.slaMedio || "—", icon: Clock, color: "text-warning" },
    { label: "Resolución", value: stats.resolucion || "—", icon: CheckCircle, color: "text-success" },
  ];

  return (
    <div className="space-y-10 p-10">
      {/* ── Header ── */}
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-[0.2em]">Panel</p>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          {loading && <p className="text-xs text-muted-foreground mt-1">Conectando con servidor...</p>}
        </div>
        <button
          onClick={() => window.location.href = "/sesiones/nueva"}
          className="flex items-center gap-2 rounded-lg bg-brand-cyan px-4 py-2 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
        >
          <Plus className="size-4" />
          Nueva sesión
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {statsList.map((s) => (
          <div key={s.label} className="flex flex-col gap-4 rounded-xl bg-card p-6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                {s.label}
              </span>
              <s.icon className={`size-5 ${s.color}`} />
            </div>
            <span className="text-3xl font-bold tracking-tight tabular-nums">
              {loading ? "—" : s.value}
            </span>
          </div>
        ))}
      </div>

      {/* ── Active Sessions ── */}
      {activeSessions.length > 0 && (
        <div>
          <div className="mb-4 flex items-center gap-2">
            <div className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-lime opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-brand-lime" />
            </div>
            <h2 className="text-base font-medium">Sesiones activas</h2>
            <span className="text-xs text-muted-foreground">({activeSessions.length})</span>
          </div>
          <div className="space-y-3">
            {activeSessions.map((session) => (
              <div key={session.id} className="rounded-xl bg-card p-5 border border-brand-lime/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Monitor className="size-5 text-brand-cyan" />
                    <div>
                      <p className="text-sm font-medium">{session.clientName}</p>
                      <p className="text-xs text-muted-foreground">{session.soporteName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => window.location.href = `/sesiones/${session.id}/viewer`}
                      className="flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Ver pantalla
                    </button>
                    <button className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20 transition-colors">
                      Finalizar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Clients ── */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-medium">Equipos</h2>
          <button
            onClick={() => window.location.href = "/clientes"}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Ver todos
            <ArrowRight className="size-4" />
          </button>
        </div>

        <div className="rounded-xl bg-card overflow-hidden">
          {recentClients.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Monitor className="size-10 text-muted-foreground mb-3" />
              <p className="text-sm font-medium">Sin equipos registrados</p>
              <p className="text-xs text-muted-foreground mt-1">Los equipos con el agente instalado aparecerán acá</p>
            </div>
          )}
          {recentClients.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-4 px-5 py-4 border-b border-border/20 last:border-0 hover:bg-muted/20 transition-colors cursor-pointer"
              onClick={() => window.location.href = `/clientes/${c.id}`}
            >
              <span
                className={`size-2.5 shrink-0 rounded-full ${
                  c.online ? "bg-brand-lime" : "bg-muted-foreground/30"
                }`}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{c.name}</p>
                <p className="text-xs text-muted-foreground">{c.os}</p>
              </div>
              <span className={`text-sm ${c.online ? "text-brand-lime" : "text-muted-foreground"}`}>
                {c.online ? "En línea" : timeAgo(c.lastSeen)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
