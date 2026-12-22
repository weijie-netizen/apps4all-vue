<script setup lang="ts">
import {
  useElementSize,
  useMouseInElement,
  usePreferredReducedMotion,
  useRafFn,
  watchDebounced
} from '@vueuse/core'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useCatalogStore } from '@/stores/catalog.store'
import { useLocaleStore } from '@/stores/locale.store'
import { CATEGORY_SLUG } from '@/types/content'
import type { RouteLocationRaw } from 'vue-router'
import type { IconName } from '@/components/base/BaseIcon.vue'
import type { CategorySlug } from '@/types/content'

/** Share of the remaining distance the spotlight covers per 60 fps frame: lower glides more slowly. */
const SPOTLIGHT_FOLLOW_RATE = 0.08
const FRAME_DURATION_MS = 1000 / 60
/** The subtitle's longest line is measured at this size, then scaled to the banner's width. */
const SUBTITLE_MEASURE_FONT_SIZE_PX = 100
/** Largest subtitle size on wide screens (the `--font-size-xl` token). */
const SUBTITLE_MAX_FONT_SIZE_PX = 22
/** Keeps rounding from pushing the fitted line a pixel past the edge. */
const SUBTITLE_FIT_SAFETY_RATIO = 0.99
/** Waits until the browser has finished measuring before resizing the subtitle. */
const SUBTITLE_FIT_DELAY_MS = 50

type HeroTileKey = 'game' | 'video' | 'wallpaper'

/** The tiles as they sit on screen from left to right; keep in sync with the `.hero-banner__tile--*` positions. */
const TILE_KEYS_LEFT_TO_RIGHT: HeroTileKey[] = ['game', 'video', 'wallpaper']

/**
 * Where a tagline rests: in view, below the cell (no tile highlighted), or off to one side, ready to
 * slide in following the cursor when its tile is highlighted next.
 */
type TaglinePlacement = 'visible' | 'below' | 'left' | 'right'

interface HeroTile {
  key: HeroTileKey
  icon: IconName
  label: string
  /** Shown in place of the title and subtitle while the tile is hovered or focused. */
  tagline: string
  location: RouteLocationRaw
}

const catalogStore = useCatalogStore()
const localeStore = useLocaleStore()

const heroBanner = useTemplateRef<HTMLElement>('heroBanner')
const heroContent = useTemplateRef<HTMLElement>('heroContent')
const subtitleMeasure = useTemplateRef<HTMLElement>('subtitleMeasure')
const { width: heroContentWidth } = useElementSize(heroContent)
// Measured live in the real font, so it follows the language and the font finishing loading.
const { width: subtitleMeasureWidth } = useElementSize(subtitleMeasure)
const {
  elementX: cursorX,
  elementY: cursorY,
  isOutside: isCursorOutside
} = useMouseInElement(heroBanner, { handleOutside: false })
const reducedMotionPreference = usePreferredReducedMotion()
const { pause: pauseSpotlightGlide, resume: resumeSpotlightGlide } = useRafFn(
  ({ delta }) => {
    if (reducedMotionPreference.value === 'reduce') {
      spotlightX.value = cursorX.value
      spotlightY.value = cursorY.value
      return
    }
    // Frame-rate independent easing: the same glide speed on 60 Hz and 144 Hz screens.
    const followRate = 1 - (1 - SPOTLIGHT_FOLLOW_RATE) ** (delta / FRAME_DURATION_MS)
    spotlightX.value += (cursorX.value - spotlightX.value) * followRate
    spotlightY.value += (cursorY.value - spotlightY.value) * followRate
  },
  { immediate: false }
)

/** The spotlight's own position, which trails the cursor so it glides instead of sticking to it. */
const spotlightX = shallowRef(0)
const spotlightY = shallowRef(0)
const highlightedTileKey = shallowRef<HeroTileKey | null>(null)

