"use client";

import { useState, useEffect } from "react";
import { Mail, ArrowLeft, Clock, Send, CheckCircle } from "lucide-react";
import { api } from "@/lib/api";

type Step = "form" | "waiting" | "approved";

export default function NuevaSesionEmailPage() {
  const [step, setStep] = useState<Step>("form");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSend = async () => {
    if (!email) return;
    setLoading(true);
    setError("");

    try {
      const res = await api.post("/api/consent/send-email", {
        email,
        clientId: "cli-demo",
        soporteName: "Carlos Carabajal",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error enviando código");

      setSessionId(data.sessionId);
      setStep("waiting");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (step !== "waiting" || !sessionId) return;

    const poll = async () => {
      try {
        const res = await api.get(`/api/consent/poll/${sessionId}`);
        const data = await res.json();

        if (data.status === "approved") {
          setStep("approved");
          await api.post("/api/sessions/start", {
            clientId: "cli-demo",
            clientName: email,
            soporteName: "Carlos Carabajal",
          });
        } else if (data.status === "expired") {
          setError("Código expirado. Solicitá uno nuevo.");
          setStep("form");
        }
      } catch {
        // Keep polling
      }
    };

    const interval = setInterval(poll, 3000);
    return () => clearInterval(interval);
  }, [step, sessionId]);

  const handleVerify = async () => {
    if (code.length !== 6) return;
    setLoading(true);
    setError("");

    try {
      const res = await api.post("/api/consent/verify", { sessionId, code });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Código incorrecto");

      setStep("approved");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 p-10 max-w-lg">
      <div className="flex items-center gap-4">
        <button
          onClick={() => window.location.href = "/sesiones/nueva"}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          Volver
        </button>
      </div>

      {step === "form" && (
        <>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-[0.2em]">Método</p>
            <h1 className="text-2xl font-semibold tracking-tight">Código por Email</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Ingresá el email del cliente. Le vamos a enviar un código de 6 dígitos.
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                Email del cliente
              </label>
              <input
                type="email"
                placeholder="cliente@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-border bg-card px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-cyan transition-colors"
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!email || loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-brand-cyan py-3 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="size-4" />
              {loading ? "Enviando..." : "Enviar código"}
            </button>
          </div>
        </>
      )}

      {step === "waiting" && (
        <>
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-brand-cyan/10">
              <Mail className="size-6 text-brand-cyan" />
            </div>
            <div>
              <p className="text-sm font-medium">Código enviado</p>
              <p className="text-xs text-muted-foreground mt-0.5">Revisá {email}</p>
            </div>
          </div>

          <div className="rounded-xl bg-card p-6 border border-brand-cyan/10">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="size-5 text-brand-cyan" />
              <p className="text-sm font-medium">Esperando aprobación</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Le enviamos un email con un código. El cliente debe aprobarlo.
            </p>
            <div className="mt-6 flex items-center justify-center">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-cyan opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand-cyan" />
                </div>
                Esperando...
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <div className="space-y-3">
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                O ingresá el código manualmente
              </label>
              <input
                type="text"
                placeholder="123456"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-lg border border-border bg-card px-4 py-3 text-center text-2xl tracking-[0.3em] font-mono placeholder:text-muted-foreground focus:outline-none focus:border-brand-cyan transition-colors"
              />
            </div>
            <button
              onClick={handleVerify}
              disabled={code.length !== 6 || loading}
              className="w-full rounded-lg bg-brand-cyan py-3 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? "Verificando..." : "Verificar código"}
            </button>
          </div>

          <button
            onClick={() => { setStep("form"); setError(""); }}
            className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Reenviar código
          </button>
        </>
      )}

      {step === "approved" && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-success/10 mb-4">
            <CheckCircle className="size-8 text-success" />
          </div>
          <h2 className="text-xl font-semibold">Acceso aprobado</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-xs">
            El cliente aprobó la sesión. Ya podés conectar y controlar su equipo.
          </p>
          <button
            onClick={() => window.location.href = "/sesiones"}
            className="mt-6 flex items-center gap-2 rounded-lg bg-brand-cyan px-6 py-3 text-sm font-medium text-gray-950 hover:bg-brand-cyan/90 transition-colors"
          >
            Ir a sesiones activas
          </button>
        </div>
      )}
    </div>
  );
}
