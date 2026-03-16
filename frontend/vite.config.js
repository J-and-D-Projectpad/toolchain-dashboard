// Datei: frontend/vite.config.js

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
    plugins: [vue()],
    base: '/Dashboard/',
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    server: {
        port: 5173,
        open: true
    },
    build: {
        outDir: 'dist',
        target: 'esnext',
        assetsDir: 'assets',
        rollupOptions: {
            output: {
                entryFileNames: 'assets/index.js',
                chunkFileNames: 'assets/index.js',
                assetFileNames: 'assets/index.[ext]'
            }
        }
    }
})