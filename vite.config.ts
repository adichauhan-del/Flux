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
})

