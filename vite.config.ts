import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

function expressPlugin(): Plugin {
  return {
    name: 'express-api-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.startsWith('/api')) {
          try {
            const { app } = await import('./server/index.ts')
            ;(app as any)(req, res, next)
          } catch (err) {
            console.error('API middleware error:', err)
            next(err)
          }
        } else {
          next()
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [expressPlugin(), react(), tailwindcss()],
  server: {
    // Binds to all network interfaces so teammates, WSL2, Docker, and LAN can connect
    host: process.env.HOST ?? '0.0.0.0',
    port: Number(process.env.VITE_PORT || process.env.PORT) || 5173,
    strictPort: false,
    cors: true,
    allowedHosts: true,
  },
  preview: {
    host: process.env.HOST ?? '0.0.0.0',
    port: Number(process.env.VITE_PORT || process.env.PORT) || 5173,
  },
})

