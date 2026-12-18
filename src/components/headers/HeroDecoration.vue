<template>
  <div class="hero-decoration" aria-hidden="true" data-testid="hero-decoration">
    <div class="hero-decoration__mesh" data-testid="hero-decoration-mesh"></div>
    <svg
      class="hero-decoration__layer"
      viewBox="0 0 1600 420"
      preserveAspectRatio="xMidYMid slice"
      data-testid="hero-decoration-shapes"
    >
      <circle class="shape-light" cx="1420" cy="90" r="280" />
      <circle class="shape-dark" cx="1180" cy="430" r="210" />
      <circle class="shape-ring" cx="130" cy="80" r="58" />
      <circle class="shape-ring" cx="1000" cy="60" r="26" />
    </svg>
    <svg
    v-if="icons"
    class="hero-decoration__layer"
    :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
    preserveAspectRatio="xMidYMid slice"
  >
    <g
      v-for="item in items"
      :key="item.name"
      class="hero-decoration__icon"
      :class="{ 'hidden sm:block': item.desktopOnly }"
      :transform="`rotate(${item.rotate} ${item.x} ${item.y})`"
      :data-x="item.x"
      :data-y="item.y"
      :data-size="item.size"
      :style="{ '--o': item.opacity }"
      data-testid="hero-decoration-icon"
    >
      <component
        :is="item.icon"
        :x="item.x - item.size / 2"
        :y="item.y - item.size / 2"
        :width="item.size"
        :height="item.size"
        :stroke-width="1.5"
      />
    </g>
    </svg>
  </div>
</template>

<script setup>
/**
 * HeroDecoration — ícones de aprendizado espalhados pelo hero, bem claros e quase
 * invisíveis, para ele não ficar vazio. Só decoração: não recebe clique e fica escondida de leitores
 * de tela.
 *
 * Posicionamento (amostragem de disco de Poisson / blue noise): os ícones são sorteados, com semente
 * fixa, num espaço virtual WIDTH x HEIGHT e cada um só é aceito se ficar a pelo menos GAP de todos os
 * já colocados, contando o raio de cada um (então nunca se tocam, nem girados). O espaço é um SVG que
 * escala por igual (slice), por isso a distância se mantém em qualquer tamanho de tela. Tamanho, giro (sempre inclinado) e
 * opacidade variam um pouco de ícone para ícone, para não parecer carimbo. No celular só metade aparece.
 */

import {
  GraduationCap,
  BookOpen,
  Play,
  Award,
  Lightbulb,
  Code,
  Trophy,
  Target,
  Rocket,
  Library,
  Brain,
  Puzzle,
  Compass,
  Sparkles,
  Medal,
  Laptop,
  Star,
  FileText,
  Globe,
  Atom,
  Calculator,
  Microscope,
  Pencil,
  Languages,
  Flag,
  Bookmark,
  Zap,
  Clock,
  ChartBar,
  Video,
  Headphones,
  Terminal,
  Database,
  Shield,
  Users,
  MessageCircle,
  Cpu,
  Palette,
} from 'lucide-vue-next'

const ICONS = [
  GraduationCap, Rocket, BookOpen, Code, Trophy, Lightbulb, Brain, Target, Play, Globe,
  Award, Laptop, Atom, Puzzle, Library, Sparkles, Terminal, Medal, Compass, Calculator,
  Star, Database, Microscope, Pencil, Zap, FileText, Cpu, Languages, Shield, Flag,
  Video, Clock, ChartBar, Headphones, Users, Bookmark, MessageCircle, Palette,
]

const WIDTH = 1600
const HEIGHT = 420
const MARGIN = 36 // distância mínima das bordas
const GAP = 6 // espaço livre mínimo entre dois ícones
const MAX_ICONS = 400
const MIN_SIZE = 24
const MAX_SIZE = 46
const MIN_TILT = 12 // nunca reto: gira de 12 a 40 graus, para um lado ou para o outro
const MAX_TILT = 40
const MAX_ATTEMPTS = 80000

// Sorteio com semente fixa (mulberry32): o mesmo resultado em toda carga.
function seeded(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// O ícone girado cabe num círculo de raio ~0,71 x tamanho / 2; usa-se 0,75 por folga.
const radiusOf = (size) => size * 0.75

function layout() {
  const random = seeded(20261204)
  const placed = []
  for (let attempt = 0; attempt < MAX_ATTEMPTS && placed.length < MAX_ICONS; attempt++) {
    const size = Math.round(MIN_SIZE + random() * (MAX_SIZE - MIN_SIZE))
    const x = Math.round(MARGIN + size / 2 + random() * (WIDTH - 2 * MARGIN - size))
    const y = Math.round(MARGIN + size / 2 + random() * (HEIGHT - 2 * MARGIN - size))
    const rotate = Math.round((random() < 0.5 ? -1 : 1) * (MIN_TILT + random() * (MAX_TILT - MIN_TILT)))
    const opacity = Math.round(50 + random() * 40) / 1000
    const free = placed.every(
      (o) => Math.hypot(o.x - x, o.y - y) >= radiusOf(o.size) + radiusOf(size) + GAP,
    )
    if (free) placed.push({ x, y, size, rotate, opacity })
  }
  return placed.map((o, index) => ({
    ...o,
    name: `icon-${index}`,
    icon: ICONS[(index * 7) % ICONS.length],
    desktopOnly: index % 2 === 1,
  }))
}

// Os ícones são opcionais (<HeroDecoration icons />); por padrão só malha e formas.
defineProps({ icons: { type: Boolean, default: false } })

const items = layout()
</script>

<style scoped>
.hero-decoration {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
}
.hero-decoration__layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
/* Malha: manchas claras e escuras sobre a cor do tenant (funciona com qualquer cor primária). */
.hero-decoration__mesh {
  position: absolute;
  inset: -20%;
  background:
    radial-gradient(circle at 12% 25%, rgba(255, 255, 255, 0.22) 0, transparent 38%),
    radial-gradient(circle at 88% 8%, rgba(255, 255, 255, 0.16) 0, transparent 34%),
    radial-gradient(circle at 70% 105%, rgba(0, 0, 0, 0.3) 0, transparent 46%),
    radial-gradient(circle at 25% 110%, rgba(0, 0, 0, 0.18) 0, transparent 40%);
  animation: hero-mesh-drift 22s ease-in-out infinite alternate;
}
@keyframes hero-mesh-drift {
  from { transform: translate3d(-2%, -1%, 0) scale(1); }
  to { transform: translate3d(2%, 1.5%, 0) scale(1.06); }
}
@media (prefers-reduced-motion: reduce) {
  .hero-decoration__mesh { animation: none; }
}
.shape-light {
  fill: #fff;
  fill-opacity: 0.07;
}
.shape-dark {
  fill: #000;
  fill-opacity: 0.08;
}
.shape-ring {
  fill: none;
  stroke: #fff;
  stroke-opacity: 0.22;
  stroke-width: 2;
}
.dark .shape-light {
  fill-opacity: 0.05;
}
.hero-decoration__icon {
  color: white;
  opacity: var(--o, 0.07);
}
.dark .hero-decoration__icon {
  opacity: calc(var(--o, 0.07) * 0.7);
}
</style>
