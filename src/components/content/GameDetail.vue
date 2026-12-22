<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useLocaleStore } from '@/stores/locale.store'
import { GAME_RETURN_QUERY_KEY } from '@/utils/content-detail-query'
import type { ContentDetail } from '@/types/content'

interface Props {
  game: ContentDetail
}

const { game } = defineProps<Props>()

const route = useRoute()
const localeStore = useLocaleStore()

/** The game's page (its index.html); the API sends it as the download link. */
const hasGameUrl = computed(() => game.downloadUrl !== '')
/** The full-size cover; games without one show their icon. */
const hasCoverImage = computed(() => game.coverImageUrl !== '')
/** The game's page remembers this page (with the dialog open), so its Back button returns here. */
const gamePlayLocation = computed(() => ({
  name: 'game-play',
  params: { contentId: game.id },
  query: { [GAME_RETURN_QUERY_KEY]: route.fullPath }
}))
</script>

<template>
  <!-- A preview only: Play opens the game on its own page. -->
  <article class="game-detail">
    <img
      v-if="hasCoverImage"
      class="game-detail__cover"
      :src="game.coverImageUrl"
      :alt="game.title"
    />
    <img v-else class="game-detail__preview" :src="game.iconUrl" :alt="game.title" />

    <p v-if="game.description" class="game-detail__description">{{ game.description }}</p>

    <RouterLink v-if="hasGameUrl" :to="gamePlayLocation" class="game-detail__play">
      <BaseIcon name="play" />
      {{ localeStore.t('play_now', 'Play Now') }}
    </RouterLink>
    <p v-else class="game-detail__unavailable" role="status">
      {{ localeStore.t('game_unavailable', "This game can't be played right now.") }}
    </p>
  </article>
</template>

<style scoped>
.game-detail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-5);
}

.game-detail__preview {
  width: var(--size-game-preview);
  max-width: 100%;
  aspect-ratio: 1;
  border-radius: var(--radius-xl);
  object-fit: cover;
  background: var(--color-surface-muted);
  box-shadow: var(--shadow-md);
}

/* Shown whole, whatever its shape, and never taller than most of the dialog. */
.game-detail__cover {
  display: block;
  max-width: 100%;
  max-height: var(--size-game-cover-max-height);
  border-radius: var(--radius-lg);
  object-fit: contain;
  background: var(--color-surface-muted);
  box-shadow: var(--shadow-md);
}

.game-detail__play {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--size-control-lg);
  padding: var(--space-3) var(--space-8);
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-primary-contrast);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
  box-shadow: var(--shadow-sm);
  transition: background-color var(--duration-fast) var(--easing-standard);

  &:hover {
    background: var(--color-primary-strong);
  }
}

.game-detail__unavailable {
  color: var(--color-text-muted);
  text-align: center;
}

.game-detail__description {
  align-self: stretch;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  white-space: pre-line;
}
</style>
