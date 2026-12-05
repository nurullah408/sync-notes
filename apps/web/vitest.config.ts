import { defineConfig } from "vitest/config";
import path from "path";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import svgr from "vite-plugin-svgr";

// Separate from vite.config.ts on purpose: tests compile with the React
// Compiler like production (memoization affects when callbacks change), but
// skip the TanStack Router plugin, which would regenerate routeTree.gen.ts.
export default defineConfig({
    plugins: [
        react(),
        svgr({ svgrOptions: {} }),
        babel({ presets: [reactCompilerPreset()] }),
    ],
    resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname, "./src"),
        },
    },
    test: {
        environment: "jsdom",
        setupFiles: ["./src/test/setup.ts"],
        include: ["src/**/*.test.{ts,tsx}"],
        restoreMocks: true,
    },
});
