import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// One project per test layer (STP 1.1). Folders under tests/ match the project names.
export default defineConfig({
  test: {
    passWithNoTests: true,
    projects: [
      { test: { name: 'unit', environment: 'node', include: ['tests/unit/**/*.test.ts'] } },
      {
        plugins: [react()],
        test: { name: 'components', environment: 'jsdom', include: ['tests/components/**/*.test.{ts,tsx}'] },
      },
      {
        test: {
          name: 'build',
          environment: 'node',
          include: ['tests/build/**/*.test.ts'],
          globalSetup: ['tests/build/served/setup.ts'],
          hookTimeout: 120_000,
        },
      },
      {
        test: {
          name: 'deploy',
          environment: 'node',
          include: ['tests/deploy/**/*.test.ts'],
          exclude: ['tests/deploy/image/**'],
        },
      },
      {
        test: {
          name: 'image',
          environment: 'node',
          include: ['tests/deploy/image/**/*.test.ts'],
          globalSetup: ['tests/deploy/image/setup.ts'],
          testTimeout: 120_000,
          hookTimeout: 900_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
