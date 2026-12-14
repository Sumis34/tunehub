import { Slider } from "@base-ui-components/react";
import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";
import { Sun } from "lucide-react";
import { usePlayer } from "../hooks/use-player";

export default function BrightnessDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { brightness, changeBrightness } = usePlayer();

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.9 }}
            onClick={(event) => event.stopPropagation()}
          >
            <Slider.Root
              value={brightness}
              min={1}
              max={100}
              step={1}
              orientation="vertical"
              onValueChange={(value: number) => changeBrightness(value, 0.2)}
              className="relative"
            >
              <Slider.Control className="h-[75vh] w-28">
                <Slider.Track className="relative h-full w-full overflow-hidden rounded-xl bg-neutral-800">
                  <Slider.Indicator className="bg-neutral-100" />
                  <Slider.Thumb />
                </Slider.Track>
              </Slider.Control>
              <Sun className="pointer-events-none absolute bottom-6 left-1/2 h-8 w-8 -translate-x-1/2 text-white mix-blend-difference" />
            </Slider.Root>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
