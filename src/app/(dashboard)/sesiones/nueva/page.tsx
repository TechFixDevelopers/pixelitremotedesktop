"use client";

import { Mail, Smartphone, Shield } from "lucide-react";

export default function NuevaSesionPage() {
  return (
    <div className="space-y-10 p-10 max-w-xl">
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground uppercase tracking-[0.2em]">Sesiones</p>
        <h1 className="text-2xl font-semibold tracking-tight">Nueva sesión</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Elegí cómo el cliente aprobará el acceso a su equipo.
        </p>
      </div>

      <div className="space-y-3">
        <button
          onClick={() => window.location.href = "/sesiones/nueva/email"}
          className="w-full flex items-center gap-5 rounded-xl bg-card p-6 transition-all hover:bg-brand-cyan/[0.03] border border-transparent hover:border-brand-cyan/20"
        >
          <div className="flex size-12 items-center justify-center rounded-xl bg-brand-cyan/10 shrink-0">
            <Mail className="size-6 text-brand-cyan" />
          </div>
          <div className="flex-1 text-left">
            <p className="text-base font-medium">Código por Email</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Se envía un código de 6 dígitos al correo del cliente
            </p>
          </div>
        </button>

        <button
          onClick={() => window.location.href = "/sesiones/nueva/sms"}
          className="w-full flex items-center gap-5 rounded-xl bg-card p-6 transition-all hover:bg-brand-lime/[0.03] border border-transparent hover:border-brand-lime/20"
        >
          <div className="flex size-12 items-center justify-center rounded-xl bg-brand-lime/10 shrink-0">
            <Smartphone className="size-6 text-brand-lime" />
          </div>
          <div className="flex-1 text-left">
            <p className="text-base font-medium">Código por SMS</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Se envía un código de 6 dígitos al teléfono del cliente
            </p>
          </div>
        </button>
      </div>

      <div className="flex gap-4 rounded-xl border border-success/10 bg-success/[0.03] p-5">
        <Shield className="size-6 text-success shrink-0 mt-0.5" />
        <div>
          <p className="text-base font-medium">Conexión segura</p>
          <p className="text-sm text-muted-foreground mt-1">
            WebRTC con TLS 1.3 punto a punto. El cliente puede revocar el acceso
            en cualquier momento. Cada acción queda registrada.
          </p>
        </div>
      </div>
    </div>
  );
}