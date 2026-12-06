import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Server-only modules (configuration, logging, storage) must never reach a
    // browser bundle. Only API route handlers and other lib/server modules may import them.
    files: ["components/**/*.{ts,tsx}", "app/**/*.tsx", "lib/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{ group: ["**/lib/server/*", "@/lib/server/*", "./server/*"], message: "lib/server is server-only; import it only from app/api route handlers." }],
      }],
    },
  },
  {
    ignores: [".next/**", "node_modules/**", "next-env.d.ts", "components/liquid-glass/**"],
  },
];

export default eslintConfig;
