"use client";

import { useState, useEffect, use } from "react";
import {
  Monitor,
  User,
  Clock,
  ArrowLeft,
  ExternalLink,
  Shield,
  X,
  Wifi,
  WifiOff,
  Copy,
  Check,
} from "lucide-react";
import { api } from "@/lib/api";

interface SessionData {
  id: string;
  clientId: string;
  clientName: string;
  soporteName: string;
  meshNodeId: string;
  type: string;
  status: string;
  startedAt: string;
  consentMethod: string;
}

interface ConnectData {
  sessionId: string;
  clientName: string;
  soporteName: string;
  meshNodeId: string;
  deviceUrl: string;
}

function formatDuration(startedAt: string): string {
  const start = new Date(startedAt).getTime();
  const now = Date.now();
  const diff = Math.floor((now - start) / 1000);
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ViewerPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = use(params);
  const [session, setSession] = useState<SessionData | null>(null);
  const [connect, setConnect] = useState<ConnectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [duration, setDuration] = useState("0:00");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchSession();
  }, [sessionId]);

  useEffect(() => {
    if (!session) return;
    const interval = setInterval(() => {
      setDuration(formatDuration(session.startedAt));
    }, 1000);
    return () => clearInterval(interval);
  }, [session]);

  async function fetchSession() {
    try {
      const res = await api.get(`/api/sessions/${sessionId}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error cargando sesión");
      }
      const data = await res.json();
      setSession(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleConnect() {
    setLoading(true);
    setError("");

    try {
      const res = await api.get(`/api/sessions/${sessionId}/connect`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error conectando");
      }

      setConnect(data);
      window.open(data.deviceUrl, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const handleCopyUrl = async () => {
    if (!connect?.deviceUrl) return;
    try {
      await navigator.clipboard.writeText(connect.deviceUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  };

  if (loading && !session) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-2 text-muted-foreground">
          <div className="relative flex size-4">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-cyan opacity-60" />
            <span className="relative inline-flex size-4 rounded-full bg-brand-cyan" />
          </div>
          <span className="text-sm">Cargando sesión...</span>
        </div>
      </div>
    );
  }

  if (error && !session) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-10 text-center">
        <Monitor className="size-10 text-muted-foreground mb-3" />
        <p className="text-sm font-medium">{error}</p>
        <button
          onClick={() => (window.location.href = "/sesiones")}
          className="mt-4 flex items-center gap-2 rounded-lg bg-muted px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          Volver a sesiones
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-10 max-w-3xl">
      {/* Back */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => (window.location.href = "/sesiones")}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          Volver a sesiones
        </button>
      </div>

      {/* Session header */}
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground uppercase tracking-[0.2em]">
          Escritorio remoto
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {session?.clientName || "Cliente"}
        </h1>
      </div>

      {/* Session Card */}
      <div className="rounded-xl bg-card p-6 border border-brand-lime/20">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-brand-lime/10">
              <Monitor className="size-6 text-brand-lime" />
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-medium">{session?.clientName}</p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <User className="size-3" />
                  {session?.soporteName}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="size-3" />
                  {duration}
                </span>
                <span className="flex items-center gap-1">
                  <Shield className="size-3" />
                  {session?.consentMethod === "email"
                    ? "Email"
                    : session?.consentMethod === "sms"
                      ? "SMS"
                      : "Consentimiento"}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-lime opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand-lime" />
                </span>
                <span className="text-xs text-brand-lime font-medium">
                  Sesión activa
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={async () => {
              try {
                await api.post("/api/sessions/end", {
                  sessionId: session?.id,
                });
                window.location.href = "/sesiones";
              } catch {
                console.error("Error ending session");
              }
            }}
            className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-2 text-xs font-medium text-destructive hover:bg-destructive/20 transition-colors"
          >
            <X className="size-3.5" />
            Finalizar sesión
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Connect Button */}
      {!connect && (
        <div className="space-y-4">
          <button
            onClick={handleConnect}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 rounded-xl bg-brand-lime py-5 text-base font-semibold text-gray-950 hover:bg-brand-lime/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ExternalLink className="size-5" />
            {loading ? "Conectando..." : "Abrir escritorio remoto"}
          </button>

          <div className="flex gap-4 rounded-xl border border-info/10 bg-info/[0.03] p-5">
            <Shield className="size-5 text-info shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium">¿Cómo funciona?</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Al hacer clic se abre una pestaña nueva con el escritorio
                remoto de MeshCentral. Si no estás logueado, iniciá sesión con
                tus credenciales de administrador. El cliente ya aprobó el
                acceso — podés ver y controlar su equipo.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Connected state */}
      {connect && (
        <div className="space-y-4">
          <div className="rounded-xl bg-success/[0.06] border border-success/15 p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-8 items-center justify-center rounded-full bg-success/15">
                <Wifi className="size-4 text-success" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-success">
                  Escritorio remoto abierto
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  La pestaña con el escritorio remoto se abrió en una ventana
                  nueva. Si no la ves, revisá que no esté bloqueada por el
                  navegador.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={handleConnect}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-brand-cyan py-3 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
          >
            <ExternalLink className="size-4" />
            Abrir de nuevo
          </button>

          {/* URL copy */}
          <div className="rounded-lg bg-card border border-border/30 p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground uppercase tracking-widest">
                Link directo
              </p>
              <button
                onClick={handleCopyUrl}
                className="flex items-center gap-1 text-xs text-brand-cyan hover:text-brand-cyan/80 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="size-3" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    Copiar
                  </>
                )}
              </button>
            </div>
            <p className="text-xs font-mono text-muted-foreground break-all select-all">
              {connect.deviceUrl}
            </p>
          </div>
        </div>
      )}

      {/* Session info footer */}
      <div className="rounded-xl bg-card/50 border border-border/20 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Sesión</span>
          <span className="font-mono text-muted-foreground">
            {sessionId.slice(0, 8)}...
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Inicio</span>
          <span className="text-muted-foreground">
            {session?.startedAt ? formatTime(session.startedAt) : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Nodo</span>
          <span className="font-mono text-muted-foreground">
            {session?.meshNodeId || "—"}
          </span>
        </div>
      </div>
    </div>
  );
}
