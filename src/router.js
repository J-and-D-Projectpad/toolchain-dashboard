import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'

const routes = [
    { path: '/',             name: 'home',         component: HomeView },
    { path: '/library',      name: 'library',      component: () => import('./views/LibraryView.vue') },
    { path: '/docpouch',     name: 'docpouch',     component: () => import('./views/DocPouchView.vue') },
    { path: '/toolchain',    name: 'toolchain',    component: () => import('./views/ToolchainView.vue') },
    { path: '/distancecore', name: 'distancecore', component: () => import('./views/tools/DistanceCoreView.vue') },
    { path: '/pestel',       name: 'pestel',       component: () => import('./views/tools/PestelView.vue') },
    { path: '/scoring',      name: 'scoring',      component: () => import('./views/tools/ScoringView.vue') },
    { path: '/swot',         name: 'swot',         component: () => import('./views/tools/SwotView.vue') },
    { path: '/sysconsens',   name: 'sysconsens',   component: () => import('./views/tools/SysConsensView.vue') },
    { path: '/tows',         name: 'tows',         component: () => import('./views/tools/TowsView.vue') },
    { path: '/vision',       name: 'vision',       component: () => import('./views/tools/VisionMissionValuesView.vue') },
    { path: '/structures',   name: 'structures',   component: () => import('./views/StructuresView.vue') },
    { path: '/logbook',      name: 'logbook',      component: () => import('./views/LogbookView.vue') },
    { path: '/admin/tools',     name: 'toolManager',    component: () => import('./views/ToolManagerView.vue'), meta: { requiresAdmin: true } },
    { path: '/admin/mappings',  name: 'mappingTemplates', component: () => import('./views/MappingTemplatesView.vue'), meta: { requiresAdmin: true } },
]

export default createRouter({
    history: createWebHistory('/Dashboard/'),
    routes
})
