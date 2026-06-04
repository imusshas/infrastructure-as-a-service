import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import { FlatCompat } from '@eslint/eslintrc'
import checkFilePlugin from 'eslint-plugin-check-file'

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
})

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  ...compat.extends(
    'plugin:import/errors',
    'plugin:import/warnings',
    'plugin:import/typescript',
    'plugin:prettier/recommended',
  ),

  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'node_modules/**',
    'migrations/**/*',
    'next.config.ts',
  ]),

  // 1. The Strict Codebase Rules
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    settings: {
      react: { version: 'detect' },
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: './tsconfig.json',
        },
      },
      tailwindcss: { config: './tailwind.config.ts' },
    },
    // Required for strict type-checking rules like strict-boolean-expressions
    languageOptions: {
      parserOptions: {
        project: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      eqeqeq: ['error', 'always'],
      curly: ['error', 'all'],
      'no-console': 'error',
      'prefer-template': 'error',
      'prefer-const': 'error',

      // TypeScript
      '@typescript-eslint/strict-boolean-expressions': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/explicit-function-return-type': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-empty-function': 'error',
      '@typescript-eslint/no-explicit-any': 'error',

      // Variables
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],

      // React & Imports
      'import/no-default-export': 'error',
      'react/function-component-definition': [
        'error',
        { namedComponents: 'arrow-function' },
      ],
      'import/no-cycle': 'error',
      'import/default': 'off',
      'import/no-named-as-default-member': 'off',
      'import/no-named-as-default': 'off',
      'react/prop-types': 'off',
      'react/react-in-jsx-scope': 'off',
      'jsx-a11y/anchor-is-valid': 'error',

      // Styling & Misc
      '@next/next/no-img-element': 'error',
      'tailwindcss/no-custom-classname': 'off',
      'prettier/prettier': ['error', {}, { usePrettierrc: true }],
      'import/order': [
        // Automatically organizes imports at the top of the file in a clean, consistent order.
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'index',
            'object',
          ],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import/no-restricted-paths': [
        // Rule to block specific folders from importing from others.
        'error',
        {
          basePath: import.meta.dirname,
          zones: [
            // 1. "Actions, DAL, and Schema are NOT allowed to import Components"
            {
              target: ['./src/actions', './src/dal', './src/schema'],
              from: ['./src/components'],
              message:
                'Components can only be imported by the Next.js App router (src/app).',
            },

            // 2. "Components are NOT allowed to import App"
            {
              target: ['./src/components'],
              from: ['./src/app'],
              message: 'UI Components should not import Next.js route logic.',
            },

            // 3. "DAL and Schema are NOT allowed to import Actions"
            {
              target: ['./src/dal', './src/schema'],
              from: ['./src/actions'],
              message:
                'Data and Schema layers cannot depend on Business Logic.',
            },
          ],
        },
      ],
    },
  },

  // React Return Type Exception

  {
    files: ['**/*.tsx', '**/*.jsx'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
    },
  },

  // 3 The Next.js Exception Block
  {
    files: [
      'src/app/**/page.tsx',
      'src/app/**/layout.tsx',
      'src/app/**/loading.tsx',
      'src/app/**/error.tsx',
      'src/app/**/not-found.tsx',
      'jest.config.ts',
      'tailwind.config.ts',
    ],
    rules: {
      'import/no-default-export': 'off',
    },
  },

  {
    files: ['src/components/ui/fields/image-input.tsx'],
    rules: {
      '@next/next/no-img-element': 'off',
    },
  },

  //  File & Folder Naming Strictness
  {
    files: ['src/**/*'],
    plugins: {
      'check-file': checkFilePlugin,
    },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        { '**/*.{ts,tsx,js,cjs,mjs,jsx}': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': [
        'error',
        {
          '!(src/app)/**/*': 'KEBAB_CASE',
          '!(**/__tests__)/**/*': 'KEBAB_CASE',
        },
      ],
    },
  },
])

export default eslintConfig
