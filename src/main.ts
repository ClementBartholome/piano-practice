import '@fontsource-variable/archivo/wdth.css'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './app/router'
import { startPwa } from './infrastructure/pwa'
import { keepStorage } from './infrastructure/storage'
import './styles/base.css'

createApp(App).use(router).mount('#app')
keepStorage()
startPwa()
