<script setup lang="ts">
import {
  Listbox,
  ListboxButton,
  ListboxLabel,
  ListboxOption,
  ListboxOptions
} from '@headlessui/vue'
import { useElementBounding } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed, useTemplateRef } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useLocaleStore } from '@/stores/locale.store'
import { isLanguageCode } from '@/utils/language'

const localeStore = useLocaleStore()
const { language, offeredLanguages, isLoadingTranslations } = storeToRefs(localeStore)

const languageButton = useTemplateRef('languageButton')
const languageButtonBounds = useElementBounding(languageButton)

/* The list is fixed to the viewport so the scrolling sidebar and the drawer can't clip it. */
const optionsPosition = computed(() => ({
  top: `${languageButtonBounds.bottom.value}px`,
  left: `${languageButtonBounds.left.value}px`,
  width: `${languageButtonBounds.width.value}px`
}))

const selectedLanguageName = computed(
  () =>
    offeredLanguages.value.find((languageOption) => languageOption.code === language.value)
      ?.nativeName ?? language.value
)

function onLanguageSelected(selectedLanguage: string): void {
  if (isLanguageCode(selectedLanguage)) void localeStore.setLanguage(selectedLanguage)
}
</script>

<template>
  <Listbox
    v-slot="{ open: isOpen }"
    as="div"
    class="language-select"
    :model-value="language"
    @update:model-value="onLanguageSelected"
  >
    <ListboxLabel class="visually-hidden">{{ localeStore.t('language', 'Language') }}</ListboxLabel>
    <ListboxButton
      ref="languageButton"
      class="language-select__button"
      :class="{ 'language-select__button--open': isOpen }"
      :aria-busy="isLoadingTranslations"
    >
      <BaseIcon name="globe" class="language-select__globe" />
      <span class="language-select__value">{{ selectedLanguageName }}</span>
      <BaseIcon
        name="chevron-down"
        class="language-select__chevron"
        :class="{ 'language-select__chevron--open': isOpen }"
      />
    </ListboxButton>
    <Transition name="language-select-slide">
      <ListboxOptions class="language-select__options" :style="optionsPosition">
        <ListboxOption
          v-for="languageOption in offeredLanguages"
          :key="languageOption.code"
          v-slot="{ active: isActive, selected: isSelected }"
          :value="languageOption.code"
          as="template"
        >
          <li
            class="language-select__option"
            :class="{
              'language-select__option--active': isActive,
              'language-select__option--selected': isSelected
            }"
          >
            {{ languageOption.nativeName }}
          </li>
        </ListboxOption>
      </ListboxOptions>
    </Transition>
  </Listbox>
</template>

<style scoped>
.language-select {
  position: relative;
}

.language-select__button {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: var(--size-touch-target);
  padding-inline: var(--space-3);
  border: 1px solid #000000;
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-medium);
  text-align: start;
}

/* While open, the button and the list read as one box. */
.language-select__button--open {
  border-end-start-radius: 0;
  border-end-end-radius: 0;
}

.language-select__globe {
  color: var(--color-primary-strong);
}

.language-select__value {
  flex: 1;
}

.language-select__chevron {
  color: var(--color-text-muted);
  transition: transform var(--duration-fast) var(--easing-standard);
}

.language-select__chevron--open {
  transform: rotate(180deg);
}

.language-select__options {
  position: fixed;
  z-index: var(--z-dropdown);
  display: grid;
  gap: var(--space-1);
  max-height: var(--size-dropdown-max-height);
  margin: 0;
  padding: var(--space-1);
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-top: 0;
  border-radius: 0 0 var(--radius-md) var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  list-style: none;

  &:focus {
    outline: none;
  }
}

.language-select__option {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
}

.language-select__option--active {
  background: var(--color-surface-muted);
}

.language-select__option--selected {
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-weight: var(--font-weight-bold);
}

/* Slides down from under the button, revealed top to bottom. */
.language-select-slide-enter-active,
.language-select-slide-leave-active {
  transition:
    clip-path var(--duration-base) var(--easing-standard),
    transform var(--duration-base) var(--easing-standard);
}

.language-select-slide-enter-from,
.language-select-slide-leave-to {
  clip-path: inset(0 0 100% 0);
  transform: translateY(calc(-1 * var(--space-2)));
}

@media (prefers-reduced-motion: reduce) {
  .language-select__chevron,
  .language-select-slide-enter-active,
  .language-select-slide-leave-active {
    transition: none;
  }
}
</style>
