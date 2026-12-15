import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: [
      'app/**/*.{ts,tsx}',
      'lib/**/*.{ts,tsx}',
      'components/**/*.{ts,tsx}',
      'shared/**/*.{ts,tsx}',
      'prisma/**/*.ts',
      'server.ts',
    ],
    rules: {
      complexity: ['error', 10],
    },
  },
  globalIgnores(['coverage/**', '.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
])

export default eslintConfig
