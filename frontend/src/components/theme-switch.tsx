import { FC, useCallback } from "react";
import { Button, useTheme } from "@heroui/react";

import { MoonIcon, SunIcon } from "@/components/icons";

export interface ThemeSwitchProps {
  className?: string;
}

export const ThemeSwitch: FC<ThemeSwitchProps> = ({ className }) => {
  const { resolvedTheme, setTheme } = useTheme("light");

  const isLight = resolvedTheme === "light";

  const toggleTheme = useCallback(() => {
    setTheme(isLight ? "dark" : "light");
  }, [isLight, setTheme]);

  if (!resolvedTheme) {
    return <div aria-hidden className="size-10 md:size-9" />;
  }

  return (
    <Button
      isIconOnly
      aria-label={`Switch to ${isLight ? "dark" : "light"} mode`}
      className={className}
      variant="ghost"
      onPress={toggleTheme}
    >
      {isLight ? <MoonIcon /> : <SunIcon />}
    </Button>
  );
};
