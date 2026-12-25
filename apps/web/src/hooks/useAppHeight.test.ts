import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAppHeight } from "./useAppHeight";

const appHeight = () =>
    document.documentElement.style.getPropertyValue("--app-height");

const scrollTo = vi.fn();

beforeEach(() => {
    scrollTo.mockClear();
    vi.stubGlobal("scrollTo", scrollTo);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

function stubViewport() {
    const viewport = Object.assign(new EventTarget(), {
        height: 800,
        scale: 1,
    });
    vi.stubGlobal("visualViewport", viewport);
    return (next: { height: number; scale: number }) => {
        Object.assign(viewport, next);
        viewport.dispatchEvent(new Event("resize"));
    };
}

describe("useAppHeight", () => {
    it("should_follow_the_visible_height_and_unpan_when_a_keyboard_opens", () => {
        const resize = stubViewport();
        renderHook(() => useAppHeight());

        resize({ height: 400, scale: 1 });

        expect(appHeight()).toBe("400px");
        expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    });

    it("should_keep_its_height_and_position_when_pinch_zoomed", () => {
        const resize = stubViewport();
        renderHook(() => useAppHeight());
        scrollTo.mockClear();

        resize({ height: 400, scale: 2 });

        expect(appHeight()).toBe("800px");
        expect(scrollTo).not.toHaveBeenCalled();
    });

    it("should_leave_the_stylesheet_fallback_without_a_visual_viewport", () => {
        vi.stubGlobal("visualViewport", null);

        renderHook(() => useAppHeight());

        expect(appHeight()).toBe("");
    });
});
