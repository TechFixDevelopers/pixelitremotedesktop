"use client";

import { useState } from "react";
import { Search, Calendar, Download, Clock, Monitor, CheckCircle, XCircle, ChevronDown } from "lucide-react";

const sessions = [
  { id: 1, client: "Recepción — PC01", soporte: "Carlos Carabajal", fecha: "29/04/2026", hora: "14:32", duracion: "24m 15s", resultado: "Resuelto", metodo: "Email" },
  { id: 2, client: "Administración — NOTE02", soporte: "Carlos Carabajal", fecha: "29/04/2026", hora: "10:15", duracion: "18m 42s", resultado: "Resuelto", metodo: "SMS" },
  { id: 3, client: "RRHH — PC06", soporte: "Carlos Carabajal", fecha: "28/04/2026", hora: "16:45", duracion: "7m 03s", resultado: "Resuelto", metodo: "Email" },
  { id: 4, client: "Gerencia — PC04", soporte: "Carlos Carabajal", fecha: "27/04/2026", hora: "09:22", duracion: "—", resultado: "Cancelado", metodo: "Email" },
  { id: 5, client: "Sala de reuniones — PC07", soporte: "Carlos Carabajal", fecha: "26/04/2026", hora: "11:08", duracion: "31m 50s", resultado: "Resuelto", metodo: "SMS" },
  { id: 6, client: "Contabilidad — DESK08", soporte: "Carlos Carabajal", fecha: "25/04/2026", hora: "15:30", duracion: "12m 10s", resultado: "Resuelto", metodo: "Email" },
  { id: 7, client: "Depósito — PC03", soporte: "Carlos Carabajal", fecha: "24/04/2026", hora: "08:55", duracion: "45m 22s", resultado: "Resuelto", metodo: "Email" },
  { id: 8, client: "Ventas — NOTE05", soporte: "Carlos Carabajal", fecha: "23/04/2026", hora: "13:10", duracion: "9m 55s", resultado: "Cancelado", metodo: "SMS" },
];

export default function HistorialPage() {
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");

  const filtered = sessions.filter((s) => {
    const matchSearch = s.client.toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  return (
    <div className="space-y-8 p-10">
      {/* ── Header ── */}
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-[0.2em]">Registro</p>
          <h1 className="text-2xl font-semibold tracking-tight">Historial de sesiones</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            <Download className="size-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* ── Stats Summary ── */}
      <div className="grid grid-cols-4 gap-4">
        <div className="rounded-xl bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground mb-1">Total sesiones</p>
          <p className="text-2xl font-bold">48</p>
        </div>
        <div className="rounded-xl bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground mb-1">Resueltas</p>
          <p className="text-2xl font-bold text-brand-lime">41</p>
        </div>
        <div className="rounded-xl bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground mb-1">Canceladas</p>
          <p className="text-2xl font-bold text-muted-foreground">7</p>
        </div>
        <div className="rounded-xl bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground mb-1">Tiempo medio</p>
          <p className="text-2xl font-bold">18m 42s</p>
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border bg-card pl-9 pr-4 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-cyan transition-colors"
          />
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
          <Calendar className="size-4 text-muted-foreground" />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="text-sm text-muted-foreground bg-transparent focus:outline-none"
          />
        </div>
      </div>

      {/* ── Table ── */}
      <div className="rounded-xl bg-card overflow-hidden">
        <div className="flex items-center gap-4 px-5 py-3 border-b border-border/30 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          <span className="w-8">#</span>
          <span className="flex-1">Equipo</span>
          <span className="w-28">Fecha</span>
          <span className="w-20">Hora</span>
          <span className="w-24">Duración</span>
          <span className="w-24">Método</span>
          <span className="w-24">Resultado</span>
        </div>
        {filtered.map((s, i) => (
          <div
            key={s.id}
            className="flex items-center gap-4 px-5 py-4 border-b border-border/20 last:border-0 hover:bg-muted/20 transition-colors cursor-pointer"
          >
            <span className="w-8 text-xs text-muted-foreground">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{s.client}</p>
              <p className="text-xs text-muted-foreground">Carlos Carabajal</p>
            </div>
            <span className="w-28 text-sm text-muted-foreground">{s.fecha}</span>
            <span className="w-20 text-sm font-mono text-muted-foreground">{s.hora}</span>
            <span className="w-24 text-sm font-mono text-muted-foreground">{s.duracion}</span>
            <span className="w-24">
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                s.metodo === "Email"
                  ? "bg-brand-cyan/10 text-brand-cyan"
                  : "bg-brand-lime/10 text-brand-lime"
              }`}>
                {s.metodo}
              </span>
            </span>
            <span className="w-24">
              <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                s.resultado === "Resuelto"
                  ? "text-brand-lime"
                  : "text-muted-foreground"
              }`}>
                {s.resultado === "Resuelto" ? (
                  <CheckCircle className="size-3.5" />
                ) : (
                  <XCircle className="size-3.5" />
                )}
                {s.resultado}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}