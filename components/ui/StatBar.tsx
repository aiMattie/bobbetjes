'use client';

interface StatBarProps {
  value: number;
  max?: number;
  label?: string;
  color?: string;
  showPercentage?: boolean;
  className?: string;
}

export default function StatBar({
  value,
  max = 100,
  label,
  color = 'var(--bobbetjes-paars)',
  showPercentage = true,
  className = '',
}: StatBarProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const segments = 10;
  const filledSegments = Math.round((pct / 100) * segments);

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between font-[family-name:var(--font-game)] text-lg">
          {label && <span className="text-foreground">{label}</span>}
          {showPercentage && (
            <span className="text-foreground/70">{Math.round(pct)}%</span>
          )}
        </div>
      )}
      <div className="flex gap-[2px] h-4 rounded-[8px] border-2 border-foreground/20 bg-foreground/5 p-[2px] overflow-hidden">
        {Array.from({ length: segments }, (_, i) => (
          <div
            key={i}
            className="flex-1 rounded-[2px] transition-colors duration-300"
            style={{
              backgroundColor: i < filledSegments ? color : 'transparent',
            }}
          />
        ))}
      </div>
    </div>
  );
}
