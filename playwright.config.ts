import { defineConfig } from '@playwright/test'

export default defineConfig({ testMatch: '**/*.spec.ts', workers: 1 })
