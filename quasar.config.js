// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file

import { defineConfig } from '#q-app/wrappers'

export default defineConfig((/* ctx */) => {
  return {
    boot: ['pinia'],

    css: ['app.scss'],

    extras: ['roboto-font', 'material-icons'],

    build: {
      target: {
        browser: ['es2022', 'firefox115', 'chrome115', 'safari14'],
        node: 'node20',
      },

      vueRouterMode: 'hash',

      env: {
        VITE_COUCHDB_URL: process.env.VITE_COUCHDB_URL || '/couchdb',
        VITE_COUCHDB_DB: process.env.VITE_COUCHDB_DB || 'fpi-imagenes',
        VITE_COUCHDB_USER: process.env.VITE_COUCHDB_USER || '',
        VITE_COUCHDB_PASS: process.env.VITE_COUCHDB_PASS || '',
      },

      vitePlugins: [],
    },

    devServer: {
      open: false,
      proxy: {
        '/couchdb': {
          target: process.env.VITE_COUCHDB_PROXY_TARGET || 'http://127.0.0.1:5984',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/couchdb/, ''),
        },
      },
    },

    framework: {
      config: {
        notify: {
          position: 'top',
          timeout: 2200,
        },
      },
      plugins: ['Notify'],
    },

    animations: [],
  }
})
