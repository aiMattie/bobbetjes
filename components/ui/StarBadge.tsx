'use client';

interface StarBadgeProps {
  rating: number;
  maxStars?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap: Record<string, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

export default function StarBadge({
  rating,
  maxStars = 5,
  size = 'md',
  className = '',
}: StarBadgeProps) {
  const clamped = Math.max(0, Math.min(rating, maxStars));
  const full = Math.floor(clamped);
  const empty = maxStars - full;

  return (
    <span
      className={`
        font-[family-name:var(--font-title)]
        inline-flex items-center gap-0.5
        ${sizeMap[size]}
        ${className}
      `}
      aria-label={`${clamped} van ${maxStars} sterren`}
    >
      {Array.from({ length: full }, (_, i) => (
        <span key={`full-${i}`} className="text-[#FFD700]">
          ★
        </span>
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <span key={`empty-${i}`} className="text-[#D1D5DB]">
          ★
        </span>
      ))}
    </span>
  );
}
