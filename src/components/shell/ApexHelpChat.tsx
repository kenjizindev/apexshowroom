"use client";

import { usePathname } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Bot, MessageCircleQuestionMark, Send, X } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; text: string };
const HISTORY_KEY = "apex-help-history-v1";
const HISTORY_TTL = 24 * 60 * 60 * 1000;
const SUGGESTIONS = ["Como coloco um carro no ar?", "Vendi um carro, e agora?", "Como gravo a etiqueta NFC?", "Como chamo alguém pra equipe?"];

/** Botão redondo no canto direito que abre o chat. Fica abaixo do menu do celular e das telas cheias. */
export function ApexHelpChat() {
  const [open, setOpen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  // O cadastro e a edição de veículo têm a barra "Salvar" fixa embaixo: o botão sobe para não cobri-la.
  const aboveSaveBar = /^\/painel\/veiculos\/.+/.test(usePathname());
  const onClose = useCallback(() => {
    setOpen(false);
    // O botão só volta para a tela depois que o chat fecha.
    window.setTimeout(() => launcher.current?.focus(), 0);
  }, []);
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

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
        body: JSON.stringify({ message, history: messages.slice(-6) }),
      });
      const data = await response.json().catch(() => ({})) as { answer?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Não consegui responder agora. Tenta de novo?");
      setMessages((current) => [...current, { role: "assistant", text: data.answer ?? "Não consegui responder agora. Tenta de novo?" }]);
    } catch (error) {
      setMessages((current) => [...current, { role: "assistant", text: error instanceof Error && !(error instanceof TypeError) ? error.message : "Parece que a internet caiu. Confere a conexão e tenta de novo." }]);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  if (!open) {
    return (
      <button
        ref={launcher}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir ajuda"
        title="Ajuda"
        className={`fixed right-4 z-20 grid size-12 place-items-center rounded-full bg-white text-black transition duration-150 hover:bg-white/85 active:scale-95 lg:right-6 ${aboveSaveBar ? "bottom-[calc(5.25rem+env(safe-area-inset-bottom))]" : "bottom-[calc(1rem+env(safe-area-inset-bottom))] lg:bottom-6"}`}
      >
        <MessageCircleQuestionMark size={22} strokeWidth={1.75} aria-hidden="true" />
      </button>
    );
  }

  return <div className="fixed bottom-4 right-4 z-50">
    <section role="dialog" aria-modal="false" aria-labelledby="apex-chat-title" className="flex h-[min(36rem,calc(100dvh-5rem))] w-[min(25rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-ground shadow-2xl">
      <header className="flex items-center justify-between border-b border-line px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-raised text-ink"><Bot size={18} /></span>
          <div><h2 id="apex-chat-title" className="text-sm font-medium text-ink">Ajuda do Apex</h2><p className="text-xs text-faint">Pergunta do seu jeito</p></div>
        </div>
        <div className="flex items-center">
          {messages.length > 0 ? <button type="button" onClick={() => { setMessages([]); field.current?.focus(); }} disabled={busy} className="h-11 rounded-full px-3 text-[0.8125rem] text-muted transition-colors hover:bg-raised hover:text-ink disabled:opacity-50">Nova conversa</button> : null}
          <button type="button" aria-label="Fechar ajuda" onClick={onClose} className="grid size-11 place-items-center rounded-full text-muted hover:bg-raised"><X size={18} /></button>
        </div>
      </header>
      <div className="border-b border-line bg-raised/40 px-4 py-2 text-xs leading-5 text-faint">Posso errar, então confere o que for importante. Não manda senha nem dados de cliente por aqui. A conversa some em 24 horas.</div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 ? <div>
          <p className="mb-3 rounded-2xl rounded-tl-sm bg-raised p-3 text-sm leading-6 text-ink">Oi! Tô aqui pra te ajudar com o Apex. Pode perguntar do seu jeito: carros, fotos, etiquetas, contatos, equipe, o que precisar.</p>
          <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((question) => <button key={question} type="button" onClick={() => void send(question)} disabled={busy} className="rounded-full border border-control px-3 py-1.5 text-left text-xs text-muted max-lg:min-h-11 max-lg:text-[0.8125rem] transition-colors hover:bg-raised hover:text-ink disabled:opacity-50">{question}</button>)}</div>
        </div> : null}
        {messages.map((message, index) => <div key={`${index}-${message.role}`} className={`max-w-[90%] whitespace-pre-wrap rounded-2xl p-3 text-sm leading-6 ${message.role === "user" ? "ml-auto rounded-tr-sm bg-white text-black" : "rounded-tl-sm bg-raised text-ink"}`}>{message.text}</div>)}
        {busy ? <p className="text-xs text-faint">Escrevendo…</p> : null}
        <div ref={bottom} />
      </div>
      <form onSubmit={submit} className="flex items-center gap-2 border-t border-line p-3">
        <input ref={field} value={input} onChange={(event) => setInput(event.target.value)} maxLength={1200} placeholder="Escreve sua dúvida…" aria-label="Sua pergunta" className="h-11 min-w-0 flex-1 rounded-full border border-control bg-ground px-4 text-sm text-ink outline-none placeholder:text-faint focus:border-white/40" />
        <button type="submit" disabled={busy || !input.trim()} aria-label="Enviar pergunta" className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-black transition-opacity hover:opacity-80 disabled:opacity-40"><Send size={16} /></button>
      </form>
    </section>
  </div>;
}
