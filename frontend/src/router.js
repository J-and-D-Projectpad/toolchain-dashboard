// Datei: frontend/src/router.js

import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import SegmentDefinitionView from './views/SegmentDefinitionView.vue'
import SegmentEvaluationView from './views/SegmentEvaluationView.vue'
import ToolChainView from './views/ToolChainView.vue'
import ExportView from './views/ExportView.vue'

const routes = [
    { path: '/index.html', redirect: '/' },    // ← neu
    { path: '/',           name: 'home',       component: HomeView },
    { path: '/segments',   name: 'segments',   component: SegmentDefinitionView },
    { path: '/evaluation', name: 'evaluation', component: SegmentEvaluationView },
    { path: '/canvas',     name: 'canvas',     component: ToolChainView },
    { path: '/export',     name: 'export',     component: ExportView }
]
export default createRouter({
    history: createWebHistory('/Dashboard/'),
    routes
})