import { createRouter, createWebHashHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/dashboard' },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('./views/DashboardView.vue')
    },
    {
      path: '/projects',
      name: 'projects',
      component: () => import('./views/ProjectsView.vue')
    },
    {
      path: '/project/:id',
      name: 'project-detail',
      component: () => import('./views/ProjectDetailView.vue'),
      props: true
    },
    {
      path: '/members',
      name: 'members',
      component: () => import('./views/MembersView.vue')
    },
    {
      path: '/trash',
      name: 'trash',
      component: () => import('./views/TrashView.vue')
    },
    { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
  ]
})
