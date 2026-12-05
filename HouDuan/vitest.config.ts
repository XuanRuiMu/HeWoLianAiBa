import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    fileParallelism: false,
    pool: 'threads',
    testTimeout: 15000,
    setupFiles: ['./src/test-setup.ts'],
    env: { GONG_GONG_MO_XING_MU_LU: 'off' },
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      ...(process.env.HOUDUAN_CI_SKIP_LOCAL_ASSETS === '1'
        ? [
            'src/services/__tests__/表情包库.test.ts',
            'src/services/__tests__/表情包端到端取图.test.ts',
            'src/services/__tests__/FP31表情包候选收敛.test.ts',
            'src/services/__tests__/FP03复盘聊天分析重构.test.ts',
          ]
        : []),
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'html', 'lcov'],
      reportsDirectory: './coverage',
      thresholds: {
        lines: 76,
        functions: 84,
        branches: 61,
        statements: 74,
      },
      exclude: [
        'node_modules/',
        'src/**/*.d.ts',
        'src/server.ts',
        'coverage/',
        'dist/',
      ],
    },
  },
})
