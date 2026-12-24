import '@fontsource-variable/archivo/wdth.css'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './app/router'
import { keepStorage } from './infrastructure/storage'
import './styles/base.css'

createApp(App).use(router).mount('#app')
keepStorage()
