import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import tanstackQuery from "@tanstack/eslint-plugin-query";
import { defineConfig, globalIgnores } from "eslint/config";

const NO_WINDOW_FETCH = {
  selector: "MemberExpression[object.name=/^(window|globalThis)$/][property.name='fetch']",
  message: "Make requests through a function in src/api.",
};

const QUERY_SYNTAX = [
  {
    selector: "Property[key.name='queryFn']",
    message: "Define queries with queryOptions() in src/queries.",
  },
  {
    selector: "Property[key.name='queryKey'] ArrayExpression",
    message: "Use <name>QueryOptions.queryKey from src/queries.",
  },
  {
    selector: "CallExpression[callee.property.name=/^(get|set)QueryData$/] > ArrayExpression.arguments:first-child",
    message: "Use <name>QueryOptions.queryKey from src/queries.",
  },
  {
    selector: "NewExpression[callee.name='QueryClient']",
    message: "Import queryClient from @/lib/query-client.",
  },
];

const NO_USE_QUERY_CLIENT = {
  name: "@tanstack/react-query",
  importNames: ["useQueryClient"],
  message: "Import queryClient from @/lib/query-client.",
};

const NO_QUERY_OPTIONS = {
  name: "@tanstack/react-query",
  importNames: ["queryOptions"],
  message: "queryOptions() belongs in src/queries.",
};

const NO_API_CLIENT = {
  group: ["**/api-client"],
  message: "Only src/api talks to apiClient. Add a function there.",
};

const API_SRC = join(import.meta.dirname, "../api/src");
const ENTITIES = readdirSync(API_SRC).filter((name) =>
  existsSync(join(API_SRC, name, `${name}.controller.ts`)),
);

const apiUrlRule = (entity) => {
  const call = "CallExpression[callee.name='apiClient']";
  const message = `URLs here must be written as \`\${BASE_URL}/${entity}...\`.`;
  return [
    `${call} > :not(TemplateLiteral).arguments:first-child`,
    `${call} > TemplateLiteral.arguments:first-child:not([expressions.0.name='BASE_URL'])`,
    `${call} > TemplateLiteral.arguments:first-child:not([quasis.1.value.raw=/^\\W${entity}\\b/])`,
  ].map((selector) => ({ selector, message }));
};

export default defineConfig([
  globalIgnores(["dist", "src/routeTree.gen.ts"]),
  { linterOptions: { noInlineConfig: true } },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      // Type-aware rules: catches floating promises, misused awaits,
      // unnecessary assertions, unsafe `any` flow, etc.
      tseslint.configs.recommendedTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "react-refresh/only-export-components": "off",
      // Destructuring a key out only to omit it (`const { id: _id, ...patch } = v`)
      // is intentional; the rule option exists for exactly this pattern.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { ignoreRestSiblings: true },
      ],
      // TanStack Router signals redirects by throwing a Redirect instance,
      // not an Error. Allowlist that type instead of blanket-ignoring throws.
      "@typescript-eslint/only-throw-error": [
        "error",
        { allow: [{ from: "package", package: "@tanstack/router-core", name: "Redirect" }] },
      ],
      // React types event props as returning void. Async handlers are safe
      // there (React ignores the returned promise), so only the attribute
      // check is relaxed; arguments/returns/variables stay enforced.
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
    },
  },
  ...tanstackQuery.configs["flat/recommended"],
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-globals": ["error", { name: "fetch", message: NO_WINDOW_FETCH.message }],
      "no-restricted-syntax": ["error", NO_WINDOW_FETCH, ...QUERY_SYNTAX],
      "no-restricted-imports": [
        "error",
        { paths: [NO_USE_QUERY_CLIENT, NO_QUERY_OPTIONS], patterns: [NO_API_CLIENT] },
      ],
    },
  },
  {
    files: ["src/queries/**"],
    rules: {
      "no-restricted-syntax": ["error", NO_WINDOW_FETCH],
      "no-restricted-imports": ["error", { paths: [NO_USE_QUERY_CLIENT], patterns: [NO_API_CLIENT] }],
    },
  },
  {
    files: ["src/api/**", "src/lib/api-client.ts"],
    rules: {
      "no-restricted-imports": ["error", { paths: [NO_USE_QUERY_CLIENT, NO_QUERY_OPTIONS] }],
    },
  },
  {
    // The one place that calls fetch.
    files: ["src/lib/api-client.ts"],
    rules: { "no-restricted-globals": "off" },
  },
  {
    // The app's client, and tests that need an isolated one or seed the cache.
    files: ["src/lib/query-client.ts", "src/**/*.test.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", NO_WINDOW_FETCH] },
  },
  {
    files: ["src/api/**"],
    ignores: ENTITIES.map((entity) => `src/api/${entity}.api.ts`),
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message: `src/api holds only <entity>.api.ts, one per backend controller: ${ENTITIES.join(", ")}.`,
        },
      ],
    },
  },
  ...ENTITIES.map((entity) => ({
    files: [`src/api/${entity}.api.ts`],
    rules: {
      "no-restricted-syntax": ["error", NO_WINDOW_FETCH, ...QUERY_SYNTAX, ...apiUrlRule(entity)],
    },
  })),
]);
