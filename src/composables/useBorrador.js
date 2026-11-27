import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

export function useBorrador(key, fuente, opciones = {}) {
  const { delay = 600 } = opciones
  const restaurado = ref(false)
  let timer = null

  const cargar = () => {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return false
      const data = JSON.parse(raw)
      if (data && typeof data === 'object') {
        Object.assign(fuente.value, data)
        restaurado.value = true
        return true
      }
    } catch {
      // ignorar borrador corrupto
    }
    return false
  }

  const guardar = () => {
    try {
      localStorage.setItem(key, JSON.stringify(fuente.value))
    } catch {
      // ignorar
    }
  }

  const limpiar = () => {
    try {
      localStorage.removeItem(key)
    } catch {
      // ignorar
    }
    restaurado.value = false
  }

  watch(
    fuente,
    () => {
      clearTimeout(timer)
      timer = setTimeout(guardar, delay)
    },
    { deep: true },
  )

  onMounted(cargar)
  onBeforeUnmount(() => clearTimeout(timer))

  return {
    restaurado,
    guardar,
    limpiar,
    cargar,
  }
}
