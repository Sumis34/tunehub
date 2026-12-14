import { useRef, useState } from "react";
import { Moon, Sun, SunDim } from "lucide-react";
import Button from "../ui/button";
import BrightnessDialog from "./brightness-dialog";
import { usePlayer } from "../hooks/use-player";

const LEVELS = [
  { brightness: 100, icon: Sun },
  { brightness: 50, icon: SunDim },
  { brightness: 10, icon: Moon },
];

const LONG_PRESS_MS = 500;

export default function BrightnessButton() {
  const { brightness, changeBrightness } = usePlayer();
  const [dialogOpen, setDialogOpen] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const longPressed = useRef(false);

  const next =
    LEVELS.find((level) => level.brightness < brightness) ?? LEVELS[0];

  const startPress = () => {
    longPressed.current = false;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      setDialogOpen(true);
    }, LONG_PRESS_MS);
  };

  const cancelPress = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
    }
  };

  return (
    <>
      <Button
        onPointerDown={startPress}
        onPointerUp={cancelPress}
        onPointerLeave={cancelPress}
        onPointerCancel={cancelPress}
        onContextMenu={(event) => event.preventDefault()}
        onClick={() => {
          if (!longPressed.current) {
            changeBrightness(next.brightness, 0.6);
          }
        }}
      >
        <next.icon className="h-12 w-12 m-auto" />
      </Button>
      <BrightnessDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />
    </>
  );
}
