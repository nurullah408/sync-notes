// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    // Build output, the generated Prisma client and the generated Prisma config
    // are not source.
    ignores: ['eslint.config.mjs', 'prisma.config.ts', 'dist', 'generated'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // `expect(prisma.user.create).toHaveBeenCalled()` is the Jest idiom and a
    // known false positive for this rule, which has no meaning outside tests.
    files: ['**/*.spec.ts', '**/*.e2e-spec.ts', 'test/**/*.ts'],
    rules: {
      '@typescript-eslint/unbound-method': 'off',
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      // `const { id: _id, ...fields } = dto` is how we omit a key before
      // spreading a DTO into Prisma `data` (e.g. a body `id` must never rewrite
      // the primary key). The omitted binding is intentionally unused.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { ignoreRestSiblings: true },
      ],
      "prettier/prettier": ["error", { endOfLine: "auto" }],
    },
  },
);
