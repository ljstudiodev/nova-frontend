import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function valueUpdater(updaterOrValue, ref) {
  ref.value =
    typeof updaterOrValue === "function"
      ? updaterOrValue(ref.value)
      : updaterOrValue;
}

/**
 * Returns the initials for a given name (first + last letter of each word pair).
 * e.g. "João Silva" → "JS", "Anthropic" → "A"
 */
export function getInitials(name) {
  if (!name) return '?'
  const words = name.split(' ')
  if (words.length === 1) return words[0].charAt(0).toUpperCase()
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase()
}

/**
 * Formats an ISO date string as a pt-BR locale date.
 * e.g. "2024-03-15" → "15/03/2024"
 */
export function formatDate(dateStr) {
  if (!dateStr) return ''
  const normalized = typeof dateStr === 'string' ? dateStr.replace(' ', 'T') : dateStr
  const d = new Date(normalized)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('pt-BR')
}

/**
 * Formats a number as a pt-BR currency value (without the R$ prefix).
 * e.g. 1234.5 → "1.234,50"
 */
export function formatPrice(price) {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price)
}

/**
 * Returns the Tailwind CSS classes for a course enrollment status badge.
 * Valid statuses: 'in-progress' | 'completed' | 'saved'
 */
export function getStatusClass(status) {
  const classes = {
    'in-progress': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    saved: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400',
  }
  return classes[status] || classes.saved
}

const _CARD_COLORS = [
  '#3b82f6',
  '#8b5cf6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
  '#6366f1',
]

/**
 * Returns a background color for a wishlist course card.
 * Uses `dominant_color` when available; otherwise derives a stable color
 * from the course name via a djb2 hash.
 */
export function getCardColor(item) {
  if (item.course?.training?.entity?.dominant_color) {
    return item.course.training.entity.dominant_color
  }
  const name = item.course?.name || ''
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return _CARD_COLORS[Math.abs(hash) % _CARD_COLORS.length]
}
