import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";

export function AppThemeProvider({ children }: { children: ReactNode }) {
    return (
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            // next-themes renders an inline script for server rendering. It can't
            // run here, and React warns unless it is marked as data.
            scriptProps={{ type: "application/json" }}
        >
            {children}
        </ThemeProvider>
    );
}
