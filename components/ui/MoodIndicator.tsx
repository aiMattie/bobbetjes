'use client';

import { MOOD_INFO, type MoodType } from '@/lib/types';

interface MoodIndicatorProps {
  mood: MoodType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap: Record<string, string> = {
  sm: 'text-sm px-2 py-0.5',
  md: 'text-base px-3 py-1',
  lg: 'text-lg px-4 py-1.5',
};

export default function MoodIndicator({
  mood,
  size = 'md',
  className = '',
}: MoodIndicatorProps) {
  const info = MOOD_INFO[mood];

  return (
    <span
      className={`
        font-[family-name:var(--font-game)]
        inline-flex items-center gap-1.5
        rounded-full border-2
        ${sizeMap[size]}
        ${className}
      `}
      style={{
        backgroundColor: `${info.color}20`,
        borderColor: info.color,
        color: info.color,
      }}
    >
      <span>{info.emoji}</span>
      <span>{info.label}</span>
    </span>
  );
}
