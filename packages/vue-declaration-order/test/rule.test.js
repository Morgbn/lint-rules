import { testRule } from '../../../shared/test.js'

await testRule({
  valid: ['const props = defineProps<{ a: string }>()\n\nconst n = ref(0)\n\nfunction go () {}'],
  invalid: [{
    code: 'function b () {}\nfunction a () {}\n// keep\nconst n = ref(0)\nconst props = defineProps<{ a: string }>()',
    output: 'const props = defineProps<{ a: string }>()\n\n// keep\nconst n = ref(0)\n\nfunction a () {}\nfunction b () {}',
    errors: 1
  }]
})
