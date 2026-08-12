'use client';

import { useState, useRef, useEffect, useMemo, useCallback, ReactNode } from 'react';
import { motion } from 'framer-motion';

export interface FloatingWindowProps {
  title: string;
  titleColor?: string;
  borderColor?: string;
  anchorRect?: { x: number; y: number; width: number; height: number } | null;
  onClose: () => void;
  onMinimize?: () => void;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
  width?: number;
  maxHeight?: number;
  minHeight?: number;
}

const ARROW_SIZE = 12;
const GAP = 8;

/**
 * Compute the position for the window anchored to the right side of the department.
 * Always sticks to the right edge; falls back to left if no room.
 */
function computeAnchoredPosition(
  anchor: { x: number; y: number; width: number; height: number },
  popupWidth: number,
  popupMaxHeight: number,
): { left: number; top: number; arrowSide: 'left' | 'right' } {
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;

  // Vertical: align top of popup with top of department, clamped to viewport
  let top = anchor.y;
  top = Math.max(8, Math.min(top, viewH - popupMaxHeight - 8));

  // Try right side of department (flush against it)
  const rightX = anchor.x + anchor.width + GAP + ARROW_SIZE;
  if (rightX + popupWidth + 8 <= viewW) {
    return { left: rightX, top, arrowSide: 'left' };
  }

  // Try left side
  const leftX = anchor.x - GAP - ARROW_SIZE - popupWidth;
  if (leftX >= 8) {
    return { left: leftX, top, arrowSide: 'right' };
  }

  // Fallback: right side, clamped
  return { left: Math.min(rightX, viewW - popupWidth - 8), top, arrowSide: 'left' };
}

export default function FloatingWindow({
  title,
  titleColor = 'var(--bobbetjes-paars)',
  borderColor,
  anchorRect,
  onClose,
  onMinimize,
  headerLeft,
  headerRight,
  children,
  width = 380,
  maxHeight = 500,
  minHeight = 250,
}: FloatingWindowProps) {
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [windowHeight, setWindowHeight] = useState(maxHeight);
  const [isResizing, setIsResizing] = useState(false);
  const resizeStartRef = useRef({ y: 0, height: 0 });

  const resolvedBorderColor = borderColor ?? titleColor;

  // When anchored to a department, always stick to it
  const anchoredPos = useMemo(() => {
    if (!anchorRect) return null;
    return computeAnchoredPosition(anchorRect, width, maxHeight);
  }, [anchorRect, width, maxHeight]);

  // When anchored, the position is derived rather than stored: copying it into
  // state only to re-render is what makes the window lag behind its anchor.
  const effectivePosition = anchoredPos
    ? { x: anchoredPos.left, y: anchoredPos.top }
    : position;

  const handleMouseDown = (e: React.MouseEvent) => {
    // Don't allow dragging when anchored to a department
    if (anchorRect) return;
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - effectivePosition.x,
      y: e.clientY - effectivePosition.y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragOffset.x,
      y: e.clientY - dragOffset.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Resize handlers (use document-level events so drag doesn't break on fast mouse moves)
  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsResizing(true);
      resizeStartRef.current = { y: e.clientY, height: windowHeight };
    },
    [windowHeight],
  );

  useEffect(() => {
    if (!isResizing) return;
    const onMouseMove = (e: MouseEvent) => {
      const delta = e.clientY - resizeStartRef.current.y;
      const newHeight = Math.max(
        minHeight,
        Math.min(window.innerHeight - 16, resizeStartRef.current.height + delta),
      );
      setWindowHeight(newHeight);
    };
    const onMouseUp = () => setIsResizing(false);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [isResizing, minHeight]);

  // Arrow pointing toward the department
  const showArrow = anchorRect && anchoredPos;
  const arrowSide = anchoredPos?.arrowSide ?? 'left';

  // Compute arrow vertical position (pointing at anchor center)
  const arrowTop =
    anchorRect && anchoredPos
      ? Math.max(
          20,
          Math.min(
            anchorRect.y + anchorRect.height / 2 - anchoredPos.top,
            windowHeight - 20,
          ),
        )
      : windowHeight / 2;

  return (
    <motion.div
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.3, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className="fixed z-50"
      style={{ left: effectivePosition.x, top: effectivePosition.y, width }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Arrow pointing toward department */}
      {showArrow && (
        <div
          className="absolute"
          style={{
            top: arrowTop - ARROW_SIZE,
            ...(arrowSide === 'left' ? { left: -ARROW_SIZE } : { right: -ARROW_SIZE }),
            width: 0,
            height: 0,
            borderTop: `${ARROW_SIZE}px solid transparent`,
            borderBottom: `${ARROW_SIZE}px solid transparent`,
            ...(arrowSide === 'left'
              ? { borderRight: `${ARROW_SIZE}px solid ${resolvedBorderColor}` }
              : { borderLeft: `${ARROW_SIZE}px solid ${resolvedBorderColor}` }),
          }}
        />
      )}

      <div
        className="rounded-[8px] border-2 bg-wit overflow-hidden flex flex-col"
        style={{ borderColor: resolvedBorderColor, height: windowHeight }}
      >
        {/* Title bar */}
        <div
          className={`flex items-center justify-between px-3 py-1.5 select-none ${anchorRect ? 'cursor-default' : 'cursor-move'}`}
          style={{ backgroundColor: titleColor }}
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-2 min-w-0">
            {headerLeft}
            <span className="font-[family-name:var(--font-title)] text-[10px] text-white truncate">
              {title}
            </span>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {headerRight}
            {onMinimize && (
              <button
                onClick={onMinimize}
                className="w-5 h-5 rounded-[4px] border border-white/40 bg-white/20 text-white text-xs flex items-center justify-center hover:bg-white/30 cursor-pointer"
              >
                _
              </button>
            )}
            <button
              onClick={onClose}
              className="w-5 h-5 rounded-[4px] border border-white/40 bg-white/20 text-white text-xs flex items-center justify-center hover:bg-white/30 cursor-pointer"
            >
              x
            </button>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 min-h-0 flex flex-col">
          {children}
        </div>

        {/* Resize handle */}
        <div
          onMouseDown={handleResizeStart}
          className="h-2 cursor-ns-resize flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${resolvedBorderColor}15` }}
        >
          <div
            className="w-8 h-[2px] rounded-full"
            style={{ backgroundColor: `${resolvedBorderColor}60` }}
          />
        </div>
      </div>
    </motion.div>
  );
}