const spotlightTranslate = computed(() => ({
  translate: `${spotlightX.value}px ${spotlightY.value}px`
}))

const heroTitle = computed(() => localeStore.t('hero_main_title', 'All Apps In One App'))
/** First subtitle line, above the second in the same style. */
const heroSubtitleLead = computed(() =>
  localeStore.t('hero_subtitle_lead', 'Your World of Entertainment')
)
const heroSubtitle = computed(() =>
  localeStore.t(
    'hero_services_subtitle',
    'Games, videos and wallpapers — everything you love, all in one place.'
  )
)
/**
 * The size at which the subtitle's longest line exactly fills the banner's text width (capped on
 * wide screens). Null until both are measured, so the CSS size shows meanwhile.
 */
const subtitleFontSizePx = shallowRef<number | null>(null)
const subtitleFitStyle = computed(() =>
  subtitleFontSizePx.value === null ? undefined : { fontSize: `${subtitleFontSizePx.value}px` }
)

/*
 * Applied a moment after the measurements, never during them: resizing the subtitle changes the
 * banner's height, and doing that while the browser is still measuring made it measure again
 * ("ResizeObserver loop completed with undelivered notifications").
 */
watchDebounced(
  [heroContentWidth, subtitleMeasureWidth],
  ([contentWidth, measureWidth]) => {
    if (contentWidth === 0 || measureWidth === 0) return
    const lineWidthPerPx = measureWidth / SUBTITLE_MEASURE_FONT_SIZE_PX
    const fittedFontSizePx = Math.min(
      (contentWidth / lineWidthPerPx) * SUBTITLE_FIT_SAFETY_RATIO,
      SUBTITLE_MAX_FONT_SIZE_PX
    )
    const roundedFontSizePx = Math.round(fittedFontSizePx * 10) / 10
    if (roundedFontSizePx !== subtitleFontSizePx.value) subtitleFontSizePx.value = roundedFontSizePx
  },
  { debounce: SUBTITLE_FIT_DELAY_MS, immediate: true }
)

const heroTiles = computed<HeroTile[]>(() => [
  {
    key: 'game',
    icon: 'gamepad',
    label: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Game),
    tagline: localeStore.t('hero_games_tagline', 'Play Cool Games!'),
    location: toCategoryLocation(CATEGORY_SLUG.Game)
  },
  {
    key: 'wallpaper',
    icon: 'image',
    label: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Wallpaper),
    tagline: localeStore.t('hero_wallpapers_tagline', 'Get Beautiful Wallpapers!'),
    location: toCategoryLocation(CATEGORY_SLUG.Wallpaper)
  },
  {
    key: 'video',
    icon: 'video',
    label: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Video),
    tagline: localeStore.t('hero_videos_tagline', 'Enjoy Fun Videos!'),
    location: toCategoryLocation(CATEGORY_SLUG.Video)
  }
])

const isShowingTagline = computed(() => highlightedTileKey.value !== null)

/**
 * Taglines of tiles left of the highlighted one wait on the left, and vice versa, like a carousel:
 * moving the cursor right slides the new tagline in from the right and the old one out to the left.
 */
const taglinePlacements = computed<Record<HeroTileKey, TaglinePlacement>>(() => {
  const highlightedKey = highlightedTileKey.value
  const highlightedIndex = highlightedKey ? TILE_KEYS_LEFT_TO_RIGHT.indexOf(highlightedKey) : -1
  const placements: Record<HeroTileKey, TaglinePlacement> = {
    game: 'below',
    video: 'below',
    wallpaper: 'below'
  }
  if (highlightedKey === null) return placements
  TILE_KEYS_LEFT_TO_RIGHT.forEach((tileKey, tileIndex) => {
    if (tileIndex === highlightedIndex) placements[tileKey] = 'visible'
    else placements[tileKey] = tileIndex < highlightedIndex ? 'left' : 'right'
  })
  return placements
})

