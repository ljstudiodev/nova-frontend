import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    // Nos testes, caminhos absolutos no template (ex.: src="/images/...") ficam como texto. O Vite tentaria
    // importá-los como arquivo e o jsdom falha com 'file:///images/...'. Fora dos testes nada muda.
    vue(process.env.VITEST ? { template: { transformAssetUrls: { includeAbsolute: false } } } : undefined),
    !process.env.VITEST && vueDevTools(),
  ].filter(Boolean),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 9052,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{js,vue}'],
      exclude: [
        // Framework / tooling
        'src/main.js',
        'src/test/**',
        'node_modules/**',
        'src/**/index.js',

        // Router — guard lógica é candidata a E2E
        'src/router/**',

        // Views — lógica vive nos composables (já testados); candidatas a E2E
        'src/views/**',

        // Lib — axios interceptors requerem mock profundo (cobertos indiretamente);
        // logger é wrapper trivial de console
        'src/lib/axios.js',
        'src/lib/logger.js',

        // Primitivas UI shadcn/Radix — thin wrappers, testadas pela biblioteca
        'src/components/ui/**',

        // Componente dev-only — lógica coberta por useDevTenantSwitcher.test.js
        'src/components/dev/**',

        // Layout shell — só RouterView, sem lógica
        'src/layouts/**',

        // Plugin abandonado (referência quebrada a tenantStore)
        'src/plugins/**',

        // Componentes sem lógica testável (markup estático ou animação visual)
        'src/components/layout/AnnouncementBar.vue',
        'src/components/layout/Footer.vue',
        'src/components/layout/Header.vue',
        'src/components/layout/Sidebar.vue',
        'src/components/common/Carousel.vue',
        'src/components/common/MegaMenu.vue',
        'src/components/common/NextLessonPreview.vue',
        'src/components/widgets/ServiceCards.vue',
        'src/components/widgets/TestimonialsSection.vue',
        'src/components/widgets/UserWelcome.vue',
        'src/components/forms/ColorPalettePicker.vue',
        'src/components/forms/ViewToggle.vue',
        'src/components/headers/**',
        'src/components/tables/TableActions.vue',
        'src/components/feedback/EmptyState.vue',
        'src/components/feedback/LoadingSpinner.vue',

        // Modais de formulário complexo — candidatos a E2E
        'src/components/modals/EntityModal.vue',
        'src/components/modals/TenantModal.vue',
        'src/components/modals/UserModal.vue',

        // Componentes integrados com router/auth/i18n — candidatos a E2E
        'src/components/common/UserDropdown.vue',
        'src/components/common/NodeAccordion.vue',

        // BaseDropdown — lógica coberta por useSelectSearch e useDropdown (já testados)
        'src/components/common/BaseDropdown.vue',

        // Forms thin — sem lógica além de tenant colors e eventos
        'src/components/forms/FormInput.vue',
        'src/components/forms/InlineField.vue',
        'src/components/forms/FilterBar.vue',
      ],

      // Metas mínimas por camada (as do CLAUDE.md), medidas em linhas. Se uma camada ficar abaixo,
      // `npm run test:coverage` falha. Suba o número quando a cobertura real subir; não baixe para passar.
      thresholds: {
        'src/composables/**': { lines: 90 },
        'src/stores/**': { lines: 85 },
        'src/services/**': { lines: 80 },
        'src/lib/**': { lines: 90 },
        'src/config/**': { lines: 90 },
        'src/components/**': { lines: 70 },
      },
    },
  },
})
