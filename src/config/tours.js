/**
 * Roteiros do tutorial guiado, por grupo de role (ver `groupForRole`).
 *
 * Passos do menu fixo do topo usam `scroll: 'top'`: a página volta ao início ao entrar neles.
 * Cada passo aponta, por seletor `[data-tour="..."]`, para o elemento que será
 * destacado. Um passo sem `target` é uma tela de texto, no centro. Se o
 * elemento não estiver visível (ex.: menu do topo no celular), o passo cai
 * para o centro, sem destaque. Os textos ficam em `tour.<grupo>.<id>` no i18n.
 */
const step = (group, id, target = null, scroll = null) => ({
  id,
  target: target ? `[data-tour="${target}"]` : null,
  scroll,
  titleKey: `tour.${group}.${id}.title`,
  descriptionKey: `tour.${group}.${id}.description`,
})

export const TOURS = {
  student: [
    step('student', 'welcome'),
    step('student', 'trails', 'trails', 'top'),
    step('student', 'my_courses', 'my-courses', 'top'),
    step('student', 'news', 'news', 'top'),
    step('student', 'trainings', 'trainings', 'top'),
    step('student', 'courses', 'courses', 'top'),
    step('student', 'current_courses', 'current-courses'),
    step('student', 'related_courses', 'related-courses'),
    step('student', 'done'),
  ],
}
