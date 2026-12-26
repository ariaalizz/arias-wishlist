import { defineConfig, type Plugin } from 'vite'
import preact from '@preact/preset-vite'

// onnxruntime ships a 24mb wasm that vite copies into dist, but @imgly/background-removal
// fetches its own copy from its cdn at runtime. dropping it keeps the deploy small and
// under the 25mb-per-file pages limit.
const dropOrtWasm: Plugin = {
  name: 'drop-ort-wasm',
  generateBundle(_, bundle) {
    for (const file of Object.keys(bundle)) if (file.endsWith('.wasm')) delete bundle[file]
  },
}

export default defineConfig({
  plugins: [preact(), dropOrtWasm],
  server: {
    proxy: { '/api': 'http://localhost:8788' },
  },
  build: { target: 'es2022' },
})
