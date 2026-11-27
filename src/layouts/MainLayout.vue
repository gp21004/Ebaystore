<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="bg-brand-gradient text-white">
      <q-toolbar class="q-gutter-sm">
        <q-btn flat dense round icon="menu" class="lt-md" @click="leftDrawer = !leftDrawer" />
        <q-toolbar-title class="row items-center no-wrap cursor-pointer" @click="$router.push('/')">
          <q-icon name="smartphone" class="q-mr-sm" />
          <span class="text-weight-bold">Tienda CellPhone</span>
        </q-toolbar-title>

        <q-input
          v-model="searchModel"
          dense
          standout="bg-white text-dark"
          rounded
          placeholder="Buscar marca, modelo..."
          class="gt-xs header-search"
          clearable
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>

        <q-btn flat round dense icon="shopping_cart" @click="cartDrawer = true">
          <q-badge v-if="carrito.cantidadTotal > 0" color="white" text-color="primary" floating>
            {{ carrito.cantidadTotal }}
          </q-badge>
        </q-btn>
      </q-toolbar>

      <q-toolbar class="gt-sm q-pt-none">
        <q-btn flat label="Inicio" to="/" />
        <q-btn flat label="Nuevo anuncio" to="/nuevo" />
        <q-btn flat label="Estadísticas" to="/estadisticas" />
        <q-space />
        <q-chip v-if="filtros.filtrosActivos > 0" color="white" text-color="primary" dense icon="filter_alt">
          {{ filtros.filtrosActivos }} filtros
        </q-chip>
      </q-toolbar>

      <div class="lt-sm q-px-md q-pb-sm">
        <q-input
          v-model="searchModel"
          dense
          standout="bg-white text-dark"
          rounded
          placeholder="Buscar marca, modelo..."
          clearable
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
      </div>
    </q-header>

    <q-drawer v-model="leftDrawer" show-if-above bordered :width="290" class="bg-white">
      <q-scroll-area class="fit">
        <div class="q-pa-md">
          <div class="row items-center q-mb-md">
            <div class="text-subtitle1 text-weight-bold">Filtros</div>
            <q-space />
            <q-btn flat dense color="primary" label="Limpiar" @click="filtros.limpiarFiltros()" />
          </div>

          <q-list padding class="q-gutter-y-sm">
            <div class="text-caption text-grey-7 q-px-sm">Marca</div>
            <q-select v-model="marcaModel" :options="marcas" dense outlined clearable emit-value map-options label="Todas las marcas" />

            <div class="text-caption text-grey-7 q-px-sm q-mt-sm">Sistema</div>
            <q-select v-model="sistemaModel" :options="sistemas" dense outlined clearable emit-value map-options label="Todos" />

            <div class="text-caption text-grey-7 q-px-sm q-mt-sm">Pantalla</div>
            <q-select v-model="pantallaModel" :options="pantallas" dense outlined clearable emit-value map-options label="Todas" />

            <div class="text-caption text-grey-7 q-px-sm q-mt-sm">Precio</div>
            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <q-input v-model.number="precioMinModel" type="number" dense outlined label="Mín" min="0" />
              </div>
              <div class="col-6">
                <q-input v-model.number="precioMaxModel" type="number" dense outlined label="Máx" min="0" />
              </div>
            </div>
          </q-list>

          <q-separator class="q-my-md lt-md" />

          <q-list class="lt-md">
            <q-item clickable v-ripple to="/" exact>
              <q-item-section avatar><q-icon name="home" /></q-item-section>
              <q-item-section>Inicio</q-item-section>
            </q-item>
            <q-item clickable v-ripple to="/nuevo">
              <q-item-section avatar><q-icon name="add_box" /></q-item-section>
              <q-item-section>Nuevo anuncio</q-item-section>
            </q-item>
            <q-item clickable v-ripple to="/estadisticas">
              <q-item-section avatar><q-icon name="insights" /></q-item-section>
              <q-item-section>Estadísticas</q-item-section>
            </q-item>
          </q-list>
        </div>
      </q-scroll-area>
    </q-drawer>

    <q-drawer v-model="cartDrawer" side="right" overlay bordered :width="360" class="bg-white">
      <div class="column fit">
        <div class="q-pa-md row items-center bg-grey-1">
          <div class="text-h6 text-weight-bold">Carrito</div>
          <q-space />
          <q-btn flat round dense icon="close" @click="cartDrawer = false" />
        </div>

        <q-separator />

        <q-scroll-area class="col">
          <div v-if="carrito.items.length === 0" class="q-pa-xl text-center text-grey-7">
            <q-icon name="shopping_cart" size="56px" color="grey-4" />
            <div class="q-mt-sm">Tu carrito está vacío.</div>
          </div>

          <q-list separator v-else>
            <q-item v-for="item in carrito.items" :key="item.id" class="q-py-md">
              <q-item-section avatar>
                <q-avatar rounded size="64px" color="grey-2">
                  <img v-if="item.imagen" :src="item.imagen" :alt="item.titulo" />
                  <q-icon v-else name="smartphone" color="grey-5" />
                </q-avatar>
              </q-item-section>

              <q-item-section>
                <q-item-label class="text-weight-medium">{{ item.titulo }}</q-item-label>
                <q-item-label caption>{{ item.marca }} {{ item.modelo }}</q-item-label>
                <q-item-label class="text-primary text-weight-bold q-mt-xs">
                  ${{ Number(item.precio).toFixed(2) }}
                </q-item-label>

                <div class="row items-center q-mt-sm">
                  <q-btn dense flat round icon="remove" @click="carrito.decrementar(item.id)" />
                  <q-input
                    :model-value="item.cantidad"
                    dense
                    outlined
                    type="number"
                    min="1"
                    style="width: 72px"
                    class="q-mx-sm"
                    @update:model-value="(v) => carrito.actualizarCantidad(item.id, v)"
                  />
                  <q-btn dense flat round icon="add" @click="carrito.incrementar(item.id)" />
                  <q-space />
                  <q-btn dense flat round color="negative" icon="delete" @click="carrito.quitar(item.id)" />
                </div>
              </q-item-section>
            </q-item>
          </q-list>
        </q-scroll-area>

        <q-separator />
        <div class="q-pa-md bg-grey-1">
          <div class="row items-center q-mb-sm text-subtitle1">
            <div class="text-weight-medium">Total</div>
            <q-space />
            <div class="text-primary text-weight-bold">${{ carrito.total.toFixed(2) }}</div>
          </div>
          <q-btn
            unelevated
            color="primary"
            class="full-width"
            label="Comprar"
            :disable="carrito.items.length === 0"
            @click="comprar"
          />
          <q-btn
            flat
            color="grey-7"
            class="full-width q-mt-sm"
            label="Vaciar carrito"
            :disable="carrito.items.length === 0"
            @click="carrito.vaciar()"
          />
        </div>
      </div>
    </q-drawer>

    <q-page-container class="page-surface">
      <router-view @abrir-carrito="cartDrawer = true" />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useFiltrosStore } from 'src/stores/filtros'
