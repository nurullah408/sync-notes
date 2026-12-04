import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedCallback } from "./useDebounce";

describe("useDebouncedCallback", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    function setup() {
        const callback = vi.fn<(value: string) => void>();
        const hook = renderHook(() => useDebouncedCallback(callback, 500));
        const call = (value: string) => {
            act(() => {
                hook.result.current(value);
            });
        };
        const wait = (ms: number) => {
            act(() => {
                vi.advanceTimersByTime(ms);
            });
        };
        return { callback, hook, call, wait };
    }

    it("runs once, with the latest arguments, after calls stop for the delay", () => {
        const { callback, call, wait } = setup();
        call("a");
        wait(300);
        call("ab");
        wait(499);
        expect(callback).not.toHaveBeenCalled();
        wait(1);
        expect(callback).toHaveBeenCalledExactlyOnceWith("ab");
    });

    it("flushes a pending call on unmount instead of dropping it", () => {
        const { callback, hook, call } = setup();
        call("last edit");
        hook.unmount();
        expect(callback).toHaveBeenCalledExactlyOnceWith("last edit");
    });

    it("does not call again on unmount once the pending call has run", () => {
        const { callback, hook, call, wait } = setup();
        call("x");
        wait(500);
        hook.unmount();
        expect(callback).toHaveBeenCalledTimes(1);
    });
});
