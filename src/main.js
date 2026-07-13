import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router.js'
import App from './App.vue'
import './assets/styles/main.css'
import { useAuthStore } from './stores/auth.js'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)

const auth = useAuthStore()

router.beforeEach(async (to) => {
    if (!auth.initialized) await auth.initOidc()
    if (!auth.loggedIn && to.name !== 'home') {
        return { name: 'home' }
    }
    if (to.meta.requiresAdmin && !auth.isAdmin) {
        return { name: 'home' }
    }
})

app.mount('#app')
