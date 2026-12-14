import { animate, motion, useMotionValue, type PanInfo } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ColorThief from "colorthief";
import { Music } from "lucide-react";

const SWIPE_DISTANCE = 0.2;
const SWIPE_VELOCITY = 300;
const CONFIRM_TIMEOUT = 2000;
const SPRING = { type: "spring" as const, stiffness: 300, damping: 30 };

export type Cover = {
  id: string;
  image: string | null;
};

type Covers = {
  previous?: Cover;
  current: Cover;
  next?: Cover;
};

type CarouselProps = Covers & {
  onSwipe: (direction: 1 | -1) => void;
  onColorChange: (color: number[] | null) => void;
};

export default function Carousel({
  previous,
  current,
  next,
  onSwipe,
  onColorChange,
}: CarouselProps) {
  const blockRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [shown, setShown] = useState<Covers>({ previous, current, next });
  const [busy, setBusy] = useState(false);
  const x = useMotionValue(0);
  const latest = useRef<Covers>({ previous, current, next });
  const inFlight = useRef(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const colors = useRef(new Map<string, number[]>());

  useEffect(() => {
    const el = blockRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setWidth(entry.borderBoxSize[0].inlineSize)
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Don't swap the covers while a swipe animation is still running
  useEffect(() => {
    latest.current = { previous, current, next };
    if (!inFlight.current) setShown(latest.current);
  }, [previous, current, next]);

  // The track changed: re-centre on the new current cover before painting
  useLayoutEffect(() => {
    x.jump(0);
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    setBusy(false);
  }, [shown.current.id, x]);

  const currentImage = shown.current.image;

  useEffect(() => {
    onColorChange(
      currentImage ? (colors.current.get(currentImage) ?? null) : null
    );
  }, [currentImage, onColorChange]);

  // A neighbour sits one block width away, so it rests just outside the block
  const step = width;

  function swipe(direction: 1 | -1) {
    setBusy(true);
    inFlight.current = true;
    animate(x, -direction * step, {
      ...SPRING,
      onComplete: () => {
        inFlight.current = false;
        setShown(latest.current);
      },
    });
    onSwipe(direction);
    confirmTimer.current = setTimeout(() => {
      animate(x, 0, { ...SPRING, onComplete: () => setBusy(false) });
    }, CONFIRM_TIMEOUT);
  }

  function onDragEnd(_: unknown, { offset, velocity }: PanInfo) {
    const distance = offset.x / width;
    if ((distance < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) && shown.next) {
      swipe(1);
    } else if ((distance > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) && shown.previous) {
      swipe(-1);
    } else {
      animate(x, 0, SPRING);
    }
  }

  function onImageLoad(image: string, img: HTMLImageElement) {
    if (!colors.current.has(image)) {
      try {
        colors.current.set(image, new ColorThief().getColor(img));
      } catch {
        colors.current.set(image, [64, 64, 64]);
      }
    }
    if (image === currentImage) {
      onColorChange(colors.current.get(image) ?? null);
    }
  }

  const slides = (
    [
      [-1, shown.previous],
      [0, shown.current],
      [1, shown.next],
    ] as const
  ).filter((slide): slide is readonly [-1 | 0 | 1, Cover] => !!slide[1]);

  const canSwipe = !busy && slides.length > 1;

  // Key by track so a cover keeps its element (and loaded image) when it moves to another slot
  const keyOf = (offset: number, cover: Cover) =>
    slides.filter(([, other]) => other.id === cover.id).length > 1
      ? `${offset}:${cover.id}`
      : cover.id;

  return (
    <div
      ref={blockRef}
      className="h-full w-full flex items-center justify-center p-6 overflow-hidden rounded-[inherit]"
    >
      <div className="relative h-full aspect-square">
        <motion.div
          drag={canSwipe ? "x" : false}
          dragDirectionLock
          dragConstraints={{
            left: shown.next ? -step : 0,
            right: shown.previous ? step : 0,
          }}
          dragElastic={0.1}
          onDragEnd={onDragEnd}
          style={{ x }}
          className="absolute inset-0"
        >
          {slides.map(([offset, { id, image }]) => (
            <div
              key={keyOf(offset, { id, image })}
              className="absolute inset-0 overflow-hidden rounded-md"
              style={{ transform: `translateX(${offset * step}px)` }}
            >
              {image ? (
                <img
                  src={image}
                  crossOrigin="anonymous"
                  draggable={false}
                  alt="Album cover"
                  className="h-full w-full object-cover select-none"
                  onLoad={(e) => onImageLoad(image, e.currentTarget)}
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-neutral-800">
                  <Music className="size-16 text-neutral-500" />
                </div>
              )}
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
