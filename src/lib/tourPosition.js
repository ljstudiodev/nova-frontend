/**
 * Onde colocar o balão do tutorial em relação ao elemento destacado.
 *
 * Sem elemento (`rect` nulo) o balão fica no centro da tela. Com elemento, ele
 * vai abaixo (ou acima, se não couber embaixo), centralizado no elemento e
 * sempre dentro da janela. Se não couber nem acima nem abaixo, encosta na
 * parte de baixo da janela.
 *
 * @param {Object}      args
 * @param {?Object}     args.rect       { top, left, width, height } do elemento, em px da janela.
 * @param {Object}      args.popover    { width, height } do balão.
 * @param {Object}      args.viewport   { width, height } da janela.
 * @param {string}      [args.placement='bottom']  Lado preferido: 'bottom' ou 'top'.
 * @param {number}      [args.gap=14]      Distância entre o elemento e o balão.
 * @param {number}      [args.margin=12]   Distância mínima das bordas da janela.
 * @returns {{ top: number, left: number, side: string }}
 */
export function computePopoverPosition({
  rect,
  popover,
  viewport,
  placement = 'bottom',
  gap = 14,
  margin = 12,
}) {
  const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max))

  if (!rect) {
    return {
      top: Math.round((viewport.height - popover.height) / 2),
      left: Math.round((viewport.width - popover.width) / 2),
      side: 'center',
    }
  }

  const bottom = rect.top + rect.height
  const fitsBelow = bottom + gap + popover.height <= viewport.height - margin
  const fitsAbove = rect.top - gap - popover.height >= margin

  let side = placement === 'top' ? 'top' : 'bottom'
  if (side === 'bottom' && !fitsBelow && fitsAbove) side = 'top'
  else if (side === 'top' && !fitsAbove && fitsBelow) side = 'bottom'

  const rawTop = side === 'top' ? rect.top - gap - popover.height : bottom + gap
  const rawLeft = rect.left + rect.width / 2 - popover.width / 2

  return {
    top: Math.round(clamp(rawTop, margin, viewport.height - popover.height - margin)),
    left: Math.round(clamp(rawLeft, margin, viewport.width - popover.width - margin)),
    side,
  }
}
