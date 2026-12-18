<script>
import { h } from 'vue'

/**
 * InlineField — displays a labelled field in read, editing, or just-saved state.
 *
 * Slots:
 *   default — the active input rendered inside the edit-mode wrapper.
 *
 * Events:
 *   edit   — user clicked the pencil icon (enter edit mode).
 *   save   — user clicked the confirm (✓) button.
 *   cancel — user clicked the cancel (✗) button.
 */
export default {
  name: 'InlineField',

  props: {
    label:     { type: String,  default: '' },
    value:     { type: String,  default: '' },
    isEditing: { type: Boolean, default: false },
    isSaving:  { type: Boolean, default: false },
    justSaved: { type: Boolean, default: false },
    error:     { type: String,  default: '' },
    required:  { type: Boolean, default: false },
  },

  emits: ['edit', 'save', 'cancel'],

  setup(props, { emit, slots }) {
    return () => {
      // ── shared label ──────────────────────────────────────────────────────
      const labelEl = h(
        'label',
        { class: 'block text-sm font-medium text-zinc-700 dark:text-zinc-200 mb-2' },
        [
          props.label,
          props.required
            ? h('span', { class: 'text-red-600 dark:text-red-400 ml-1' }, '*')
            : null,
        ],
      )

      // ── read mode ─────────────────────────────────────────────────────────
      const readMode = h('div', {}, [
        labelEl,
        h('div', { class: 'relative' }, [
          h('input', {
            type: 'text',
            value: props.value || '',
            disabled: true,
            class: 'w-full px-4 py-2.5 pr-10 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-500 rounded-lg text-zinc-900 dark:text-zinc-50 cursor-default select-none',
          }),
          h(
            'button',
            {
              type: 'button',
              onClick: () => emit('edit'),
              class: 'absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors',
              title: 'Editar',
            },
            [
              h(
                'svg',
                { class: 'w-4 h-4', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
                [
                  h('path', {
                    'stroke-linecap': 'round',
                    'stroke-linejoin': 'round',
                    'stroke-width': '2',
                    d: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
                  }),
                ],
              ),
            ],
          ),
        ]),
      ])

      // ── just-saved mode ───────────────────────────────────────────────────
      const savedMode = h('div', {}, [
        labelEl,
        h('div', { class: 'relative' }, [
          h('input', {
            type: 'text',
            value: props.value || '',
            disabled: true,
            class: 'w-full px-4 py-2.5 pr-10 bg-green-50 dark:bg-green-900/30 border border-green-400 dark:border-green-600 rounded-lg text-zinc-900 dark:text-zinc-50 cursor-default transition-colors',
          }),
          h(
            'div',
            { class: 'absolute inset-y-0 right-0 flex items-center px-3 text-green-500 animate-scale-in' },
            [
              h(
                'svg',
                { class: 'w-4 h-4', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
                [
                  h('path', {
                    'stroke-linecap': 'round',
                    'stroke-linejoin': 'round',
                    'stroke-width': '2.5',
                    d: 'M5 13l4 4L19 7',
                  }),
                ],
              ),
            ],
          ),
        ]),
      ])

      // ── edit mode ─────────────────────────────────────────────────────────
      const actionButtons = props.isSaving
        ? h('div', { class: 'absolute inset-y-0 right-0 flex items-center px-3' }, [
            h(
              'svg',
              { class: 'w-4 h-4 text-zinc-400 animate-spin', fill: 'none', viewBox: '0 0 24 24' },
              [
                h('circle', {
                  class: 'opacity-25',
                  cx: '12', cy: '12', r: '10',
                  stroke: 'currentColor',
                  'stroke-width': '4',
                }),
                h('path', {
                  class: 'opacity-75',
                  fill: 'currentColor',
                  d: 'M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z',
                }),
              ],
            ),
          ])
        : h('div', { class: 'absolute inset-y-0 right-0 flex items-center gap-0.5 px-2' }, [
            h(
              'button',
              {
                type: 'button',
                onClick: () => emit('save'),
                class: 'confirm-btn p-1 rounded text-white transition-all',
                title: 'Salvar',
              },
              [
                h(
                  'svg',
                  { class: 'w-4 h-4', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
                  [
                    h('path', {
                      'stroke-linecap': 'round',
                      'stroke-linejoin': 'round',
                      'stroke-width': '2.5',
                      d: 'M5 13l4 4L19 7',
                    }),
                  ],
                ),
              ],
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => emit('cancel'),
                class: 'p-1 rounded text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-600 transition-all',
                title: 'Cancelar',
              },
              [
                h(
                  'svg',
                  { class: 'w-4 h-4', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
                  [
                    h('path', {
                      'stroke-linecap': 'round',
                      'stroke-linejoin': 'round',
                      'stroke-width': '2',
                      d: 'M6 18L18 6M6 6l12 12',
                    }),
                  ],
                ),
              ],
            ),
          ])

      const editMode = h('div', {}, [
        labelEl,
        h('div', { class: 'relative' }, [
          slots.default?.(),
          actionButtons,
          props.error
            ? h(
                'p',
                { class: 'mt-1.5 text-sm text-red-600 dark:text-red-400 flex items-center gap-1' },
                props.error,
              )
            : null,
        ]),
      ])

      if (props.justSaved) return savedMode
      return props.isEditing ? editMode : readMode
    }
  },
}
</script>
