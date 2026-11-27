import { defineStore } from 'pinia'

const STORAGE_KEY = 'tiendacellphone_carrito'

function cargar() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function guardar(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // ignorar errores de almacenamiento
  }
}

export const useCarritoStore = defineStore('carrito', {
  state: () => ({
    items: cargar(),
  }),

  getters: {
    cantidadTotal: (state) => state.items.reduce((acc, item) => acc + Number(item.cantidad || 0), 0),
    total: (state) =>
      state.items.reduce((acc, item) => acc + Number(item.precio || 0) * Number(item.cantidad || 0), 0),
  },

  actions: {
    persistir() {
      guardar(this.items)
    },
    agregar(producto) {
      if (!producto?.id) return
      const existente = this.items.find((i) => i.id === producto.id)
      if (existente) {
        existente.cantidad = Number(existente.cantidad || 0) + 1
      } else {
        this.items.push({
          id: producto.id,
          titulo: producto.titulo || producto.nombre || 'Celular',
          precio: Number(producto.precio || 0),
          imagen: producto.imagen || (producto.imagenes && producto.imagenes[0]) || '',
          marca: producto.marca || '',
          modelo: producto.modelo || '',
          cantidad: 1,
        })
      }
      this.persistir()
    },
    quitar(id) {
      this.items = this.items.filter((i) => i.id !== id)
      this.persistir()
    },
    incrementar(id) {
      const item = this.items.find((i) => i.id === id)
      if (!item) return
      item.cantidad = Number(item.cantidad || 0) + 1
      this.persistir()
    },
    decrementar(id) {
      const item = this.items.find((i) => i.id === id)
      if (!item) return
      const nueva = Number(item.cantidad || 0) - 1
      if (nueva <= 0) this.quitar(id)
      else {
        item.cantidad = nueva
        this.persistir()
      }
    },
    actualizarCantidad(id, cantidad) {
      const item = this.items.find((i) => i.id === id)
      if (!item) return
      const n = Number(cantidad)
      if (!Number.isFinite(n) || n <= 0) {
        this.quitar(id)
        return
      }
      item.cantidad = Math.floor(n)
      this.persistir()
    },
    vaciar() {
      this.items = []
      this.persistir()
    },
  },
})
