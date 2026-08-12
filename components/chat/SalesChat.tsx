'use client';

import { useState, useCallback } from 'react';
import ChatPopup from '@/components/chat/ChatPopup';
import type { ChatMessage } from '@/lib/types';
import { hasAnyKey } from '@/lib/llmKeys';
import { chatWithLLM } from '@/lib/llmClient';
import { useGameStore } from '@/stores/gameStore';
import { useRuntimePrompt } from '@/hooks/useRuntimePrompt';
import { SOPHIE_SALES_PROMPT } from '@/lib/promptRegistry';

interface SalesChatProps {
  onClose: () => void;
}


const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'sales-intro-1',
    role: 'assistant',
    content: 'Hallo! ★ Welkom bij Bobbetjes!',
    bobbetjeName: 'Sophie Sales',
    bobbetjeDepartment: 'sales',
    timestamp: new Date(),
  },
  {
    id: 'sales-intro-2',
    role: 'assistant',
    content: 'Ik ben Sophie, jouw sales bobbetje. Vertel me over het project dat je wilt bouwen!',
    bobbetjeName: 'Sophie Sales',
    bobbetjeDepartment: 'sales',
    timestamp: new Date(),
  },
];

export default function SalesChat({ onClose }: SalesChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [isTyping, setIsTyping] = useState(false);
  const setShowApiKeySetup = useGameStore((s) => s.setShowApiKeySetup);
  const salesPrompt = useRuntimePrompt('sophie-sales', SOPHIE_SALES_PROMPT);

  const handleSendMessage = useCallback(
    async (content: string) => {
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);

      if (!hasAnyKey()) {
        // No API key configured — show helpful prompt
        setTimeout(() => {
          const noKeyMessage: ChatMessage = {
            id: `sales-nokey-${Date.now()}`,
            role: 'assistant',
            content:
              'Ik zou je graag helpen, maar ik heb een API key nodig om te kunnen praten! ★ Klik hieronder om er een in te stellen.',
            bobbetjeName: 'Sophie Sales',
            bobbetjeDepartment: 'sales',
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, noKeyMessage]);
        }, 500);
        return;
      }

      // Use real LLM
      setIsTyping(true);
      try {
        // Build conversation history for LLM
        const llmMessages = messages
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          }));
        llmMessages.push({ role: 'user', content });

        const llmResult = await chatWithLLM({
          messages: llmMessages,
          systemPrompt: salesPrompt,
          role: 'chat',
          temperature: 0.8,
          maxTokens: 512,
        });

        const response: ChatMessage = {
          id: `sales-${Date.now()}`,
          role: 'assistant',
          content: llmResult.content,
          bobbetjeName: 'Sophie Sales',
          bobbetjeDepartment: 'sales',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, response]);
      } catch (error) {
        const errMsg =
          error instanceof Error ? error.message : 'Onbekende fout';
        const errorMessage: ChatMessage = {
          id: `sales-error-${Date.now()}`,
          role: 'assistant',
          content: `Oeps, er ging iets mis: ${errMsg}`,
          bobbetjeName: 'Sophie Sales',
          bobbetjeDepartment: 'sales',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsTyping(false);
      }
    },
    [messages, salesPrompt],
  );

  return (
    <>
      <ChatPopup
        title="★ Sophie Sales ★"
        titleColor="#FF6B9D"
        messages={
          isTyping
            ? [
                ...messages,
                {
                  id: 'typing',
                  role: 'assistant',
                  content: 'Sophie is aan het typen...',
                  bobbetjeName: 'Sophie Sales',
                  bobbetjeDepartment: 'sales',
                  timestamp: new Date(),
                },
              ]
            : messages
        }
        onSendMessage={handleSendMessage}
        onClose={onClose}
        avatarEmoji={'\u{1F4AC}'}
      />
      {/* Show API key setup button if no key configured */}
      {!hasAnyKey() && (
        <div className="fixed z-[60] bottom-24 right-8">
          <button
            onClick={() => setShowApiKeySetup(true)}
            className="rounded-[8px] border-2 border-paars bg-paars text-white px-4 py-2 font-[family-name:var(--font-game)] text-lg cursor-pointer hover:bg-[#8B5CF6] shadow-lg"
          >
            ★ API Key Instellen
          </button>
        </div>
      )}
    </>
  );
}