// The spotlight is invisible when the cursor enters, so it jumps there instead of gliding in from
// where it was; the glide loop only runs while the cursor is inside the banner.
watch(isCursorOutside, (isOutside) => {
  if (isOutside) {
    pauseSpotlightGlide()
    return
  }
  spotlightX.value = cursorX.value
  spotlightY.value = cursorY.value
  resumeSpotlightGlide()
})

// Taglines are a mouse and keyboard extra: a tap on a phone opens the category straight away, so
// it shouldn't flash the tagline on the way out.
function onTilePointerEnter(pointerEvent: PointerEvent, tileKey: HeroTileKey): void {
  if (pointerEvent.pointerType !== 'mouse') return
  highlightedTileKey.value = tileKey
}

function onTileFocus(focusEvent: FocusEvent, tileKey: HeroTileKey): void {
  const isKeyboardFocus =
    focusEvent.target instanceof HTMLElement && focusEvent.target.matches(':focus-visible')
  if (isKeyboardFocus) highlightedTileKey.value = tileKey
}

function toCategoryLocation(categorySlug: CategorySlug): RouteLocationRaw {
  return { name: 'category', params: { categorySlug } }
}
</script>

<template>
  <section ref="heroBanner" class="hero-banner">
    <div class="hero-banner__sky" aria-hidden="true">
      <span class="hero-banner__aurora hero-banner__aurora--green" />
      <span class="hero-banner__aurora hero-banner__aurora--teal" />
      <span class="hero-banner__aurora hero-banner__aurora--lime" />
    </div>
    <span
      class="hero-banner__spotlight"
      :class="{ 'hero-banner__spotlight--visible': !isCursorOutside }"
      :style="spotlightTranslate"
      aria-hidden="true"
    />

    <!-- The intro and the taglines share one grid cell and cross-fade, so the banner never resizes. -->
    <div ref="heroContent" class="hero-banner__content">
      <div class="hero-banner__intro" :class="{ 'hero-banner__intro--hidden': isShowingTagline }">
        <h1 class="hero-banner__title" :style="{ '--hero-text-length': heroTitle.length }">
          {{ heroTitle }}
        </h1>
        <p class="hero-banner__subtitle" :style="subtitleFitStyle">
          <span class="hero-banner__subtitle-line">{{ heroSubtitleLead }}</span>
          <span class="hero-banner__subtitle-line">{{ heroSubtitle }}</span>
        </p>
      </div>
      <!--
        Invisible copy of the subtitle at a fixed size: its width sizes the real one to fit. The
        zero-size clipping box keeps the wide copy from widening the page.
      -->
      <div class="hero-banner__subtitle-measure-box" aria-hidden="true">
        <span ref="subtitleMeasure" class="hero-banner__subtitle-measure">
          <span class="hero-banner__subtitle-line">{{ heroSubtitleLead }}</span>
          <span class="hero-banner__subtitle-line">{{ heroSubtitle }}</span>
        </span>
      </div>
      <p
        v-for="heroTile in heroTiles"
        :key="heroTile.key"
        class="hero-banner__tagline"
        :class="`hero-banner__tagline--${taglinePlacements[heroTile.key]}`"
        aria-hidden="true"
      >
        {{ heroTile.tagline }}
      </p>
    </div>

    <nav class="hero-banner__art">
      <RouterLink
        v-for="heroTile in heroTiles"
        :key="heroTile.key"
        :to="heroTile.location"
        :aria-label="heroTile.label"
        :class="['hero-banner__tile', `hero-banner__tile--${heroTile.key}`]"
        @pointerenter="onTilePointerEnter($event, heroTile.key)"
        @pointerleave="highlightedTileKey = null"
        @focus="onTileFocus($event, heroTile.key)"
        @blur="highlightedTileKey = null"
      >
        <BaseIcon :name="heroTile.icon" />
      </RouterLink>
    </nav>
  </section>
</template>

