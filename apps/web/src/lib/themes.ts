import { Monitor, Moon, Sun } from "lucide-react";

export const THEMES = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
] as const;

/** The entry for a stored preference; anything unrecognised reads as System. */
export function findTheme(value: string | undefined) {
    return THEMES.find((t) => t.value === value) ?? THEMES[2];
}
