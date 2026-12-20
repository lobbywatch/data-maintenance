import css from "@eslint/css";
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  {
    ignores: ["**/dist/**"],
  },
  {
    files: ["**/*.{js,ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  {
    language: "css/css",
    files: ["**/*.css"],
    extends: [css.configs.recommended],
  },
  {
    files: ["**/ui/*.js"],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.browser },
  },
]);
