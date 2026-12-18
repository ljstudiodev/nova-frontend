import { computed, inject, provide } from 'vue'

/**
 * Shared look of form fields. A surface (e.g. ModalBody) calls
 * `provideFormFieldStyle()` and every FormInput / FormSelect / FormMultiSelect
 * inside it picks the style up without per-field props. A field can still
 * override it with its own `floating` / `flat` prop.
 */
export const FORM_FIELD_STYLE = Symbol('formFieldStyle')

const DEFAULT_STYLE = { floating: false, flat: false }

/** Called by the surface: applies `style` to every field rendered below it. */
export function provideFormFieldStyle(style = { floating: true, flat: true }) {
  provide(FORM_FIELD_STYLE, { ...DEFAULT_STYLE, ...style })
}

/**
 * Called by a field: resolves `isFloating` / `isFlat` from its own props
 * (when explicitly set) or from the surface it is rendered in.
 *
 * @param {{ floating?: boolean, flat?: boolean }} props
 */
export function useFormFieldStyle(props) {
  const surface = inject(FORM_FIELD_STYLE, DEFAULT_STYLE)
  const isFloating = computed(() => props.floating ?? surface.floating)
  const isFlat = computed(() => props.flat ?? surface.flat)
  return { isFloating, isFlat }
}
