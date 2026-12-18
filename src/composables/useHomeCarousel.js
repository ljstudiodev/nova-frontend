import { computed } from 'vue'

/**
 * Every slide of the home carousel, with the screen it opens. A slide is only
 * ever shown to a role that can open its destination. The background colour is
 * not part of the slide: it comes from its position in the group (see THEMES).
 */
const SLIDE_DEFS = {
  explore: {
    to: { name: 'courses-catalog' },
    doodle: '/doodles/carousel/on-the-way.svg',
    doodleSize: '2xl',
    doodleOffset: 'translate(80px, 250px)',
  },
  // "Aprenda com especialistas": keeps its original copy, now sending the user to the courses
  specialists: {
    to: { name: 'courses-catalog' },
    doodle: '/doodles/carousel/at-the-office.svg',
    doodleSize: '2xl',
    doodleOffset: 'translate(80px, 260px)',
  },
  certificates: {
    to: { name: 'my-certificates' },
    doodle: '/doodles/carousel/certification.svg',
    doodleSize: '2xl',
    doodleWidth: '850px',
    doodleOffset: 'translate(100px, 240px)',
  },
  news: {
    to: { name: 'news' },
    doodle: '/doodles/carousel/online-consulting.svg',
    doodleSize: '4xl',
    doodleWidth: '850px',
    doodleOffset: 'translate(80px, 250px)',
  },
  'trainer-students': {
    to: { name: 'trainer-students' },
    doodle: '/doodles/carousel/coding-workshop.svg',
    doodleSize: '3xl',
    doodleOffset: 'translate(80px, 350px)',
  },
  'manage-courses': {
    to: { name: 'admin-courses' },
    doodle: '/doodles/carousel/business-solution.svg',
    doodleSize: '4xl',
    doodleOffset: 'translate(250px, 200px)',
  },
  results: {
    to: { name: 'admin-dashboard' },
    doodle: '/doodles/carousel/at-the-office.svg',
    doodleSize: '2xl',
    doodleOffset: 'translate(80px, 260px)',
  },
  'management-dashboard': {
    to: { name: 'admin-dashboard' },
    doodle: '/doodles/carousel/online-consulting-purple.svg',
    doodleSize: '4xl',
    doodleWidth: '850px',
    doodleOffset: 'translate(70px, 270px)',
  },
  profile: {
    to: { name: 'profile' },
    doodle: '/doodles/carousel/profile-purple.svg',
    doodleSize: '3xl',
    doodleWidth: '850px',
    doodleOffset: 'translate(150px, 350px)',
  },
}

/**
 * Which slides each group of roles sees, in display order — 4 per group.
 *
 * Pattern: positions 1 and 3 are generic and take the tenant's colour; positions 2 and 4 are
 * specific to what that role does and take the tenant's secondary colour.
 */
export const SLIDES_BY_GROUP = {
  student: ['explore', 'certificates', 'specialists', 'news'],
  trainer: ['explore', 'trainer-students', 'results', 'manage-courses'],
  management: ['specialists', 'management-dashboard', 'news', 'profile'],
}

/**
 * Slides that look different in one group than the default in SLIDE_DEFS.
 * Only the listed fields change; the rest comes from the slide itself.
 */
const SLIDE_OVERRIDES_BY_GROUP = {
  management: {
    news: {
      doodle: '/doodles/carousel/news-red.svg',
      doodleSize: '2xl',
      doodleOffset: 'translate(20px, 250px)',
    },
  },
}

/**
 * Colour theme of a slide by its position: the tenant's colour on the 1st and 3rd, the
 * tenant's secondary colour on the 2nd and 4th (see slideGradients in useTenantColors).
 */
export const themeFor = (index) => (index % 2 === 0 ? 'brand' : 'secondary')

const GROUP_BY_ROLE = {
  trainer: 'trainer',
  director: 'management',
  manager: 'management',
  admin: 'management',
  developer: 'management',
}

/** Group for a role name (case-insensitive); anything unknown is a student. */
export const groupForRole = (role) => GROUP_BY_ROLE[String(role ?? '').toLowerCase()] ?? 'student'

/**
 * useHomeCarousel — the home carousel for the logged-in role: always 4 slides,
 * each one opening a screen that role can access.
 *
 * @param {Object}   deps
 * @param {Object}   deps.authStore  Needs `role` (lower-case role name or null).
 * @param {Object}   deps.router     Vue Router instance.
 * @param {Function} deps.t          vue-i18n translate function.
 */
export function useHomeCarousel({ authStore, router, t }) {
  const group = computed(() => groupForRole(authStore.role))

  const slides = computed(() =>
    SLIDES_BY_GROUP[group.value].map((id, index) => ({
      id,
      theme: themeFor(index),
      title: t(`home.carousel.${id}.title`),
      description: t(`home.carousel.${id}.description`),
      buttonText: t(`home.carousel.${id}.button`),
      layout: 'left-bottom',
      ...SLIDE_DEFS[id],
      ...SLIDE_OVERRIDES_BY_GROUP[group.value]?.[id],
    })),
  )

  /** Opens the screen of the clicked slide. */
  const openSlide = (slide) => {
    if (slide?.to) router.push(slide.to)
  }

  return { group, slides, openSlide }
}

export const SLIDE_IDS = Object.keys(SLIDE_DEFS)
