import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';

export interface FlyingStarItem {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  delayMs: number;
}

interface FlyingStarsProps {
  items: FlyingStarItem[];
  onAllDone: (id: number) => void;
}

/** Smoothly animates glowing Golden Stars flying along a gentle arc into the Star counter badge */
export function FlyingStars({ items, onAllDone }: FlyingStarsProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {items.map((item) => (
        <SingleFlyingStar key={item.id} item={item} onDone={onAllDone} />
      ))}
    </div>
  );
}

function SingleFlyingStar({
  item,
  onDone,
}: {
  item: FlyingStarItem;
  onDone: (id: number) => void;
}) {
  const [launched, setLaunched] = useState(false);

  useEffect(() => {
    const startTimer = window.setTimeout(() => {
      setLaunched(true);
    }, item.delayMs);
    const doneTimer = window.setTimeout(() => {
      onDone(item.id);
    }, item.delayMs + 720);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(doneTimer);
    };
  }, [item.id, item.delayMs, onDone]);

  const dx = item.targetX - item.startX;
  const dy = item.targetY - item.startY;

  return (
    <div
      style={{
        left: item.startX,
        top: item.startY,
        transform: launched
          ? `translate(${dx}px, ${dy}px) scale(0.7) rotate(220deg)`
          : 'translate(0px, 0px) scale(1.25) rotate(0deg)',
        opacity: launched ? 0.92 : 1,
        transition:
          'transform 680ms cubic-bezier(0.28, 0.92, 0.34, 1), opacity 220ms ease-in 480ms',
      }}
      className="fixed -ml-3.5 -mt-3.5 flex h-7 w-7 items-center justify-center"
    >
      <Star className="h-7 w-7 fill-[#FFD166] text-[#FFF3B0] drop-shadow-[0_0_12px_rgba(255,209,102,0.95)]" />
    </div>
  );
}
