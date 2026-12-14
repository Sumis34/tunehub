import { Slider } from "@base-ui-components/react";
import { useSmoothValue } from "../hooks/use-smooth-value";

export default function TouchSlider({
  onValueChange,
  value,
  icon,
}: {
  onValueChange?: (value: number) => void;
  className?: string;
  value?: number;
  icon?: React.ReactNode;
}) {
  const smoothValue = useSmoothValue(value || 0, { speed: 0.2 });
  return (
    <Slider.Root
      defaultValue={25}
      value={smoothValue}
      min={10}
      max={100}
      step={1}
      onValueChange={onValueChange}
      orientation="horizontal"
      className={"relative"}
    >
      <div className="absolute left-0 top-0 bottom-0 flex items-center justify-start px-2 z-10 text-white mix-blend-difference">
        {icon}
      </div>
      <Slider.Control>
        <Slider.Track
          className={"bg-neutral-800 w-full h-14 rounded-xl overflow-hidden"}
        >
          <Slider.Indicator
            className={"bg-neutral-100 h-14 rounded-xl"}
          ></Slider.Indicator>
          <Slider.Thumb className={""} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}
