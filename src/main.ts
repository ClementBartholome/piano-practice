import '@fontsource-variable/archivo/wdth.css'
import '@fontsource/jersey-15'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './app/router'
import { startPwa } from './infrastructure/pwa'
import { keepStorage } from './infrastructure/storage'
import './styles/base.css'

/** Un « pixel » du dessin, arrondi à un nombre entier de pixels de l'écran : les traits restent nets. */
function setPixelUnit() {
  document.documentElement.style.setProperty('--u', `${Math.round(2 * devicePixelRatio) / devicePixelRatio}px`)
}
setPixelUnit()
window.addEventListener('resize', setPixelUnit)

createApp(App).use(router).mount('#app')
keepStorage()
startPwa()
