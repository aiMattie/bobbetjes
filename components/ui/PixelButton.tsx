'use client';

import { type ReactNode } from 'react';

interface PixelButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
}

const variantStyles: Record<string, string> = {
  primary:
    'bg-paars text-white border-[#5B21B6] hover:bg-[#8B5CF6] active:bg-[#6D28D9]',
  secondary:
    'bg-roze text-white border-[#E5558A] hover:bg-[#FF85B1] active:bg-[#E5558A]',
  danger:
    'bg-rood text-white border-[#DC2626] hover:bg-[#FCA5A5] active:bg-[#DC2626]',
  success:
    'bg-groen text-white border-[#059669] hover:bg-[#6EE7B7] active:bg-[#059669]',
};

const sizeStyles: Record<string, string> = {
  sm: 'px-3 py-1 text-lg',
  md: 'px-5 py-2 text-xl',
  lg: 'px-7 py-3 text-2xl',
};

export default function PixelButton({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  type = 'button',
}: PixelButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        font-[family-name:var(--font-game)]
        rounded-[8px] border-2 cursor-pointer
        transition-colors duration-150
        select-none
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        ${className}
      `}
    >
      {children}
    </button>
  );
}
