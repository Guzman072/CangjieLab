import { defineConfig } from 'vite'
const api = { '/api': 'http://127.0.0.1:8787' }
export default defineConfig({
  server: { proxy: api },
  preview: { proxy: api },
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'cangjie-data', test: /[/\\]data[/\\](?:dictionary|common)\.json$/ },
            { name: 'react', test: /[/\\]node_modules[/\\](?:react|react-dom|scheduler)[/\\]/ },
          ],
        },
      },
    },
  },
})