<style scoped>
/* Phones: the text alone. From md up: text left, floating category tiles right. */
.hero-banner {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-height: var(--size-hero-min-height);
  /* Narrower sides on phones leave the one-line subtitle more room. */
  padding: var(--space-6) var(--space-4);
  overflow: hidden;
  border-radius: var(--radius-xl);
  background: linear-gradient(
    135deg,
    var(--color-aurora-base-start) 0%,
    var(--color-aurora-base-end) 100%
  );
  color: var(--color-primary-contrast);
  box-shadow: var(--shadow-md);

  /* Darkens the text side so the title stays readable over the brightest glow. */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(90deg, var(--color-aurora-base-start) 0%, transparent 70%);
    opacity: 0.7;
  }

  /* Fine grain: adds texture and hides colour banding in the gradients. */
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grain)'/%3E%3C/svg%3E");
    opacity: 0.12;
    mix-blend-mode: overlay;
    pointer-events: none;
  }
}

/* Aurora: large blurred glows that drift and blend where they overlap. */
.hero-banner__sky {
  position: absolute;
  inset: 0;
  z-index: -2;
}

.hero-banner__aurora {
  position: absolute;
  border-radius: 50%;
  filter: blur(var(--space-10));
  mix-blend-mode: screen;
  opacity: 0.75;
}

.hero-banner__aurora--green {
  top: -40%;
  left: 10%;
  width: 70%;
  aspect-ratio: 1;
  background: radial-gradient(circle, var(--color-aurora-green) 0%, transparent 65%);
  animation: hero-banner-drift-green 18s ease-in-out infinite alternate;
}

.hero-banner__aurora--teal {
  top: 10%;
  right: -15%;
  width: 60%;
  aspect-ratio: 1;
  background: radial-gradient(circle, var(--color-aurora-teal) 0%, transparent 65%);
  animation: hero-banner-drift-teal 22s ease-in-out infinite alternate;
  animation-delay: -6s;
}

.hero-banner__aurora--lime {
  bottom: -55%;
  left: 35%;
  width: 55%;
  aspect-ratio: 1;
  background: radial-gradient(circle, var(--color-aurora-lime) 0%, transparent 60%);
  opacity: 0.55;
  animation: hero-banner-drift-lime 14s ease-in-out infinite alternate;
  animation-delay: -3s;
}

/*
 * Soft patch of light that glides after the cursor; above the aurora and the dark overlay, below
 * the content. A blurred circle (not a gradient) so its edge melts into the background with no
 * visible ring, and soft-light blending so it gently tints the aurora instead of painting over it.
 * Centred on the cursor by the negative margins; the script moves it with `translate`.
 */
.hero-banner__spotlight {
  position: absolute;
  top: 0;
  left: 0;
  z-index: -1;
  width: var(--size-hero-spotlight);
  height: var(--size-hero-spotlight);
  margin: calc(var(--size-hero-spotlight) / -2) 0 0 calc(var(--size-hero-spotlight) / -2);
  border-radius: 50%;
  background: var(--color-hero-spotlight);
  filter: blur(var(--size-hero-spotlight-blur));
  mix-blend-mode: soft-light;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--duration-slow) ease;
}

/* Only on devices with a real pointer, so a tap on a phone doesn't leave a glow behind. */
@media (hover: hover) {
  .hero-banner__spotlight--visible {
    opacity: 1;
  }
}

@keyframes hero-banner-drift-green {
  to {
    translate: 25% 15%;
    scale: 1.2;
  }
}

@keyframes hero-banner-drift-teal {
  to {
    translate: -30% -10%;
    scale: 0.85;
  }
}

@keyframes hero-banner-drift-lime {
  to {
    translate: -35% -20%;
    scale: 1.25;
  }
}

.hero-banner__content {
  /* Lets the tagline size itself to the space left beside the tiles. */
  container-type: inline-size;
  display: grid;
  flex: 1;
  align-items: end;
  min-width: 0;
}

