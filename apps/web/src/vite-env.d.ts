/**
 * Typed environment for `import.meta.env`. Declaring the keys here keeps
 * `import.meta.env.VITE_*` dot-access type-safe, so `noPropertyAccessFromIndexSignature`
 * can stay enabled.
 */
interface ImportMetaEnv {
  readonly VITE_BASE_URL: string;
}
