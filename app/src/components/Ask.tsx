"use client";

import { PREDECESSOR, DEFAULT_EMPLOYEE, PITCH_DEMO } from "@/lib/pitch-config";
import { useSearchParams } from "next/navigation";
import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "next/link";
import Image from "next/image";
import type { ChatEvent } from "@/lib/agent";
import { chipLabel, SOURCES } from "@/lib/sources";
import { useBrainMap, useEstado, useProfile } from "@/lib/useBrain";
import { accessQs } from "@/lib/profile";
import { VizCtx } from "./VizContext";
import { isResourceDownload } from "@/lib/resource-formats";
import SourceDrawer from "./SourceDrawer";
import Viz from "./Viz";
import { citedPaths, vizToMarkdown } from "@/lib/viz";
import { CASE_INFO, ESTIMATE_MIN, guessCaso, MODULES, parseCaso, type Caso } from "@/lib/modules";
import { IconCopy, IconDownload, IconMail, IconThumbDown, IconThumbUp, IconSpark } from "./icons";
import TruffleVoice from "./TruffleVoice";
import { speechText } from "@/lib/truffle-speech";
import { readPitchState } from "@/lib/pitch-store";
import { pitchAnswer, isPreparedPitchQuestion } from "@/lib/pitch-content";
import { DEMO_BRIEFING_QUESTION, DEMO_STEPS, demoBriefing, isDemoBriefing } from "@/lib/demo";
import { readChatMemory, saveChatMemory, type ChatMessage as Message } from "@/lib/chat-memory";

const CEREBRO_SUGGESTIONS = [
  "¿Quién aprueba un descuento mayor al 5% y cómo se pide?",
  "¿Cómo es el proceso desde que un cliente pide una cotización hasta que se despacha?",
  "¿Cuántos días de vacaciones tengo y con cuánta anticipación se piden?",
  "¿Cuáles son los objetivos de cada área este año?",
  "¿Qué está pasando hoy con Casa Verde en todas las áreas?",
];

const PATH_RE = /^[\w./ áéíóúñ-]+\.md$/i;

/** Chat. "truffle" is the sales assistant with its cases; "cerebro" answers about the whole organization. */
export default function Ask({ modo = "truffle" }: { modo?: "truffle" | "cerebro" }) {
  const params=useSearchParams();
  const {profile,ready}=useProfile();
  if(!ready)return null;
  const conversationKey=JSON.stringify([modo,modo==="cerebro"?"cerebro":parseCaso(params.get("caso"))??"general",profile?.nombre,profile?.completedAt,profile?.connected,profile?.finanzas]);
  return <CaseChat key={conversationKey} modo={modo} conversationKey={conversationKey}/>;
}

