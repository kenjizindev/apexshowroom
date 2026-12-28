"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Bot, MessageCircle, Send, X } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; text: string };
const HISTORY_KEY = "apex-help-history-v1";
const HISTORY_TTL = 24 * 60 * 60 * 1000;
const SUGGESTIONS = ["Como cadastro um veículo?", "Como envio o modelo 3D?", "Como crio uma etiqueta NFC?"];

export function ApexHelpChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyReady, setHistoryReady] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { expiresAt?: number; messages?: ChatMessage[] };
        if (typeof saved.expiresAt === "number" && saved.expiresAt > Date.now() && Array.isArray(saved.messages)) setMessages(saved.messages);
        else localStorage.removeItem(HISTORY_KEY);
      }
    } catch { localStorage.removeItem(HISTORY_KEY); }
    setHistoryReady(true);
  }, []);

  useEffect(() => {
    if (!historyReady) return;
    if (messages.length === 0) { localStorage.removeItem(HISTORY_KEY); return; }
    localStorage.setItem(HISTORY_KEY, JSON.stringify({ expiresAt: Date.now() + HISTORY_TTL, messages }));
  }, [messages, historyReady]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => field.current?.focus(), 50);
      bottom.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [open, messages]);

  async function send(raw: string) {
    const message = raw.trim();
    if (!message || busy) return;
    setInput("");
    setMessages((current) => [...current, { role: "user", text: message }]);
    setBusy(true);
    try {
      const response = await fetch("/api/apex-help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await response.json().catch(() => ({})) as { answer?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Não consegui responder agora.");
      setMessages((current) => [...current, { role: "assistant", text: data.answer ?? "Não consegui preparar uma resposta." }]);
    } catch (error) {
      setMessages((current) => [...current, { role: "assistant", text: error instanceof Error ? error.message : "O assistente está indisponível." }]);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  return <div className="fixed bottom-20 right-4 z-50">
    {open ? <section role="dialog" aria-modal="false" aria-labelledby="apex-chat-title" className="mb-3 flex h-[min(36rem,calc(100dvh-10rem))] w-[min(25rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-ground shadow-2xl">
      <header className="flex items-center justify-between border-b border-line px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-raised text-ink"><Bot size={18} /></span>
          <div><h2 id="apex-chat-title" className="text-sm font-medium text-ink">Ajuda do Apex</h2><p className="text-xs text-faint">Dúvidas sobre o sistema</p></div>
        </div>
        <button type="button" aria-label="Fechar ajuda" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full text-muted hover:bg-raised"><X size={18} /></button>
      </header>
      <div className="border-b border-line bg-raised/40 px-4 py-2 text-xs leading-5 text-faint">Respondo apenas sobre o Apex. O histórico fica neste navegador por até 24 horas. Não envie senhas, chaves ou dados privados de clientes.</div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 ? <div>
          <p className="mb-3 rounded-2xl rounded-tl-sm bg-raised p-3 text-sm leading-6 text-ink">Oi! Posso ajudar com dúvidas sobre o painel, veículos, etiquetas NFC e QR, contatos ou modelos 3D.</p>
          <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((question) => <button key={question} type="button" onClick={() => void send(question)} disabled={busy} className="rounded-full border border-control px-3 py-1.5 text-left text-xs text-muted max-lg:min-h-11 max-lg:text-[0.8125rem] transition-colors hover:bg-raised hover:text-ink disabled:opacity-50">{question}</button>)}</div>
        </div> : null}
        {messages.map((message, index) => <div key={`${index}-${message.role}`} className={`max-w-[90%] whitespace-pre-wrap rounded-2xl p-3 text-sm leading-6 ${message.role === "user" ? "ml-auto rounded-tr-sm bg-white text-black" : "rounded-tl-sm bg-raised text-ink"}`}>{message.text}</div>)}
        {busy ? <p className="text-xs text-faint">Consultando a ajuda do Apex…</p> : null}
        <div ref={bottom} />
      </div>
      <form onSubmit={submit} className="flex items-center gap-2 border-t border-line p-3">
        <input ref={field} value={input} onChange={(event) => setInput(event.target.value)} maxLength={1200} placeholder="Pergunte sobre o Apex…" aria-label="Sua pergunta" className="h-11 min-w-0 flex-1 rounded-full border border-control bg-ground px-4 text-sm text-ink outline-none placeholder:text-faint focus:border-white/40" />
        <button type="submit" disabled={busy || !input.trim()} aria-label="Enviar pergunta" className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-black transition-opacity hover:opacity-80 disabled:opacity-40"><Send size={16} /></button>
      </form>
    </section> : null}
    <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? "Fechar ajuda do Apex" : "Abrir ajuda do Apex"} className="ml-auto flex h-12 min-w-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white px-3.5 sm:px-4 text-sm font-medium text-black shadow-lg transition-transform hover:scale-[1.02]">
      {open ? <X size={17} /> : <MessageCircle size={17} />}<span className="max-sm:sr-only">{open ? "Fechar" : "Ajuda Apex"}</span>
    </button>
  </div>;
}
