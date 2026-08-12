'use client';

import { useState, useCallback, useEffect } from 'react';
import ChatPopup from '@/components/chat/ChatPopup';
import type { ChatMessage, DepartmentType } from '@/lib/types';
import { hasAnyKey } from '@/lib/llmKeys';
import { chatWithLLM } from '@/lib/llmClient';
import { useGameStore } from '@/stores/gameStore';
import { getBobbetjePersonality, type BobbetjePersonality } from '@/lib/promptRegistry';
import { detectChatActions } from '@/lib/chatActions';
import type { ChatAction } from '@/lib/chatActions';
import type { BobbetjeData } from '@/game/types';
import { DEPARTMENT_COLORS } from '@/game/types';

interface BobbetjeChatProps {
  bobbetjeData: BobbetjeData;
  onClose: () => void;
  anchorRect?: { x: number; y: number; width: number; height: number } | null;
  onAction?: (action: ChatAction) => void;
}

export default function BobbetjeChat({ bobbetjeData, onClose, anchorRect, onAction }: BobbetjeChatProps) {
  const departments = useGameStore((s) => s.departments);
  const setShowApiKeySetup = useGameStore((s) => s.setShowApiKeySetup);
  const projects = useGameStore((s) => s.projects);
  const activeProjectId = useGameStore((s) => s.activeProjectId);

  const dept = departments.find((d) => d.id === bobbetjeData.departmentId);
  const departmentType: DepartmentType = (dept?.type as DepartmentType) ?? 'developer';

  const [personality, setPersonality] = useState<BobbetjePersonality | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    getBobbetjePersonality(bobbetjeData.id, bobbetjeData.name, departmentType).then((p) => {
      setPersonality(p);
      setMessages(p.initialMessages);
    });
  }, [bobbetjeData.id, bobbetjeData.name, departmentType]);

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
        setTimeout(() => {
          const noKeyMessage: ChatMessage = {
            id: `${bobbetjeData.name}-nokey-${Date.now()}`,
            role: 'assistant',
            content: 'Ik zou je graag helpen, maar ik heb een API key nodig om te kunnen praten! ★ Klik op Instellingen om er een in te stellen.',
            bobbetjeName: bobbetjeData.name,
            bobbetjeDepartment: departmentType,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, noKeyMessage]);
        }, 500);
        return;
      }

      setIsTyping(true);
      try {
        const llmMessages = messages
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          }));
        llmMessages.push({ role: 'user', content });

        const llmResult = await chatWithLLM({
          messages: llmMessages,
          systemPrompt: personality?.systemPrompt,
          role: 'chat',
          temperature: 0.8,
          maxTokens: 1024,
        });

        const project = projects.find((p) => p.id === activeProjectId);
        const actions = project ? detectChatActions(llmResult.content, { id: project.id, name: project.name }) : [];
        const response: ChatMessage = {
          id: `${bobbetjeData.id}-${Date.now()}`,
          role: 'assistant',
          content: llmResult.content,
          bobbetjeName: bobbetjeData.name,
          bobbetjeDepartment: departmentType,
          timestamp: new Date(),
          actions,
        };
        setMessages((prev) => [...prev, response]);
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : 'Onbekende fout';
        const errorMessage: ChatMessage = {
          id: `${bobbetjeData.id}-error-${Date.now()}`,
          role: 'assistant',
          content: `Oeps, er ging iets mis: ${errMsg}`,
          bobbetjeName: bobbetjeData.name,
          bobbetjeDepartment: departmentType,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsTyping(false);
      }
    },
    [messages, bobbetjeData, departmentType, personality],
  );

  // Rendered only once the personality has loaded. The guard sits after every
  // hook so the hook order stays identical across renders.
  if (!personality) return null;

  const deptColor = DEPARTMENT_COLORS[departmentType] ?? personality.titleColor;

  return (
    <>
      <ChatPopup
        title={`★ ${bobbetjeData.name} ★`}
        titleColor={personality.titleColor}
        borderColor={deptColor}
        anchorRect={anchorRect}
        onAction={onAction}
        messages={
          isTyping
            ? [
                ...messages,
                {
                  id: 'typing',
                  role: 'assistant',
                  content: `${bobbetjeData.name} is aan het typen...`,
                  bobbetjeName: bobbetjeData.name,
                  bobbetjeDepartment: departmentType,
                  timestamp: new Date(),
                },
              ]
            : messages
        }
        onSendMessage={handleSendMessage}
        onClose={onClose}
        avatarEmoji={personality.avatarEmoji}
      />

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