import { useCarritoStore } from 'src/stores/carrito'

const $q = useQuasar()
const filtros = useFiltrosStore()
const carrito = useCarritoStore()

const leftDrawer = ref(false)
const cartDrawer = ref(false)

const marcas = ['Samsung', 'Apple', 'Xiaomi', 'Google', 'Motorola', 'OnePlus', 'Honor', 'Otro']
const sistemas = ['Android', 'iOS', 'Otro']
const pantallas = ['5.5', '6.1', '6.2', '6.5', '6.7', '6.8']

const searchModel = computed({
  get: () => filtros.busqueda,
  set: (v) => filtros.setBusqueda(v || ''),
})
const marcaModel = computed({
  get: () => filtros.marca,
  set: (v) => filtros.setMarca(v),
})
const sistemaModel = computed({
  get: () => filtros.sistema,
  set: (v) => filtros.setSistema(v),
})
const pantallaModel = computed({
  get: () => filtros.pantalla,
  set: (v) => filtros.setPantalla(v),
})
const precioMinModel = computed({
  get: () => filtros.precioMin,
  set: (v) => filtros.setPrecioMin(v),
})
const precioMaxModel = computed({
  get: () => filtros.precioMax,
  set: (v) => filtros.setPrecioMax(v),
})

function comprar() {
  $q.notify({
    type: 'positive',
    message: 'Compra simulada realizada con éxito',
    icon: 'check_circle',
  })
  carrito.vaciar()
  cartDrawer.value = false
}
</script>

<style scoped>
.header-search {
  width: min(420px, 40vw);
}
</style>
