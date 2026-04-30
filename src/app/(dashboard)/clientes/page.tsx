"use client";

import { useState, useEffect } from "react";
import { Wifi, WifiOff, Monitor, Search, Plus, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";

interface Client {
  id: string;
  name: string;
  os: string;
  ip: string | null;
  online: boolean;
  lastSeen: string;
}

const filterGroups = ["Todos", "Windows", "macOS", "Online", "Desconectados"];

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "Ahora";
  if (mins < 60) return `Hace ${mins} min`;
  if (hours < 24) return `Hace ${hours}h`;
  return `Hace ${days}d`;
}

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todos");
  const [stats, setStats] = useState({ total: 0, online: 0, offline: 0 });

  useEffect(() => {
    fetchClients();
  }, []);

  async function fetchClients() {
    try {
      const res = await api.get("/api/clients");
      const data = await res.json();
      setClients(data.clients);
      setStats({ total: data.count, online: data.online, offline: data.offline });
    } catch {
      console.error("Error fetching clients");
    } finally {
      setLoading(false);
    }
  }

  const filtered = clients.filter((c) => {
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.os.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === "Todos" ||
      (filter === "Online" && c.online) ||
      (filter === "Desconectados" && !c.online) ||
      (filter === "Windows" && c.os.includes("Windows")) ||
      (filter === "macOS" && c.os.includes("macOS"));
    return matchSearch && matchFilter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-2 text-muted-foreground">
          <div className="relative flex size-4">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-cyan opacity-60" />
            <span className="relative inline-flex size-4 rounded-full bg-brand-cyan" />
          </div>
          <span className="text-sm">Cargando equipos...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-10">
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-[0.2em]">Equipos</p>
          <h1 className="text-2xl font-semibold tracking-tight">Clientes</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-brand-lime">{stats.online}</span> en línea
          </span>
          <button className="flex items-center gap-2 rounded-lg bg-brand-cyan px-4 py-2 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors">
            <Plus className="size-4" />
            Agregar equipo
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por nombre o SO..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border bg-card pl-9 pr-4 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-cyan transition-colors"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-card p-1">
          {filterGroups.map((g) => (
            <button
              key={g}
              onClick={() => setFilter(g)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filter === g
                  ? "bg-brand-cyan text-gray-950"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-card overflow-hidden">
        <div className="flex items-center gap-4 px-5 py-3 border-b border-border/30 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          <span className="w-8">Estado</span>
          <span className="flex-1">Equipo</span>
          <span className="w-32">Sistema</span>
          <span className="w-24">Última conexión</span>
          <span className="w-24">IP</span>
          <span className="w-8" />
        </div>

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Monitor className="size-10 text-muted-foreground mb-3" />
            <p className="text-sm font-medium">No se encontraron equipos</p>
            <p className="text-xs text-muted-foreground mt-1">Probá con otro filtro</p>
          </div>
        )}

        {filtered.map((client) => (
          <div
            key={client.id}
            className="flex items-center gap-4 px-5 py-4 border-b border-border/20 last:border-0 hover:bg-muted/20 transition-colors cursor-pointer group"
            onClick={() => window.location.href = `/clientes/${client.id}`}
          >
            <span className="w-8">
              {client.online ? (
                <Wifi className="size-4 text-brand-lime" />
              ) : (
                <WifiOff className="size-4 text-muted-foreground" />
              )}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{client.name}</p>
            </div>
            <div className="w-32 flex items-center gap-2">
              <Monitor className="size-4 text-muted-foreground shrink-0" />
              <span className="text-sm text-muted-foreground truncate">{client.os}</span>
            </div>
            <span className={`w-24 text-sm ${client.online ? "text-brand-lime" : "text-muted-foreground"}`}>
              {timeAgo(client.lastSeen)}
            </span>
            <span className="w-24 text-sm font-mono text-muted-foreground">
              {client.ip || "—"}
            </span>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          </div>
        ))}
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          Mostrando {filtered.length} de {clients.length} equipos
        </p>
      )}
    </div>
  );
}