.hero-banner__intro,
.hero-banner__tagline {
  grid-area: 1 / 1;
  transition:
    opacity var(--duration-slow) ease,
    translate var(--duration-slow) ease,
    filter var(--duration-slow) ease;
}

/* Title, subtitle and taglines can't be selected, so they can't be highlighted and copied. */
.hero-banner__intro,
.hero-banner__tagline {
  /* Safari before 18 only understands the prefixed property. */
  -webkit-user-select: none;
  user-select: none;
}

.hero-banner__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.hero-banner__intro--hidden {
  opacity: 0;
  translate: 0 calc(-1 * var(--space-3));
  filter: blur(4px);
}

/*
 * Hidden until its tile is hovered, then rises into place. Centred vertically in the banner, on a
 * single line: the font shrinks on narrower banners (the longest tagline is about 15em wide) so it
 * never wraps or spills under the tiles.
 */
.hero-banner__tagline {
  align-self: center;
  font-size: min(var(--font-size-2xl), 100cqi / 15);
  white-space: nowrap;
  font-weight: var(--font-weight-black);
  line-height: var(--line-height-tight);
  opacity: 0;
  filter: blur(4px);
  pointer-events: none;
}

.hero-banner__tagline--below {
  translate: 0 var(--space-3);
}

.hero-banner__tagline--left {
  translate: calc(-1 * var(--space-10)) 0;
}

.hero-banner__tagline--right {
  translate: var(--space-10) 0;
}

.hero-banner__tagline--visible {
  opacity: 1;
  translate: 0 0;
  filter: none;
}

/* Phones: normal sizes, wrapping onto balanced lines (one line would be too small to read). */
.hero-banner__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-black);
  line-height: var(--line-height-tight);
  text-wrap: balance;
}

/*
 * Two lines, each on one line. The script sets the font size so the longer line exactly fills the
 * text width (see `subtitleFitStyle`); this size only shows until it has measured.
 */
.hero-banner__subtitle {
  font-size: var(--font-size-sm);
  opacity: 0.9;
}

.hero-banner__subtitle-line {
  display: block;
  white-space: nowrap;
}

/*
 * Never seen. The copy inside is laid out at 100px (SUBTITLE_MEASURE_FONT_SIZE_PX), thousands of
 * pixels wide, only to measure it; this zero-size box clips it so it can't widen the page.
 */
.hero-banner__subtitle-measure-box {
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  overflow: hidden;
  visibility: hidden;
  pointer-events: none;
}

.hero-banner__subtitle-measure {
  position: absolute;
  top: 0;
  left: 0;
  width: max-content;
  font-size: 100px;
}

/*
 * Floating tiles linking to their category, from md up. Phones don't show them: the categories are
 * in the slide-out menu.
 */
.hero-banner__art {
  display: none;
}

.hero-banner__tile {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--size-app-icon-md);
  height: var(--size-app-icon-md);
  overflow: hidden;
  border: 1px solid var(--color-hero-glass-border);
  border-radius: var(--radius-lg);
  background: var(--color-hero-glass);
  box-shadow: var(--shadow-lg);
  color: inherit;
  text-decoration: none;
  backdrop-filter: blur(6px);
  transition:
    background-color var(--duration-slow) ease,
    box-shadow var(--duration-slow) ease,
    opacity var(--duration-slow) ease,
    rotate var(--duration-slow) cubic-bezier(0.34, 1.56, 0.64, 1),
    scale var(--duration-slow) cubic-bezier(0.34, 1.56, 0.64, 1);

  /* Light sweep that crosses the glass once when the tile is highlighted. */
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      115deg,
      transparent 30%,
      var(--color-hero-glass-border) 50%,
      transparent 70%
    );
    translate: -100% 0;
    pointer-events: none;
  }

  & :deep(.base-icon) {
    width: var(--space-9);
    height: var(--space-9);
    transition: scale var(--duration-slow) cubic-bezier(0.34, 1.56, 0.64, 1);
  }
}

