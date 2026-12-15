import { defineConfig } from 'vite'
export default defineConfig(({ mode }) => ({
  base: './',
  esbuild: { jsx: 'automatic' },
  ...(mode === 'mobile'
    ? {
        root: 'web',
        publicDir: false,
        build: { outDir: '../web-dist', emptyOutDir: true },
      }
    : {
        build: { rollupOptions: { input: ['index.html', 'practice.html'] } },
      }),
}))
