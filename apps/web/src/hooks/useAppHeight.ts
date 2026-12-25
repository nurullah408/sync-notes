import { useEffect } from "react";

/**
 * Sets `--app-height` to the visible height. iOS keyboards cover the page
 * instead of resizing it, so `dvh` alone doesn't shrink there.
 */
export function useAppHeight() {
    useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;
        const root = document.documentElement;

        const update = () => {
            // Pinch zoom also shrinks the visual viewport: scale it back out.
            root.style.setProperty(
                "--app-height",
                `${Math.round(viewport.height * viewport.scale)}px`,
            );
            // Undo Safari sliding the page up to reveal the focused field.
            if (viewport.scale <= 1.01) window.scrollTo(0, 0);
        };

        update();
        viewport.addEventListener("resize", update);
        viewport.addEventListener("scroll", update);
        return () => {
            viewport.removeEventListener("resize", update);
            viewport.removeEventListener("scroll", update);
            root.style.removeProperty("--app-height");
        };
    }, []);
}
