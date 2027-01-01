import { Bot, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useOverlayHistory } from '../hooks/useOverlayHistory';
import { askCustomerBot, type ChatTurn } from '../lib/ai';
import { buildWhatsappUrl } from '../lib/format';
import type { StoreData } from '../types';

interface AiChatWidgetProps {
  data: StoreData;
}

const QUICK_PROMPTS = [
  '¿Qué colchón recomiendan?',
  '¿Cuál es la promoción del día?',
  '¿Cómo hago un pedido?',
  'Garantía y cambios',
];

export function AiChatWidget({ data }: AiChatWidgetProps) {
  const { settings } = data;
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        id="open-ai-chat-btn"
        className="floating-ai"
        aria-label={`Abrir ${settings.ai_assistant_name || 'asistente virtual'}`}
        onClick={() => setOpen(true)}
      >
        <Sparkles size={18} aria-hidden="true" />
        <span>Ayuda IA</span>
      </button>

      {open && <AiChatDialog data={data} onClose={() => setOpen(false)} />}
    </>
  );
}

function AiChatDialog({ data, onClose }: { data: StoreData; onClose: () => void }) {
  const { settings } = data;
  const assistantName = settings.ai_assistant_name || 'Asistente virtual';
  const welcome =
    settings.ai_welcome_message ||
    '¡Hola! Pregúntame por productos, medidas, precios, promociones, envíos o garantías.';

  const [messages, setMessages] = useState<ChatTurn[]>([
    { role: 'assistant', text: welcome },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [usingAi, setUsingAi] = useState<boolean | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const { requestClose } = useOverlayHistory('ai-chat', onClose);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const history = messages;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await askCustomerBot(trimmed, history, data);
      setUsingAi(res.mode === 'ai');
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div
      className="ai-chat-backdrop"
      onClick={requestClose}
      aria-hidden="false"
    >
      <section
        className="ai-chat-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-chat-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="ai-chat-header">
          <div className="ai-chat-identity">
            <div className="ai-chat-avatar" aria-hidden="true">
              <Bot size={18} />
            </div>
            <div>
              <h2 id="ai-chat-title">{assistantName}</h2>
              <p>
                {usingAi === false
                  ? 'Respuestas instantáneas del catálogo'
                  : 'Asistente con IA · En línea'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 34, height: 34 }}
            onClick={requestClose}
            aria-label="Cerrar asistente"
          >
            <X size={16} />
          </button>
        </header>

        <div className="ai-chat-messages" ref={scrollRef} aria-live="polite">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`ai-bubble ${m.role === 'user' ? 'user' : 'assistant'}`}
            >
              {m.text}
            </div>
          ))}

          {loading && (
            <div className="ai-bubble assistant ai-typing">Escribiendo…</div>
          )}

          {messages.length === 1 && !loading && (
            <div className="ai-quick-chips">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="ai-chip"
                  onClick={() => void sendMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}
        </div>

        <form className="ai-chat-form" onSubmit={handleSubmit}>
          <input
            type="text"
            maxLength={500}
            placeholder="Escribe tu pregunta…"
            aria-label="Escribe tu pregunta al asistente"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={loading || !input.trim()}
            aria-label="Enviar mensaje"
            style={{ padding: '0.6rem 0.85rem' }}
          >
            <Send size={15} />
          </button>
        </form>

        <footer className="ai-chat-footer">
          <span>Confirma disponibilidad y entrega final por WhatsApp.</span>
          <a
            href={buildWhatsappUrl(
              settings.whatsapp_number,
              `Hola ${settings.business_name}, estuve hablando con el asistente virtual y quiero asesoría.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-link-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}
          >
            <MessageCircle size={13} aria-hidden="true" />
            WhatsApp
          </a>
        </footer>
      </section>
    </div>
  );
}
