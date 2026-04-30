"use client";

import { useState } from "react";
import { Shield, Bell, Mail, Smartphone, Database, Monitor, Key, Save, TestTube, Clock } from "lucide-react";

const sections = [
  { id: "seguridad", label: "Seguridad", icon: Shield },
  { id: "notificaciones", label: "Notificaciones", icon: Bell },
  { id: "metodos", label: "Métodos 2FA", icon: Smartphone },
  { id: "sesiones", label: "Sesiones", icon: Clock },
  { id: "agente", label: "Agente", icon: Monitor },
];

export default function ConfiguracionPage() {
  const [active, setActive] = useState("seguridad");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex h-full">
      {/* ── Sidebar Navigation ── */}
      <div className="w-48 shrink-0 border-r border-border bg-card p-3 space-y-0.5">
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setActive(s.id)}
            className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active === s.id
                ? "bg-brand-cyan/10 text-brand-cyan"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <s.icon className="size-4 shrink-0" />
            {s.label}
          </button>
        ))}
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-auto p-10">
        {active === "seguridad" && (
          <div className="space-y-8 max-w-xl">
            <div>
              <h2 className="text-lg font-semibold">Seguridad</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Configurá los parámetros de seguridad de la plataforma.
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between rounded-xl bg-card p-5">
                <div className="flex items-start gap-3">
                  <Shield className="size-5 text-brand-cyan mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Autenticación de dos factores</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Exigir 2FA en cada sesión de soporte
                    </p>
                  </div>
                </div>
                <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-brand-cyan transition-colors">
                  <span className="inline-block size-4 translate-x-5 rounded-full bg-gray-950 transition-transform" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-card p-5">
                <div className="flex items-start gap-3">
                  <Key className="size-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Consentimiento obligatorio</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      El cliente debe aprobar explícitamente cada conexión
                    </p>
                  </div>
                </div>
                <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-brand-cyan transition-colors">
                  <span className="inline-block size-4 translate-x-5 rounded-full bg-gray-950 transition-transform" />
                </button>
              </div>

              <div className="space-y-3 rounded-xl bg-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Tiempo máximo de sesión</p>
                  <span className="text-sm text-muted-foreground">60 min</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="180"
                  defaultValue={60}
                  className="w-full accent-brand-cyan"
                />
                <p className="text-xs text-muted-foreground">
                  La sesión se cierra automáticamente cuando se agota el tiempo
                </p>
              </div>
            </div>

            <button
              onClick={handleSave}
              className="flex items-center gap-2 rounded-lg bg-brand-cyan px-5 py-2.5 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
            >
              <Save className="size-4" />
              {saved ? "Guardado" : "Guardar cambios"}
            </button>
          </div>
        )}

        {active === "notificaciones" && (
          <div className="space-y-8 max-w-xl">
            <div>
              <h2 className="text-lg font-semibold">Notificaciones</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Configurá cómo y cuándo recibís alertas.
              </p>
            </div>

            <div className="space-y-4">
              {[
                { label: "Nueva sesión solicitada", desc: "Te avisamos cuando un cliente pide soporte" },
                { label: "Sesión finalizada", desc: "Notificación cuando termina una sesión" },
                { label: "Cliente desconectado", desc: "Alerta cuando un agente pierde conexión" },
                { label: "Reporte semanal", desc: "Resumen de actividad cada lunes" },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl bg-card p-5">
                  <div className="flex items-start gap-3">
                    <Bell className="size-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-brand-cyan transition-colors">
                    <span className="inline-block size-4 translate-x-5 rounded-full bg-gray-950 transition-transform" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={handleSave}
              className="flex items-center gap-2 rounded-lg bg-brand-cyan px-5 py-2.5 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
            >
              <Save className="size-4" />
              {saved ? "Guardado" : "Guardar cambios"}
            </button>
          </div>
        )}

        {active === "metodos" && (
          <div className="space-y-8 max-w-xl">
            <div>
              <h2 className="text-lg font-semibold">Métodos 2FA</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Elegí qué métodos están disponibles para el consentimiento del cliente.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-card p-5">
                <div className="flex items-start gap-3">
                  <Mail className="size-5 text-brand-cyan mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Código por Email</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Envía un código de 6 dígitos al correo del cliente
                    </p>
                  </div>
                </div>
                <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-brand-cyan transition-colors">
                  <span className="inline-block size-4 translate-x-5 rounded-full bg-gray-950 transition-transform" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-card p-5">
                <div className="flex items-start gap-3">
                  <Smartphone className="size-5 text-brand-lime mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Código por SMS</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Envía un código de 6 dígitos al teléfono del cliente
                    </p>
                  </div>
                </div>
                <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-brand-cyan transition-colors">
                  <span className="inline-block size-4 translate-x-5 rounded-full bg-gray-950 transition-transform" />
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-border p-5">
              <div className="flex items-center gap-2 mb-3">
                <TestTube className="size-4 text-brand-cyan" />
                <p className="text-sm font-medium">Probar configuración</p>
              </div>
              <p className="text-xs text-muted-foreground">
                Enviá un código de prueba a tu email para verificar que el sistema funciona correctamente.
              </p>
              <button className="mt-3 flex items-center gap-2 rounded-lg bg-muted px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
                Enviar código de prueba
              </button>
            </div>

            <button
              onClick={handleSave}
              className="flex items-center gap-2 rounded-lg bg-brand-cyan px-5 py-2.5 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
            >
              <Save className="size-4" />
              {saved ? "Guardado" : "Guardar cambios"}
            </button>
          </div>
        )}

        {active === "sesiones" && (
          <div className="space-y-8 max-w-xl">
            <div>
              <h2 className="text-lg font-semibold">Sesiones</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Configurá el comportamiento de las sesiones de soporte.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-3 rounded-xl bg-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Timeout de inactividad</p>
                  <span className="text-sm text-muted-foreground">15 min</span>
                </div>
                <input type="range" min="5" max="60" defaultValue={15} className="w-full accent-brand-cyan" />
                <p className="text-xs text-muted-foreground">Si no hay actividad, se considera inactivo</p>
              </div>

              <div className="space-y-3 rounded-xl bg-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Grabación de pantalla</p>
                  <span className="text-xs text-muted-foreground">Desactivado</span>
                </div>
                <div className="flex items-center gap-2">
                  <button className="flex items-center gap-2 rounded-lg bg-brand-cyan px-4 py-2 text-xs font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors">
                    Activar
                  </button>
                  <button className="flex items-center gap-2 rounded-lg bg-muted px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
                    Solo incidentes
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={handleSave}
              className="flex items-center gap-2 rounded-lg bg-brand-cyan px-5 py-2.5 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
            >
              <Save className="size-4" />
              {saved ? "Guardado" : "Guardar cambios"}
            </button>
          </div>
        )}

        {active === "agente" && (
          <div className="space-y-8 max-w-xl">
            <div>
              <h2 className="text-lg font-semibold">Agente</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Descargá e instalá el agente en los equipos de tus clientes.
              </p>
            </div>

            <div className="rounded-xl bg-card p-6 border border-brand-cyan/10">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex size-12 items-center justify-center rounded-xl bg-brand-cyan/10">
                  <Monitor className="size-6 text-brand-cyan" />
                </div>
                <div>
                  <p className="text-sm font-medium">Agente Pixel IT Connect</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Versión 0.1.0 · Windows / macOS / Linux</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Instalá el agente en los equipos de tus clientes. Una vez instalado, van a aparecer en la lista de Clientes y vas a poder iniciar sesiones de soporte.
              </p>
              <div className="flex items-center gap-3">
                <button className="flex items-center gap-2 rounded-lg bg-brand-cyan px-4 py-2 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors">
                  Descargar instalador
                </button>
                <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                  Ver documentación
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-border p-5">
              <p className="text-xs text-muted-foreground">
                Compartí el instalador con tus clientes. La instalación es simple y no requiere conocimientos técnicos.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}