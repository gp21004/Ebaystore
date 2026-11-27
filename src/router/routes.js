const routes = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('pages/IndexPage.vue') },
      { path: 'anuncio/:id', name: 'anuncio-detalle', component: () => import('pages/ProductoDetalle.vue') },
      { path: 'nuevo', name: 'nuevo-anuncio', component: () => import('pages/NuevoAnuncioPage.vue') },
      { path: 'estadisticas', name: 'estadisticas', component: () => import('pages/EstadisticasPage.vue') },
    ],
  },

  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue'),
  },
]

export default routes
