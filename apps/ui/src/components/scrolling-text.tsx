import { useLayoutEffect, useRef, useState } from "react";

interface ScrollingTextProps {
  children: string;
  scroll?: boolean;
  className?: string;
}

const SCROLL_PIXELS_PER_SECOND = 30;
const SHARE_OF_CYCLE_MOVING_ONE_WAY = 0.35;
const MIN_CYCLE_SECONDS = 8;

export function ScrollingText({ children, scroll = true, className = "" }: ScrollingTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowWidth, setOverflowWidth] = useState(0);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const measureOverflow = () => {
      const hiddenWidth = text.scrollWidth - container.clientWidth;
      setOverflowWidth(hiddenWidth > 1 ? hiddenWidth : 0);
    };

    measureOverflow();
    const resizeObserver = new ResizeObserver(measureOverflow);
    resizeObserver.observe(container);
    resizeObserver.observe(text);
    return () => resizeObserver.disconnect();
  }, [children]);

  const isScrolling = scroll && overflowWidth > 0;
  const cycleSeconds = Math.max(
    MIN_CYCLE_SECONDS,
    overflowWidth / SCROLL_PIXELS_PER_SECOND / SHARE_OF_CYCLE_MOVING_ONE_WAY
  );

  return (
    <div
      key={children}
      ref={containerRef}
      className={`scrolling-text overflow-hidden whitespace-nowrap data-scrolling:animate-scroll-to-end-and-back active:[animation-play-state:paused] ${className}`}
      data-scrolling={isScrolling || undefined}
      style={
        {
          "--overflow-width": `${overflowWidth}px`,
          "--cycle-duration": `${cycleSeconds}s`,
        } as React.CSSProperties
      }
    >
      <span ref={textRef} className="inline-block -translate-x-(--hidden-width-left)">
        {children}
      </span>
    </div>
  );
}
