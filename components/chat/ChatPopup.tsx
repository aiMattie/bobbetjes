'use client';

import FloatingWindow from '@/components/window/FloatingWindow';
import ChatContent from '@/components/window/ChatContent';
import type { ChatMessage, DecisionOption } from '@/lib/types';

interface AnchorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ChatPopupProps {
  title: string;
  titleColor?: string;
  /** Border color for the popup — matches the department color */
  borderColor?: string;
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  onClose: () => void;
  onMinimize?: () => void;
  decisionOptions?: DecisionOption[];
  onDecision?: (optionId: string) => void;
  onAction?: (action: import('@/lib/chatActions').ChatAction) => void;
  onRetry?: (messageId: string) => void;
  avatarEmoji?: string;
  /** Screen-coordinate rect of the department to anchor the popup next to */
  anchorRect?: AnchorRect | null;
}

export default function ChatPopup({
  title,
  titleColor = 'var(--bobbetjes-paars)',
  borderColor,
  messages,
  onSendMessage,
  onClose,
  onMinimize,
  decisionOptions,
  onDecision,
  onAction,
  onRetry,
  avatarEmoji = '\u{1F916}',
  anchorRect,
}: ChatPopupProps) {
  const resolvedBorderColor = borderColor ?? titleColor;
  return (
    <FloatingWindow
      title={title}
      titleColor={titleColor}
      borderColor={resolvedBorderColor}
      anchorRect={anchorRect}
      onClose={onClose}
      onMinimize={onMinimize}
    >
      <ChatContent
        messages={messages}
        onSendMessage={onSendMessage}
        borderColor={resolvedBorderColor}
        decisionOptions={decisionOptions}
        onDecision={onDecision}
        onAction={onAction}
        onRetry={onRetry}
        avatarEmoji={avatarEmoji}
      />
    </FloatingWindow>
  );
}
