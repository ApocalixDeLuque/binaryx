/* eslint-env node */
module.exports = {
  semi: true,
  singleQuote: false,
  trailingComma: "all",
  printWidth: 100,
  tabWidth: 2,
  endOfLine: "lf",
  overrides: [
    {
      // Match the locally generated shadcn primitives.
      files: "apps/web/src/components/ui/*.tsx",
      options: { semi: false, printWidth: 80, trailingComma: "es5" },
    },
  ],
};
