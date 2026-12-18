/**
 * The brand-colored part of each carousel illustration (public/doodles/carousel).
 *
 * Every illustration has one accent color baked into the file (the rest is neutral grey/skin).
 * That accent is swapped for the color of the slide's theme (the tenant's color or its secondary one):
 *
 * - from: the exact hex written in the SVG;
 * - darken: how much darker than the slide's main color the accent is. The numbers keep the
 *   relation the original colors had to the slide background (red #dc2626 → #b91c1c = 16%).
 */
export const DOODLE_ACCENTS = {
  // Originally red (slides in the tenant's own color)
  '/doodles/carousel/on-the-way.svg': [{ from: '#b91c1c', darken: 16 }],
  '/doodles/carousel/at-the-office.svg': [{ from: '#b91c1c', darken: 16 }],
  '/doodles/carousel/news-red.svg': [{ from: '#8e0000', darken: 35 }],
  '/doodles/carousel/ReadingDoodle.svg': [{ from: '#7f1d1d', darken: 42 }],

  // Originally teal, amber and purple (slides in the tenant's secondary color)
  '/doodles/carousel/certification.svg': [{ from: '#0f766e', darken: 20 }],
  '/doodles/carousel/online-consulting.svg': [{ from: '#0f766e', darken: 20 }],
  '/doodles/carousel/coding-workshop.svg': [{ from: '#d97706', darken: 20 }],
  '/doodles/carousel/business-solution.svg': [{ from: '#d97706', darken: 20 }],
  '/doodles/carousel/online-consulting-purple.svg': [{ from: '#4d187b', darken: 50 }],
  '/doodles/carousel/profile-purple.svg': [{ from: '#4d187b', darken: 50 }],
}
