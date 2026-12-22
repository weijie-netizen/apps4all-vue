import '@/assets/styles/tokens.css'
import '@/assets/styles/base.css'

import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from './App.vue'
import router from './router'
import { useLogout } from '@/composables/useLogout'
import { i18n } from '@/locales'
import { setMessageTranslator, setUnauthorizedHandler } from '@/services/http'
import { useLocaleStore } from '@/stores/locale.store'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(i18n)

setUnauthorizedHandler(() => {
  app.runWithContext(() => useLogout().endExpiredSession())
  void router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
})

const localeStore = useLocaleStore(pinia)
setMessageTranslator((translationKey, englishText) => localeStore.t(translationKey, englishText))

void localeStore.loadTranslations()

app.mount('#app')