function CaseChat({modo,conversationKey}:{modo:"truffle"|"cerebro";conversationKey:string}){
  const params = useSearchParams();
  const initialQ = params.get("q") ?? "";
  const cerebro = modo === "cerebro";
  const caso = cerebro ? undefined : parseCaso(params.get("caso"));
  const { profile, ready } = useProfile();
  const map = useBrainMap(profile);
  const estado = useEstado();
  const [messages, setMessages] = useState<Message[]>(()=>readChatMemory(conversationKey)?.messages??[]);
  const [input, setInput] = useState(()=>readChatMemory(conversationKey)?.input??"");
  const [busy, setBusy] = useState(false);
  const [voiceActive,setVoiceActive]=useState(false);
  const [engaged, setEngaged] = useState(()=>readChatMemory(conversationKey)?.engaged??false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState<{ file: string; cita?: string } | null>(null);
  const sessionId = useRef<string | undefined>(readChatMemory(conversationKey)?.sessionId);
  const abortRef = useRef<AbortController | null>(null);
  const sendPendingRef=useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const followConversation = useRef(true);
  const sentInitial = useRef<string | null>(readChatMemory(conversationKey)?.sentInitial??null);
  const voiceDraft=useRef("");
  const latest=useRef({messages,input,engaged,voiceActive});
  useEffect(()=>{latest.current={messages,input,engaged,voiceActive}},[messages,input,engaged,voiceActive]);
  useEffect(()=>()=>{
    abortRef.current?.abort();abortRef.current=null;sendPendingRef.current=false;
    const snapshot=latest.current;
    saveChatMemory(conversationKey,{...snapshot,input:snapshot.voiceActive?voiceDraft.current:snapshot.input,sessionId:sessionId.current,sentInitial:sentInitial.current});
  },[conversationKey]);

  const connected = profile?.connected ?? SOURCES.map((s) => s.id);
  const missing = SOURCES.filter((s) => !connected.includes(s.id));
  const access = accessQs(profile ?? { connected });
  const nombre = profile?.nombre?.trim() || DEFAULT_EMPLOYEE;
  const onOpen = (file: string, cita?: string) => setOpen({ file, cita });

  useEffect(() => {
    const conversation = conversationRef.current;
    if (!conversation) return;
    if (messages.length===0) conversation.scrollTop=0;
    else if (followConversation.current) conversation.scrollTop = conversation.scrollHeight;
  }, [messages]);

  // A question coming from the search box or the home CTA is sent once.
  useEffect(() => {
    if (!ready || !initialQ || sentInitial.current === initialQ) return;
    sentInitial.current = initialQ;
    void send(initialQ, caso);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, initialQ]);

  function updateLast(fn: (m: Message) => Message) {
    setMessages((prev) => prev.length ? [...prev.slice(0, -1), fn(prev[prev.length - 1])] : prev);
  }
  function updateAt(i: number, fn: (m: Message) => Message) {
    setMessages((prev) => prev.map((m, j) => (j === i ? fn(m) : m)));
  }

  async function send(prompt: string, forced?: Caso, source:"text"|"voice"="text") {
    const text = prompt.trim();
    if (!text || busy || sendPendingRef.current) return;
    sendPendingRef.current=true;
    followConversation.current = true;
    const c = cerebro ? undefined : forced ?? guessCaso(text);
    setInput("");
    setBusy(true);
    setMessages((prev) => [...prev, { role: "user", text, steps: [], respondWithVoice:source==="voice" }, { id:crypto.randomUUID(), respondWithVoice:source==="voice", role: "assistant", text: "", steps: [], pending: true, question: text, caso: c }]);

    const controller = new AbortController();
    abortRef.current = controller;
    const started = performance.now();

    if(PITCH_DEMO){
      try{
        if(isPreparedPitchQuestion(text)){
          const parts=pitchAnswer(text,c,connected,!!profile?.finanzas).split("\n\n");let shown="";
          for(const part of parts){controller.signal.throwIfAborted();shown+=(shown?"\n\n":"")+part;updateLast(m=>({...m,caso:c,text:shown,steps:["Recorrido del pitch · Datos de ejemplo"]}));await new Promise(resolve=>setTimeout(resolve,85))}
        }
        else{
          const response=await fetch("/truffle-api/question",{method:"POST",headers:{"Content-Type":"application/json"},signal:controller.signal,body:JSON.stringify({prompt:text,caso:c,connected,approval:readPitchState().approval.status,history:messages.filter(m=>!m.error&&!m.pending).slice(-6).map(m=>({role:m.role,text:(m.role==="assistant"?speechText(m.text.replace(/\n\nFuentes:[\s\S]*$/,"")):m.text).slice(0,1500)}))})});
          if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||"No pude preparar la respuesta adicional.")}
          if(!response.body)throw new Error("No llegó la respuesta del asistente.");
          const reader=response.body.getReader(),decoder=new TextDecoder();let buffer="",complete=false;
          const consume=(line:string)=>{if(!line.trim())return;const event=JSON.parse(line) as {type:string;text?:string;message?:string};if(event.type==="replace")updateLast(m=>({...m,text:event.text??"",steps:["Truffle · conversación del caso con fuentes autorizadas"]}));else if(event.type==="error")throw new Error(event.message||"La respuesta se interrumpió.");else if(event.type==="done")complete=true};
          try{for(;;){const chunk=await reader.read();if(chunk.done)break;buffer+=decoder.decode(chunk.value,{stream:true});const lines=buffer.split("\n");buffer=lines.pop()??"";for(const line of lines)consume(line)}buffer+=decoder.decode();if(buffer.trim())consume(buffer);if(!complete)throw new Error("La respuesta se interrumpió antes de terminar.")}
          finally{await reader.cancel().catch(()=>{});reader.releaseLock()}

        }
      }catch(error){if(!controller.signal.aborted){setInput(text);updateLast(m=>({...m,text:"",error:error instanceof Error?error.message:"No pude responder esta pregunta."}))}}
      finally{if(abortRef.current===controller){updateLast(m=>({...m,pending:false}));setBusy(false);sendPendingRef.current=false;abortRef.current=null}}
      return;
    }
    // Star case: the Casa Verde briefing is preloaded so the demo always shows a complete answer.
    if (!cerebro && (c === "preparar" || c === undefined) && isDemoBriefing(text)) {
      for (const step of DEMO_STEPS) {
        await new Promise((r) => setTimeout(r, 350));
        if (controller.signal.aborted) break;
        updateLast((m) => ({ ...m, steps: [...m.steps, step] }));
      }
      if (!controller.signal.aborted) updateLast((m) => ({ ...m, caso: "preparar", text: demoBriefing(!!profile?.finanzas), durationMs: performance.now() - started }));
      updateLast((m) => ({ ...m, pending: false }));
      setBusy(false);
      sendPendingRef.current=false;
      abortRef.current = null;
      return;
    }
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, sessionId: sessionId.current, connected, profile, caso: c, modo }),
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
          else if (ev.type === "done") {
            sessionId.current = ev.sessionId;
            updateLast((m) => ({ ...m, durationMs: ev.durationMs ?? performance.now() - started }));
          } else if (ev.type === "error") updateLast((m) => ({ ...m, error: ev.message }));
        }
      }
    } catch (err) {
      if (!controller.signal.aborted) updateLast((m) => ({ ...m, error: err instanceof Error ? err.message : String(err) }));
    } finally {
      updateLast((m) => ({ ...m, pending: false }));
      setBusy(false);
      sendPendingRef.current=false;
      abortRef.current = null;
    }
  }

  function reset() {
    abortRef.current?.abort();
    abortRef.current=null;sendPendingRef.current=false;setBusy(false);
    sessionId.current = undefined;
    setMessages([]);
  }

  async function sendFeedback(i: number, ok: boolean, note = "") {
    const m = messages[i];
    if (!PITCH_DEMO) await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok, text: note, context: m.question ?? "" }),
    }).catch(() => {});
    updateAt(i, (x) => ({ ...x, feedback: ok ? "ok" : "sent" }));
  }

  // Suggestions for the selected case, built from the user's own data.
  const suggestions: string[] = (() => {
    if (cerebro) return CEREBRO_SUGGESTIONS;
    if (!map && caso === "preparar") return [DEMO_BRIEFING_QUESTION];
    if (!map) return [];
    const clientes = map.rows.filter((r) => r.sourceId === "memoria" && r.entity.startsWith("Cliente · ")).map((r) => r.entity.replace(/^Cliente · /, ""));
    const tomorrow = new Date(Date.parse(map.today) + 86_400_000).toISOString().slice(0, 10);
    const meetings = map.events.filter((e) => e.date >= map.today);
    const withPending = [...new Set(map.pending.map((p) => p.empresa))];
    // The Casa Verde briefing always comes first: it is preloaded for the demo.
    const preparar = [
      DEMO_BRIEFING_QUESTION,
      ...meetings.filter((e) => e.empresa !== "Casa Verde").slice(0, 2).map((e) => (e.date === tomorrow ? `Mañana negocio con ${e.empresa}. ¿Qué necesito saber?` : `Tengo reunión con ${e.empresa} el ${e.date} a las ${e.time}. ¿Qué necesito saber?`)),
    ];
    if (caso === "preparar") return preparar;
    if (caso === "retomar") {
      const fromData = withPending.slice(0, 2).map((c) => `¿Qué le prometió ${PREDECESSOR} a ${c} y qué falta?`);
      return fromData.length ? fromData : [`¿Qué le prometió ${PREDECESSOR} a Café Altura y qué falta?`, "¿Qué acuerdos con Casa Verde siguen pendientes?"];
    }
    if (caso === "rescatar") return ["¿Qué clientes nos pidieron cotización en los últimos 6 meses y no cerramos?", "¿Y en los últimos 12 meses?"];
    if (caso === "traspaso") return clientes.slice(0, 4).map((e) => `Me pasaron ${e}. Hazme el resumen de traspaso.`);
    return [preparar[0], withPending[0] ? `¿Qué le prometió ${PREDECESSOR} a ${withPending[0]} y qué falta?` : "", "¿Qué clientes nos pidieron cotización en los últimos 6 meses y no cerramos?"].filter(Boolean);
  })();

  return (
    <VizCtx.Provider value={{ onOpen, estado, nombre, ask: (p) => void send(p, caso) }}>
    <div className="ui-chat-page flex flex-col" data-empty={messages.length===0} data-mode={modo}>
      <div className="ui-chat-history min-h-0 flex-1 overflow-y-auto" ref={conversationRef} onScroll={event => {
        const node = event.currentTarget;
        followConversation.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
      }}>
        <div className="ui-conversation-content mx-auto max-w-3xl px-6 py-8">
          {ready && !profile?.completedAt && (
            <div className="card-2 mb-6 flex items-center justify-between gap-3 p-4 text-[13px]">
              <span className="text-ink-2">Aún no hiciste el onboarding: uso todas las fuentes de ejemplo.</span>
              <Link href="/onboarding" className="btn-ghost">Hacer onboarding</Link>
            </div>
          )}
          {missing.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
              <span className="chip chip-warn">Fuentes sin conectar</span>
              {missing.map((s) => s.name).join(", ")}: las respuestas no incluirán esa información.
            </div>
          )}

          {messages.length === 0 ? (
            <div className="ui-truffle-welcome">
              {!cerebro && <div className="ui-truffle-portrait"><Image src="/brand/avatars/truffle.webp" width={96} height={96} alt="Truffle, tu compañero de ventas" unoptimized loading="eager" /></div>}
              <div className="eyebrow">{cerebro ? "Cerebro de Mycelium" : caso ? CASE_INFO[caso].eyebrow : "Soy Truffle"}</div>
              <h1 className="serif mt-2 text-[36px] leading-tight">{cerebro ? "Pregúntale a toda la organización" : caso ? CASE_INFO[caso].title : `¿Qué hacemos avanzar hoy, ${nombre}?`}</h1>
              <p className="mt-2 text-ink-2">
                {cerebro
                  ? "Clientes, equipo, políticas, procesos, operaciones o finanzas: busco en todo lo que la organización sabe y te respondo con la fuente de cada dato. Si no está en ninguna parte, te lo digo y te sugiero a quién preguntar."
                  : "Soy Truffle. Cada dato lleva su fuente (canal y fecha); si falta algo, te lo digo en lugar de inventarlo. Nunca envío nada sin tu aprobación."}
              </p>
              {cerebro ? (
                <div className="mt-6 flex flex-wrap gap-2">
                  {["Personas y equipos", "Políticas", "Procesos", "Clientes", "Operaciones", "Finanzas", "Objetivos"].map((t) => <span key={t} className="chip chip-neutral">{t}</span>)}
                </div>
              ) : (
              <nav className="mt-6 flex flex-wrap gap-2" aria-label="Casos" data-tour="ask-casos">
                {MODULES.map((m) => (
                  <Link
                    key={m.id}
                    href={`/preguntar?caso=${m.id}`}
                    aria-label={m.name}
                    aria-current={caso === m.id ? "page" : undefined}
                    className={`inline-flex items-center gap-2 rounded-[10px] border px-3 py-1.5 text-[13px] transition ${caso === m.id ? "border-cta/60 bg-cta/10 text-ink" : "border-line text-ink-2 hover:text-ink"}`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: m.color }} aria-hidden />
                    <span className="ui-case-name-long">{m.name}</span><span className="ui-case-name-short" aria-hidden="true">{({preparar:"Briefing",retomar:"Seguimiento",rescatar:"Reactivación"} as Record<string,string>)[m.id]}</span>
                  </Link>
                ))}
              </nav>
              )}
              <div className="ui-chat-suggestions" data-tour="ask-sugerencias">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => send(s, caso)} className="ui-chat-suggestion" title={s}>
                    <IconSpark /><span>{s}</span>
                  </button>
                ))}
                {!map && !cerebro && <div className="h-14 animate-pulse rounded-[10px] bg-white/5" />}
              </div>
            </div>
          ) : (
            <div className="ui-message-list space-y-8" role="log" aria-label={cerebro ? "Conversación con Mycelium" : "Conversación con Truffle"} aria-live="polite" aria-relevant="additions text">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="ui-user-message flex justify-end">
                    <div className="ui-user-bubble max-w-[85%] rounded-[16px] rounded-br-[6px] bg-surface-2 px-4 py-2.5 text-[14px]"><span className="sr-only">Tú: </span>{m.text}</div>
                  </div>
                ) : (
                  <div key={i} className="ui-truffle-message">
                    <Image src={cerebro ? "/brand/mycelium-mark.svg" : "/brand/avatars/truffle.webp"} width={40} height={40} alt={cerebro ? "Mycelium" : "Truffle"} className="ui-truffle-avatar" unoptimized />
                    <div className="ui-truffle-answer"><div className="ui-message-author">{cerebro ? "Mycelium" : "Truffle"}</div>
                      <Answer m={m} onOpen={onOpen} onFeedback={(ok, note) => sendFeedback(i, ok, note)} onBad={() => updateAt(i, (x) => ({ ...x, feedback: "bad" }))} />
                    </div>
                  </div>
                ),
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      <div className="ui-chat-input-area">
        {!cerebro&&caso&&<div className="ui-chat-case-label" role="status">{MODULES.find(m=>m.id===caso)?.name??"Traspaso"}<span>Conversación independiente</span></div>}
        <form
          data-tour="ask-input"
          data-ask-composer
          data-engaged={engaged || input.length > 0 || messages.length > 0}
          onFocusCapture={event => { if (event.target instanceof HTMLTextAreaElement) setEngaged(true); }}
          onPointerDown={event => { if (event.target === event.currentTarget) inputRef.current?.focus(); }}
          onSubmit={(e) => {
            e.preventDefault();
            if(!voiceActive)void send(input, caso);
          }}
          className="ask-composer"
        >
          <TruffleVoice busy={busy} draftText={input} onListeningChange={active=>{if(active)voiceDraft.current=input;setVoiceActive(active)}} answer={messages.at(-1)?.role==="assistant"&&!messages.at(-1)?.pending&&!messages.at(-1)?.error&&messages.at(-1)?.text?{id:messages.at(-1)!.id??String(messages.length),text:messages.at(-1)!.text,voice:!!messages.at(-1)!.respondWithVoice}:undefined} onInterim={text=>{setInput(text);setEngaged(true)}} onFinal={text=>{setVoiceActive(false);void send(text,caso,"voice")}}/>
          <textarea
            readOnly={voiceActive}
            maxLength={PITCH_DEMO?1800:20000}
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if(!voiceActive)void send(input, caso);
              }
            }}
            rows={1}
            placeholder={engaged ? "Pregunta por un cliente…" : "Escribe tu pregunta…"}
            aria-label="Tu pregunta"
            className="ask-composer-input"
          />
          {messages.length > 0 && (
            <button type="button" onClick={reset} className="ask-reset btn-ghost text-[13px]">
              Nueva
            </button>
          )}
          <button type={input.trim() ? "submit" : "button"} disabled={busy||voiceActive}
            onClick={() => { if (!input.trim()) inputRef.current?.focus(); }}
            className="ask-dock" data-ask-dock aria-label={busy ? "Pensando…" : input.trim() ? "Enviar pregunta" : "Escribir una pregunta"}>
            <IconSpark />
          </button>
        </form>
      </div>

      <SourceDrawer file={open?.file ?? null} cita={open?.cita} access={access} onClose={() => setOpen(null)} />
    </div>
    </VizCtx.Provider>
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function Answer({ m, onOpen, onFeedback, onBad }: { m: Message; onOpen: (f: string, cita?: string) => void; onFeedback: (ok: boolean, note?: string) => void; onBad: () => void }) {
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const done = !m.pending && !m.error && m.text;
  const hasCitation = citedPaths(m.text).some((path) => PATH_RE.test(path) || isResourceDownload(path));
  const plain = () => vizToMarkdown(m.text);

  function exportMd() {
    const blob = new Blob([`# ${m.question ?? "Respuesta"}\n\n${plain()}\n`], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mycelium-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function mailto() {
    const text = plain();
    const body = text.length > 1800 ? text.slice(0, 1800) + "\n\n[…recortado; exporta el .md para el texto completo]" : text;
    window.location.href = `mailto:?subject=${encodeURIComponent(m.question ?? "Mycelium")}&body=${encodeURIComponent(body)}`;
  }

  return (
    <div>
      {m.steps.length > 0 && (
        <details className="mb-3 text-xs text-ink-2" open={m.pending}>
          <summary className="cursor-pointer select-none">{m.pending ? "Trabajando…" : `Consulté ${m.steps.length} ${m.steps.length === 1 ? "paso" : "pasos"}`}</summary>
          <ul className="mt-2 space-y-1 border-l border-line pl-3">
            {m.steps.map((s, j) => (
              <li key={j}>{s}</li>
            ))}
          </ul>
        </details>
      )}
      {m.pending && !m.text && <p className="animate-pulse text-[13px] text-ink-2">Leyendo tus fuentes…</p>}
      {m.text && (
        <div className="md text-[14px]">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              a({ href, children, title }) {
                return <a href={href} title={title} download={href && isResourceDownload(href) ? true : undefined}>{children}</a>;
              },
              // Visual blocks are rendered as components, not inside a <pre>.
              pre({ children }) {
                const child = Children.toArray(children)[0];
                if (isValidElement<{ className?: string }>(child) && child.props.className?.includes("language-mycelium")) return <>{children}</>;
                return <pre>{children}</pre>;
              },
              code({ className, children }) {
                const t = textOf(Children.toArray(children));
                if (className?.includes("language-mycelium")) return <Viz raw={t} pending={!!m.pending} />;
                if (!className && PATH_RE.test(t)) {
                  return (
                    <button onClick={() => onOpen(t)} className="chip chip-neutral mx-0.5 align-baseline hover:text-ink" title={t}>
                      {chipLabel(t)}
                    </button>
                  );
                }
                return <code className={className}>{children}</code>;
              },
            }}
          >
            {m.text}
          </ReactMarkdown>
        </div>
      )}
      {m.error && <p className="mt-2 text-[13px] text-danger">{m.error}</p>}

      {done && (
        <div className="mt-5 space-y-3">
          {!hasCitation && (
            <p className="flex items-center gap-2 text-xs text-warn">
              <span className="chip chip-warn">Sin fuentes</span> Esta respuesta no citó documentos; tómala con cautela.
            </p>
          )}
          {m.caso && m.durationMs && (
            <p className="text-xs text-ink-2">
              Esto te habría tomado unos <strong className="text-ink">{ESTIMATE_MIN[m.caso]} min</strong> a mano; Truffle lo hizo en{" "}
              <strong className="text-ink">{Math.max(1, Math.round(m.durationMs / 1000))} s</strong>. <span className="opacity-70">(Tiempo manual estimado.)</span>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={async () => {
                await navigator.clipboard.writeText(plain());
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="btn-ghost inline-flex items-center gap-1.5 text-[13px]"
            >
              <IconCopy className="h-4 w-4" /> {copied ? "Copiado" : "Copiar"}
            </button>
            <button onClick={exportMd} className="btn-ghost inline-flex items-center gap-1.5 text-[13px]">
              <IconDownload className="h-4 w-4" /> Exportar .md
            </button>
            <button onClick={mailto} className="btn-ghost inline-flex items-center gap-1.5 text-[13px]">
              <IconMail className="h-4 w-4" /> Enviar por correo
            </button>
          </div>
          {m.feedback === undefined && (
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
              <span>¿Te sirvió?</span>
              <button onClick={() => onFeedback(true)} className="btn-ghost inline-flex items-center gap-1.5">
                <IconThumbUp className="h-4 w-4" /> Esto está bien
              </button>
              <button onClick={onBad} className="btn-ghost inline-flex items-center gap-1.5">
                <IconThumbDown className="h-4 w-4" /> Esto está mal
              </button>
            </div>
          )}
          {m.feedback === "bad" && (
            <div className="flex gap-2">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="¿Qué está mal? Lo guardo para no repetirlo." className="field flex-1 px-3 py-2 text-[13px]" autoFocus />
              <button onClick={() => note.trim() && onFeedback(false, note)} className="btn-ghost text-[13px]">
                Guardar corrección
              </button>
            </div>
          )}
          {m.feedback === "ok" && <p className="text-xs text-ok">Gracias, lo tendré en cuenta.</p>}
          {m.feedback === "sent" && <p className="text-xs text-ok">{PITCH_DEMO ? "Comentario de demo recibido en esta conversación; no se guardó en el backend del equipo." : "Corrección guardada en la memoria. La aplicaré en las próximas respuestas."}</p>}
        </div>
      )}
    </div>
  );
}
