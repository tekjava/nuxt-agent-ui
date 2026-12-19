import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import agentUi, { withAgentUi } from 'nuxt-agent-ui/vite'

export default defineConfig({
  plugins: [
    vue(),
    ui(withAgentUi({
      ui: {
        chatTraceLine: {
          slots: {
            suffix: 'font-mono text-xs'
          }
        }
      }
    })),
    agentUi()
  ]
})
