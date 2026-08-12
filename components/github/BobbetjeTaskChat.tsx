'use client';

import { useState, useCallback } from 'react';
import ChatPopup from '@/components/chat/ChatPopup';
import type { ChatMessage, GitHubFileChange } from '@/lib/types';
import { DEPARTMENT_INFO } from '@/lib/types';
import type { DepartmentType } from '@/lib/types';
import { chatWithLLM } from '@/lib/llmClient';
import { executeGitHubTask } from '@/lib/githubTaskExecutor';
import { useGameStore } from '@/stores/gameStore';

interface BobbetjeTaskChatProps {
  taskId: string;
  taskTitle: string;
  taskDescription: string;
  bobbetjeName: string;
  department: string;
  changes: GitHubFileChange[];
  projectName: string;
  projectDescription: string;
  clonePath: string;
  fileTree: string[];
  onClose: () => void;
  onRedo: (newChanges: GitHubFileChange[]) => void;
}

const MAX_CHANGE_CHARS = 2000;

function buildSystemPrompt(
  bobbetjeName: string,
  department: string,
  taskTitle: string,
  taskDescription: string,
  changes: GitHubFileChange[],
): string {
  const changesSummary = changes
    .map((c) => {
      const preview =
        c.content && c.content.length > MAX_CHANGE_CHARS
          ? c.content.slice(0, MAX_CHANGE_CHARS) + '\n... [afgekapt]'
          : c.content;
      return `[${c.action}] ${c.filePath}${preview ? `\n${preview}` : ''}`;
    })
    .join('\n\n---\n\n');

  return `Je bent ${bobbetjeName}, een bobbetje van de afdeling ${department} bij Bobbetjes B.V.
Je hebt zojuist de volgende taak voltooid voor de klant:

Taak: ${taskTitle}
Beschrijving: ${taskDescription}

Uitgevoerde wijzigingen:
${changesSummary || 'Geen wijzigingen beschikbaar.'}

Regels:
- Spreek de klant altijd aan als "klant" of "u"
- Houd antwoorden kort (2-4 zinnen)
- Gebruik ★ voor de 8-bit sfeer
- Beantwoord vragen over de uitgevoerde wijzigingen
- Als de klant aangeeft iets anders te willen, noteer dit dan duidelijk
- Spreek uitsluitend Nederlands
- Je bent vrolijk en behulpzaam`;
}

export default function BobbetjeTaskChat({
  taskId,
  taskTitle,
  taskDescription,
  bobbetjeName,
  department,
  changes,
  projectName,
  projectDescription,
  clonePath,
  fileTree,
  onClose,
  onRedo,
}: BobbetjeTaskChatProps) {
  const addTaskChatMessage = useGameStore((s) => s.addTaskChatMessage);
  const taskChats = useGameStore((s) => s.taskChats);
  const [isLoading, setIsLoading] = useState(false);
  const [isRedoing, setIsRedoing] = useState(false);

  const messages = taskChats[taskId] ?? [];
  const userMessageCount = messages.filter((m) => m.role === 'user').length;

  const deptInfo = DEPARTMENT_INFO[department as DepartmentType];
  const titleColor = deptInfo?.color ?? '#7C3AED';
  const avatarEmoji = deptInfo?.emoji ?? '\u{1F916}';

  const systemPrompt = buildSystemPrompt(
    bobbetjeName,
    department,
    taskTitle,
    taskDescription,
    changes,
  );

  const handleSendMessage = useCallback(
    async (content: string) => {
      const userMsg: ChatMessage = {
        id: `${taskId}-u-${Date.now()}`,
        role: 'user',
        content,
        timestamp: new Date(),
      };
      addTaskChatMessage(taskId, userMsg);

      setIsLoading(true);
      try {
        const history = [...(taskChats[taskId] ?? []), userMsg];
        const llmMessages = history
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          }));

        const llmResult = await chatWithLLM({
          messages: llmMessages,
          systemPrompt,
          role: 'chat',
          temperature: 0.7,
          maxTokens: 512,
        });

        const assistantMsg: ChatMessage = {
          id: `${taskId}-a-${Date.now()}`,
          role: 'assistant',
          content: llmResult.content,
          bobbetjeName,
          timestamp: new Date(),
        };
        addTaskChatMessage(taskId, assistantMsg);
      } catch (err) {
        const errorMsg: ChatMessage = {
          id: `${taskId}-err-${Date.now()}`,
          role: 'assistant',
          content: `★ Oeps, er ging iets mis: ${err instanceof Error ? err.message : 'onbekende fout'}`,
          bobbetjeName,
          timestamp: new Date(),
        };
        addTaskChatMessage(taskId, errorMsg);
      } finally {
        setIsLoading(false);
      }
    },
    [taskId, taskChats, addTaskChatMessage, systemPrompt, bobbetjeName],
  );

  const handleRedo = useCallback(async () => {
    const conversationSummary = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => `${m.role === 'user' ? 'Klant' : bobbetjeName}: ${m.content}`)
      .join('\n');

    setIsRedoing(true);
    try {
      const result = await executeGitHubTask({
        taskTitle,
        taskDescription,
        projectName,
        projectDescription,
        clonePath,
        fileTree,
        completedChanges: changes,
        klantDecision: conversationSummary,
      });

      // Write new changes via API
      const writeResp = await fetch('/api/github/write-files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clonePath, changes: result.changes }),
      });

      if (!writeResp.ok) {
        throw new Error('Schrijven van bestanden mislukt');
      }

      onRedo(result.changes);
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: `${taskId}-redo-err-${Date.now()}`,
        role: 'assistant',
        content: `★ Opnieuw uitvoeren mislukt: ${err instanceof Error ? err.message : 'onbekende fout'}`,
        bobbetjeName,
        timestamp: new Date(),
      };
      addTaskChatMessage(taskId, errorMsg);
    } finally {
      setIsRedoing(false);
    }
  }, [
    messages,
    bobbetjeName,
    taskTitle,
    taskDescription,
    projectName,
    projectDescription,
    clonePath,
    fileTree,
    changes,
    taskId,
    addTaskChatMessage,
    onRedo,
  ]);

  // Inject loading indicator as a transient message if waiting
  const displayMessages: ChatMessage[] = isLoading
    ? [
        ...messages,
        {
          id: `${taskId}-loading`,
          role: 'assistant',
          content: '★ Even nadenken...',
          bobbetjeName,
          timestamp: new Date(),
        },
      ]
    : messages;

  return (
    <div className="flex flex-col gap-2">
      <ChatPopup
        title={`★ ${bobbetjeName} — ${taskTitle}`}
        titleColor={titleColor}
        borderColor={titleColor}
        messages={displayMessages}
        onSendMessage={handleSendMessage}
        onClose={onClose}
        avatarEmoji={avatarEmoji}
      />

      {userMessageCount >= 1 && (
        <div
          className="fixed z-50"
          style={{
            // Position the redo button below where ChatPopup renders (approx)
            bottom: 16,
            right: 16,
          }}
        >
          <button
            onClick={handleRedo}
            disabled={isRedoing || isLoading}
            className="px-4 py-2 rounded-[8px] border-2 font-[family-name:var(--font-game)] text-base text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-opacity"
            style={{
              backgroundColor: '#FF6B9D',
              borderColor: '#FF6B9D',
            }}
          >
            {isRedoing ? '★ Bezig met herdoen...' : '★ Opnieuw Uitvoeren'}
          </button>
        </div>
      )}
    </div>
  );
}
