import { defineStore } from 'pinia'

const normalizar = (v) => String(v || '').trim().toLowerCase()

export const useFiltrosStore = defineStore('filtros', {
  state: () => ({
    busqueda: '',
    marca: null,
    sistema: null,
    pantalla: null,
    precioMin: null,
    precioMax: null,
    orden: 'recientes',
  }),

  getters: {
    filtrosActivos(state) {
      let count = 0
      if (state.busqueda?.trim()) count++
      if (state.marca) count++
      if (state.sistema) count++
      if (state.pantalla) count++
      if (state.precioMin !== null && state.precioMin !== '') count++
      if (state.precioMax !== null && state.precioMax !== '') count++
      if (state.orden && state.orden !== 'recientes') count++
      return count
    },

    filtrarAnuncios: (state) => (anuncios = []) => {
      const q = normalizar(state.busqueda)
      const marca = normalizar(state.marca)
      const sistema = normalizar(state.sistema)
      const pantalla = normalizar(state.pantalla)
      const min = state.precioMin === null || state.precioMin === '' ? null : Number(state.precioMin)
      const max = state.precioMax === null || state.precioMax === '' ? null : Number(state.precioMax)

      let lista = [...anuncios].filter((a) => {
        const texto = normalizar(
          [a.titulo, a.marca, a.modelo, a.descripcion, a.sistema, a.pantalla].filter(Boolean).join(' '),
        )
        if (q && !texto.includes(q)) return false
        if (marca && normalizar(a.marca) !== marca) return false
        if (sistema && normalizar(a.sistema) !== sistema) return false
        if (pantalla && !normalizar(a.pantalla).includes(pantalla)) return false
        const precio = Number(a.precio || 0)
        if (min !== null && !Number.isNaN(min) && precio < min) return false
        if (max !== null && !Number.isNaN(max) && precio > max) return false
        return true
      })

      switch (state.orden) {
        case 'precio-asc':
          lista.sort((a, b) => Number(a.precio || 0) - Number(b.precio || 0))
          break
        case 'precio-desc':
          lista.sort((a, b) => Number(b.precio || 0) - Number(a.precio || 0))
          break
        case 'marca':
          lista.sort((a, b) => normalizar(a.marca).localeCompare(normalizar(b.marca)))
          break
        default:
          lista.sort((a, b) => {
            const da = new Date(a.fecha || a.createdAt || 0).getTime()
            const db = new Date(b.fecha || b.createdAt || 0).getTime()
            return db - da
          })
      }

      return lista
    },
  },

  actions: {
    setBusqueda(v) { this.busqueda = v },
    setMarca(v) { this.marca = v || null },
    setSistema(v) { this.sistema = v || null },
    setPantalla(v) { this.pantalla = v || null },
    setPrecioMin(v) { this.precioMin = v === '' || v === undefined ? null : v },
    setPrecioMax(v) { this.precioMax = v === '' || v === undefined ? null : v },
    setOrden(v) { this.orden = v || 'recientes' },
    limpiarFiltros() {
      this.busqueda = ''
      this.marca = null
      this.sistema = null
      this.pantalla = null
      this.precioMin = null
      this.precioMax = null
      this.orden = 'recientes'
    },
  },
})
