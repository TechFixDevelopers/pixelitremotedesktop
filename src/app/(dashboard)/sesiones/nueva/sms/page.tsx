"use client";

import { useState, useEffect } from "react";
import { Smartphone, ArrowLeft, Clock, Send, CheckCircle } from "lucide-react";
import { api } from "@/lib/api";

type Step = "form" | "waiting" | "approved";

export default function NuevaSesionSmsPage() {
  const [step, setStep] = useState<Step>("form");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSend = async () => {
    if (!phone) return;
    setLoading(true);
    setError("");

    try {
      const res = await api.post("/api/consent/send-sms", {
        phone,
        clientId: "cli-demo",
        soporteName: "Carlos Carabajal",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error enviando SMS");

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
            clientName: phone,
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
            <h1 className="text-2xl font-semibold tracking-tight">Código por SMS</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Ingresá el teléfono del cliente. Le vamos a enviar un SMS con un código.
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
                Teléfono del cliente
              </label>
              <input
                type="tel"
                placeholder="+54 11 1234 5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-border bg-card px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-lime transition-colors"
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!phone || loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-brand-lime py-3 text-sm font-medium text-gray-950 hover:bg-brand-lime/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="size-4" />
              {loading ? "Enviando..." : "Enviar SMS"}
            </button>
          </div>
        </>
      )}

      {step === "waiting" && (
        <>
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-brand-lime/10">
              <Smartphone className="size-6 text-brand-lime" />
            </div>
            <div>
              <p className="text-sm font-medium">SMS enviado</p>
              <p className="text-xs text-muted-foreground mt-0.5">Revisá {phone}</p>
            </div>
          </div>

          <div className="rounded-xl bg-card p-6 border border-brand-lime/10">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="size-5 text-brand-lime" />
              <p className="text-sm font-medium">Esperando aprobación</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Le enviamos un SMS con un código. El cliente debe aprobarlo.
            </p>
            <div className="mt-6 flex items-center justify-center">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-lime opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand-lime" />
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
                className="w-full rounded-lg border border-border bg-card px-4 py-3 text-center text-2xl tracking-[0.3em] font-mono placeholder:text-muted-foreground focus:outline-none focus:border-brand-lime transition-colors"
              />
            </div>
            <button
              onClick={handleVerify}
              disabled={code.length !== 6 || loading}
              className="w-full rounded-lg bg-brand-lime py-3 text-sm font-medium text-gray-950 hover:bg-brand-lime/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? "Verificando..." : "Verificar código"}
            </button>
          </div>

          <button
            onClick={() => { setStep("form"); setError(""); }}
            className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Reenviar SMS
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
            className="mt-6 flex items-center gap-2 rounded-lg bg-brand-lime px-6 py-3 text-sm font-medium text-gray-950 hover:bg-brand-lime/90 transition-colors"
          >
            Ir a sesiones activas
          </button>
        </div>
      )}
    </div>
  );
}
