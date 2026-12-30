// 配置瀏覽器端的 hydration 入口、分包與建置輸出。
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import * as vueCompiler from '@vue/compiler-sfc'

const root = path.dirname(fileURLToPath(import.meta.url))

// 建置全站 hydration bundle，輸出到 public/js/ 供 ASSETS 提供
export default defineConfig({
  root,
  publicDir: false,
  resolve: {
    alias: {
      '#routes-runtime': path.resolve(root, 'src/router/routes.server.ts'),
    },
  },
  // 對齊 vite.config.ts 的 vue-i18n feature flag（JIT、非 legacy）
  define: {
    __VUE_I18N_FULL_INSTALL__: true,
    __VUE_I18N_LEGACY_API__: false,
    __INTLIFY_JIT_COMPILATION__: true,
    __INTLIFY_DROP_MESSAGE_COMPILER__: false,
    __INTLIFY_PROD_DEVTOOLS__: false,
  },
  plugins: [vue({ compiler: vueCompiler })],
  build: {
    outDir: 'public',
    emptyOutDir: false,
    cssCodeSplit: false,
    rollupOptions: {
      input: path.resolve(root, 'src/client/app-entry.ts'),
      output: {
        format: 'es',
        // SSR 和分包必須使用同一個 URL；版本放在檔名，不加在入口的查詢字串。
        entryFileNames: `js/app-${process.env['VITE_BUILD_ID']}.js`,
        assetFileNames: assetInfo => (assetInfo.names?.some(name => name.endsWith('.css')) ? 'js/app.css' : 'assets/[name][extname]'),
      },
    },
  },
})
