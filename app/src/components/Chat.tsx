"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type ChatEvent =
  | { type: "text"; text: string }
  | { type: "tool"; label: string }
  | { type: "done"; sessionId: string; costUsd?: number }
  | { type: "error"; message: string };

type Message = {
  role: "user" | "assistant";
  text: string;
  steps: string[];
  error?: string;
  pending?: boolean;
};

const SHORTCUTS = [
  {
    title: "Prospectar",
    hint: "Encontrar oportunidades en el historial",
    prompt: "¿Qué empresas de nuestro historial han mostrado interés en soluciones similares a las que ofrecemos? Dame las mejores oportunidades.",
  },
  {
    title: "Estado del cliente",
    hint: "Qué acordamos y qué quedó pendiente",
    prompt: "¿Qué acordamos con Andina Retail en nuestra última reunión y qué acciones quedaron pendientes?",
  },
  {
    title: "Preparar reunión",
    hint: "Ficha con todo el contexto",
    prompt: "Tengo una reunión mañana con Andina Retail. ¿Qué debería saber antes de reunirme con ellos? Prepárame la ficha.",
  },
];

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const sessionId = useRef<string | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function updateLast(fn: (m: Message) => Message) {
    setMessages((prev) => [...prev.slice(0, -1), fn(prev[prev.length - 1])]);
  }

  async function send(prompt: string) {
    const text = prompt.trim();
    if (!text || busy) return;
    setInput("");
    setBusy(true);
    setMessages((prev) => [
      ...prev,
      { role: "user", text, steps: [] },
      { role: "assistant", text: "", steps: [], pending: true },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, sessionId: sessionId.current }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? "Error del servidor");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line) as ChatEvent;
          if (ev.type === "text") updateLast((m) => ({ ...m, text: m.text + ev.text }));
          else if (ev.type === "tool") updateLast((m) => ({ ...m, steps: [...m.steps, ev.label] }));
          else if (ev.type === "done") sessionId.current = ev.sessionId;
          else if (ev.type === "error") updateLast((m) => ({ ...m, error: ev.message }));
        }
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        updateLast((m) => ({ ...m, error: err instanceof Error ? err.message : String(err) }));
      }
    } finally {
      updateLast((m) => ({ ...m, pending: false }));
      setBusy(false);
      abortRef.current = null;
    }
  }

  function reset() {
    abortRef.current?.abort();
    sessionId.current = undefined;
    setMessages([]);
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-border bg-surface px-6 py-3">
        <div>
          <h1 className="text-base font-semibold">Asistente comercial</h1>
          <p className="text-xs text-muted">Responde con el CRM y las reuniones del equipo, citando la fuente</p>
        </div>
        {messages.length > 0 && (
          <button onClick={reset} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-accent-soft">
            Nueva conversación
          </button>
        )}
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-8">
          {messages.length === 0 ? (
            <div className="pt-10">
              <h2 className="text-2xl font-semibold tracking-tight">¿En qué te ayudo hoy?</h2>
              <p className="mt-2 text-muted">Elige un caso o escribe tu pregunta.</p>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {SHORTCUTS.map((s) => (
                  <button
                    key={s.title}
                    onClick={() => send(s.prompt)}
                    className="rounded-xl border border-border bg-surface p-4 text-left transition hover:border-accent hover:bg-accent-soft"
                  >
                    <div className="font-medium">{s.title}</div>
                    <div className="mt-1 text-sm text-muted">{s.hint}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-accent px-4 py-2.5 text-white dark:text-black">
                      {m.text}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="rounded-2xl border border-border bg-surface px-5 py-4">
                    {m.steps.length > 0 && (
                      <details className="mb-3 text-xs text-muted" open={m.pending && !m.text}>
                        <summary className="cursor-pointer select-none">
                          {m.steps.length} {m.steps.length === 1 ? "paso" : "pasos"}
                        </summary>
                        <ul className="mt-2 space-y-1 font-mono">
                          {m.steps.map((s, j) => (
                            <li key={j}>· {s}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {m.text ? (
                      <div className="md text-[15px] leading-relaxed">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                      </div>
                    ) : (
                      m.pending && <p className="animate-pulse text-sm text-muted">Revisando el CRM…</p>
                    )}
                    {m.error && <p className="mt-3 text-sm text-red-600">Error: {m.error}</p>}
                  </div>
                ),
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-border bg-surface px-6 py-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="mx-auto flex max-w-3xl gap-2"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            placeholder="Pregunta por un cliente, pide prospectos o pega la transcripción de una llamada…"
            className="max-h-40 flex-1 resize-none rounded-xl border border-border bg-background px-4 py-2.5 outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-xl bg-accent px-5 font-medium text-white disabled:opacity-40 dark:text-black"
          >
            {busy ? "…" : "Enviar"}
          </button>
        </form>
      </footer>
    </div>
  );
}
