// @ts-check
import { createConfigForNuxt } from '@nuxt/eslint-config/flat'

export default createConfigForNuxt({
  features: {
    tooling: true,
    stylistic: {
      commaDangle: 'never',
      braceStyle: '1tbs'
    }
  },
  dirs: {
    src: [
      './playground',
      './playground-vue'
    ]
  }
}).overrideRules({
  'import/first': 'off',
  'import/order': 'off',
  'vue/multi-word-component-names': 'off',
  'vue/max-attributes-per-line': ['error', { singleline: 5 }],
  '@typescript-eslint/no-empty-object-type': 'off',
  '@typescript-eslint/no-explicit-any': 'off'
}).append({
  // Line bodies use `whitespace-pre-wrap`, so demo text must sit on the tag line
  files: ['playground/**/*.vue', 'playground-vue/**/*.vue'],
  rules: {
    'vue/singleline-html-element-content-newline': 'off'
  }
})
