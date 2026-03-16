import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router.js'
import App from './App.vue'
import './assets/styles/main.css'
import { login } from './services/docpouchService.js'
import { setupDocPouch } from './services/setupDocPouch.js'

// Schritt 1: Login
const loginOk = await login('admin', 'adminSecret')
console.log('Login erfolgreich:', loginOk)

// Schritt 2: Setup (nur wenn Login geklappt hat)
if (loginOk) {
    await setupDocPouch()
}

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')