import type { OxfmtConfig } from 'oxfmt'

export default {
  // Generated files stay as Payload writes them, and the rule scripts keep their own style.
  ignorePatterns: [
    '**/payload-types.ts',
    'src/app/(payload)/admin/importMap.js',
    'src/migrations/**',
    'tsconfig.json',
    '.claude/**',
    'scripts/**',
    '.github/**',
    // The site of today, until the switch.
    'today/**',
    'public/assets/**',
    'test/**',
    'words/**',
    'letters/**',
    'planet/**',
    '*.md',
    '*.js',
    'wrangler.jsonc',
    'src/ds/site.css',
  ],
  printWidth: 100,
  semi: false,
  singleQuote: true,
  sortPackageJson: false,
  trailingComma: 'all',
} satisfies OxfmtConfig
