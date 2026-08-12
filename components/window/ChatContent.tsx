'use client';

import { useState, useRef, useEffect } from 'react';
import PixelButton from '@/components/ui/PixelButton';
import type { ChatMessage, DecisionOption } from '@/lib/types';
import type { ChatAction } from '@/lib/chatActions';

interface ChatContentProps {
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  borderColor: string;
  decisionOptions?: DecisionOption[];
  onDecision?: (optionId: string) => void;
  onAction?: (action: ChatAction) => void;
  onRetry?: (messageId: string) => void;
  avatarEmoji?: string;
}

export default function ChatContent({
  messages,
  onSendMessage,
  borderColor,
  decisionOptions,
  onDecision,
  onAction,
  onRetry,
  avatarEmoji = '\u{1F916}',
}: ChatContentProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setInput('');
  };

  return (
    <>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {msg.role !== 'user' && (
              <div className="w-8 h-8 rounded-[8px] border-2 border-foreground/20 bg-paars/10 flex items-center justify-center text-lg flex-shrink-0">
                {avatarEmoji}
              </div>
            )}
            <div
              className={`rounded-[8px] border-2 px-3 py-2 max-w-[260px] font-[family-name:var(--font-game)] text-lg ${
                msg.role === 'user'
                  ? 'bg-paars/10 border-paars/30 text-foreground'
                  : 'bg-wit border-foreground/15 text-foreground'
              }`}
            >
              {msg.bobbetjeName && (
                <div className="font-[family-name:var(--font-title)] text-[8px] text-paars mb-1">
                  {msg.bobbetjeName}
                </div>
              )}
              {msg.content}
              {msg.id.startsWith('bobbette-error-') && onRetry && (
                <button
                  onClick={() => onRetry(msg.id)}
                  className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-[8px] border-2 border-[#FF6B9D]/40 bg-[#FF6B9D]/10 hover:bg-[#FF6B9D]/25 font-[family-name:var(--font-game)] text-sm text-[#FF6B9D] transition-colors cursor-pointer"
                >
                  ★ Opnieuw proberen
                </button>
              )}
              {msg.role !== 'user' && msg.actions && msg.actions.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {msg.actions.map((action, i) => (
                    <button
                      key={i}
                      onClick={() => onAction?.(action)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-paars/30 bg-paars/5 hover:bg-paars/15 font-[family-name:var(--font-game)] text-sm text-paars transition-colors cursor-pointer"
                    >
                      <span>★</span>
                      <span>{action.label}</span>
                      <span>→</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Decision options */}
      {decisionOptions && decisionOptions.length > 0 && (
        <div className="px-3 pb-2 space-y-1">
          {decisionOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => onDecision?.(opt.id)}
              className="w-full text-left px-3 py-2 rounded-[8px] border-2 border-paars/30 bg-paars/5 hover:bg-paars/15 font-[family-name:var(--font-game)] text-lg text-foreground transition-colors cursor-pointer"
            >
              <div className="font-semibold">{opt.label}</div>
              <div className="text-foreground/60 text-base">{opt.description}</div>
            </button>
          ))}
        </div>
      )}

      {/* Input bar */}
      <div className="flex items-center gap-2 p-2 border-t-2" style={{ borderTopColor: `${borderColor}33` }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Typ een bericht..."
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
          data-form-type="other"
          className="flex-1 px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-lg text-foreground placeholder:text-foreground/40 outline-none focus:border-paars/50"
        />
        <PixelButton size="sm" onClick={handleSend}>
          Stuur
        </PixelButton>
      </div>
    </>
  );
}
