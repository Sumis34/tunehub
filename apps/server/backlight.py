import asyncio
import os
import time
from pathlib import Path


class Backlight:
    def __init__(self, chip: int = 0, channel: int = 0, period: int = 200_000, min_duty: float = 0.25, gamma: float = 2.0, fps: int = 60):
        self.chip = Path(f"/sys/class/pwm/pwmchip{chip}")
        self.pwm = self.chip / f"pwm{channel}"
        self.period = period
        self.min_duty = min_duty
        self.gamma = gamma
        self.fps = fps
        self.level = 100.0
        self._duty = 1.0
        self._fade: asyncio.Task | None = None
        self._setup(channel)

    def fade_to(self, level: float, duration: float = 0.4) -> asyncio.Task:
        self.level = min(max(level, 0), 100)
        if self._fade:
            self._fade.cancel()
        self._fade = asyncio.create_task(self._animate(self._duty_for(self.level), duration))
        return self._fade

    def more(self, step: float = 10, duration: float = 0.2) -> asyncio.Task:
        return self.fade_to(self.level + step, duration)

    def less(self, step: float = 10, duration: float = 0.2) -> asyncio.Task:
        return self.fade_to(self.level - step, duration)

    def _setup(self, channel: int):
        if not self.pwm.exists():
            self._write(self.chip / "export", channel)
        self._wait_until_writable()
        self._write(self.pwm / "enable", 0)
        self._write(self.pwm / "duty_cycle", 0)
        self._write(self.pwm / "period", self.period)
        self._write(self.pwm / "polarity", "inversed")
        self._set_duty(self._duty)
        self._write(self.pwm / "enable", 1)

    def _wait_until_writable(self, timeout: float = 1.0):
        deadline = time.monotonic() + timeout
        while not os.access(self.pwm / "enable", os.W_OK) and time.monotonic() < deadline:
            time.sleep(0.05)

    def _duty_for(self, level: float) -> float:
        if level <= 0:
            return 0
        return self.min_duty + (1 - self.min_duty) * (level / 100) ** self.gamma

    async def _animate(self, target: float, duration: float):
        if target == self._duty:
            return
        start = max(self._duty, self.min_duty)
        end = max(target, self.min_duty)
        steps = max(1, round(duration * self.fps))
        for i in range(1, steps + 1):
            await asyncio.sleep(duration / steps)
            t = i / steps
            self._set_duty(start + (end - start) * t * t * (3 - 2 * t))
        if target == 0:
            self._set_duty(0)

    def _set_duty(self, duty: float):
        self._duty = duty
        self._write(self.pwm / "duty_cycle", round(duty * self.period))

    @staticmethod
    def _write(path: Path, value):
        path.write_text(str(value))