/* Highlighted tile (mouse hover or keyboard focus) straightens, grows and gets a golden glow. */
@media (hover: hover) {
  a.hero-banner__tile:hover {
    background: var(--color-hero-glass-border);
    box-shadow:
      0 0 0 1px var(--color-hero-glass-border),
      0 0 var(--space-8) var(--color-aurora-lime),
      var(--shadow-lg);
    rotate: 0deg;
    scale: 1.15;

    &::after {
      translate: 100% 0;
      transition: translate var(--duration-slow) ease-out;
    }

    & :deep(.base-icon) {
      scale: 1.12;
    }
  }

  /* The other tiles step back so the highlighted one stands out. */
  .hero-banner__art:has(a.hero-banner__tile:hover) .hero-banner__tile:not(:hover) {
    opacity: 0.55;
  }
}

a.hero-banner__tile:focus-visible {
  background: var(--color-hero-glass-border);
  box-shadow:
    0 0 0 1px var(--color-hero-glass-border),
    0 0 var(--space-8) var(--color-aurora-lime),
    var(--shadow-lg);
  rotate: 0deg;
  scale: 1.15;

  & :deep(.base-icon) {
    scale: 1.12;
  }
}

/* Touch (tablets): the tile presses in and glows gold while the finger is down. */
a.hero-banner__tile:active {
  background: var(--color-hero-glass-border);
  box-shadow:
    0 0 0 1px var(--color-hero-glass-border),
    0 0 var(--space-6) var(--color-aurora-lime);
  scale: 0.96;
  transition-duration: var(--duration-fast);
}

@keyframes hero-banner-float {
  50% {
    translate: 0 calc(-1 * var(--space-2));
  }
}

@media (min-width: 768px) {
  .hero-banner {
    flex-direction: row;
    align-items: flex-end;
    min-height: var(--size-hero-min-height-wide);
    padding: var(--space-10);
  }

  /* Spans the banner's full height so the tagline can centre in it; the intro stays at the bottom. */
  .hero-banner__content {
    align-self: stretch;
  }

  .hero-banner__intro {
    margin-block-end: var(--space-8);
  }

  /*
   * From md up the title fits on one line in any language: the font is sized from the text's
   * character count (`--hero-text-length`) and the width beside the tiles. Roboto Black averages
   * about 0.6em per character; 0.64 errs on the small side. Below the minimum size it wraps.
   */
  .hero-banner__title {
    font-size: clamp(
      var(--font-size-xl),
      100cqi / (var(--hero-text-length) * 0.64),
      var(--font-size-3xl)
    );
  }

  .hero-banner__tagline {
    font-size: min(var(--font-size-3xl), 100cqi / 15);
  }

  .hero-banner__art {
    position: relative;
    display: block;
    flex-shrink: 0;
    align-self: stretch;
    width: var(--size-hero-art-width);
  }

  /* Icon-only glass squares that float, scattered in their own lanes so they never overlap. */
  .hero-banner__tile {
    animation: hero-banner-float 6s ease-in-out infinite;
  }

  .hero-banner__tile--game {
    top: 0;
    left: 0;
    rotate: -8deg;
  }

  /* Floating at different speeds keeps the tiles from bobbing in step. */
  .hero-banner__tile--wallpaper {
    top: 30%;
    right: 0;
    rotate: 6deg;
    animation-delay: -2s;
  }

  .hero-banner__tile--video {
    bottom: 0;
    left: 30%;
    rotate: 4deg;
    animation-delay: -4s;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-banner__aurora,
  .hero-banner__tile {
    animation: none;
  }

  /* Keep the cross-fade, drop the movement and the light sweep. */
  .hero-banner__intro,
  .hero-banner__tagline {
    translate: none;
  }

  .hero-banner__tile::after {
    display: none;
  }
}
</style>
