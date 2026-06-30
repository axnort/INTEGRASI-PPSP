import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
import prefixSelector from 'postcss-prefix-selector'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const useLocalProxy = env.VITE_USE_LOCAL_PROXY === 'true'
  const backendTarget = env.VITE_BACKEND_URL || env.BACKEND_URL || 'http://127.0.0.1:8000'

  return {
    plugins: [
      tailwindcss(),
      react()
    ],
    css: {
      postcss: {
        plugins: [
          prefixSelector({
            prefix: '.sarpras-scope',
            includeFiles: [/[\\/]assets[\\/]sarpras[\\/]/],
          }),
        ],
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    hmr: {
      host: 'sims.smkbopkri2yogya.sch.id'
    },
    envPrefix: ['VITE_', 'API_URL', 'STORAGE_URL'],
    server: {
      allowedHosts: ['localhost', '127.0.0.1', 'sims.test', '*.sims.test', 'sims.smkbopkri2yogya.sch.id', 'www.sims.smkbopkri2yogya.sch.id', '*.sims.smkbopkri2yogya.sch.id'],

      ...(useLocalProxy && {
        proxy: {
          '/api': {
            target: backendTarget,
            changeOrigin: true,
          },
          '/storage': {
            target: backendTarget,
            changeOrigin: true,
          },
        }
      })
    }
  }
})
