<template>
  <q-page class="q-pa-md q-pa-lg-lg">
    <div class="row items-center q-mb-md">
      <div>
        <div class="text-h4 text-weight-bold">Nuevo anuncio</div>
        <div class="text-soft">Publica un celular con fotos y especificaciones completas.</div>
      </div>
      <q-space />
      <q-btn flat color="primary" icon="home" label="Inicio" to="/" />
    </div>

    <q-banner v-if="borrador.restaurado.value" rounded class="draft-banner q-mb-md app-card">
      <template #avatar><q-icon name="restore" color="warning" /></template>
      Se restauró un borrador guardado automáticamente.
      <template #action>
        <q-btn flat color="warning" label="Descartar borrador" @click="descartarBorrador" />
      </template>
    </q-banner>

    <q-form ref="formRef" @submit.prevent="publicar" class="row q-col-gutter-md">
      <div class="col-12 col-lg-8">
        <q-card class="app-card q-pa-md q-mb-md">
          <div class="text-h6 section-title q-mb-md">Información del equipo</div>
          <div class="row q-col-gutter-md">
            <div class="col-12">
              <q-input v-model="form.titulo" outlined label="Título del anuncio *" :rules="[req]" maxlength="80" counter />
            </div>
            <div class="col-12 col-sm-6">
              <q-select v-model="form.marca" outlined label="Marca *" :options="marcas" :rules="[req]" emit-value map-options />
            </div>
            <div class="col-12 col-sm-6">
              <q-input v-model="form.modelo" outlined label="Modelo *" :rules="[req]" />
            </div>
            <div class="col-12 col-sm-6">
              <q-select v-model="form.sistema" outlined label="Sistema operativo *" :options="sistemas" :rules="[req]" emit-value map-options />
            </div>
            <div class="col-12 col-sm-6">
              <q-input v-model="form.pantalla" outlined label="Pantalla *" hint="Ej: 6.5 pulgadas" :rules="[req]" />
            </div>
            <div class="col-12 col-sm-4">
              <q-input v-model.number="form.precio" outlined type="number" min="1" step="0.01" label="Precio (USD) *" prefix="$" :rules="[reqPrecio]" />
            </div>
            <div class="col-12 col-sm-4">
              <q-select v-model="form.estado" outlined label="Estado *" :options="estados" :rules="[req]" emit-value map-options />
            </div>
            <div class="col-12 col-sm-4">
              <q-input v-model="form.telefono" outlined label="Contacto *" hint="Teléfono o WhatsApp" :rules="[req]" />
            </div>
            <div class="col-12">
              <q-input v-model="form.vendedor" outlined label="Nombre del vendedor *" :rules="[req]" />
            </div>
            <div class="col-12">
              <q-input
                v-model="form.descripcion"
                outlined
                type="textarea"
                autogrow
                label="Descripción *"
                :rules="[req]"
                maxlength="1000"
                counter
                hint="Incluye detalles, accesorios, garantía o condición real."
              />
            </div>
          </div>
        </q-card>

        <q-card class="app-card q-pa-md">
          <div class="text-h6 section-title q-mb-sm">Fotos del celular</div>
          <div class="text-caption text-soft q-mb-md">Puedes subir varias imágenes (JPG/PNG). Se adjuntan al documento en CouchDB.</div>

          <q-file
            v-model="fotos"
            outlined
            multiple
            accept="image/*"
            use-chips
            counter
            clearable
            label="Seleccionar fotos"
            @update:model-value="onFotosChange"
          >
            <template #prepend><q-icon name="photo_camera" /></template>
          </q-file>

          <div class="row q-col-gutter-sm q-mt-md" v-if="previews.length">
            <div v-for="(src, i) in previews" :key="i" class="col-6 col-sm-4 col-md-3">
              <q-img :src="src" ratio="1" class="rounded-borders bg-grey-2">
                <q-btn
                  round
                  dense
                  color="negative"
                  icon="close"
                  size="sm"
                  class="absolute-top-right q-ma-xs"
                  @click.stop="quitarFoto(i)"
                />
              </q-img>
            </div>
          </div>
        </q-card>
      </div>

      <div class="col-12 col-lg-4">
        <q-card class="app-card q-pa-md sticky-card">
          <div class="text-h6 section-title q-mb-md">Resumen</div>
          <q-list dense separator>
            <q-item><q-item-section caption>Título</q-item-section><q-item-section side class="text-dark">{{ form.titulo || '—' }}</q-item-section></q-item>
            <q-item><q-item-section caption>Marca</q-item-section><q-item-section side class="text-dark">{{ form.marca || '—' }}</q-item-section></q-item>
            <q-item><q-item-section caption>Precio</q-item-section><q-item-section side class="text-primary text-weight-bold">${{ Number(form.precio || 0).toFixed(2) }}</q-item-section></q-item>
            <q-item><q-item-section caption>Fotos</q-item-section><q-item-section side class="text-dark">{{ previews.length }}</q-item-section></q-item>
          </q-list>

          <q-banner v-if="errorPublicar" rounded class="bg-red-1 text-negative q-mt-md">
            {{ errorPublicar }}
          </q-banner>

          <q-btn
            unelevated
            color="primary"
            label="Publicar anuncio"
            icon="publish"
            class="full-width q-mt-lg"
            type="submit"
            :loading="publicando"
          />
          <q-btn
            flat
            color="grey-7"
            label="Limpiar formulario"
            class="full-width q-mt-sm"
            @click="limpiarFormulario"
            :disable="publicando"
          />
        </q-card>
      </div>
    </q-form>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { crearAnuncio } from 'src/services/celularesService'
import { useBorrador } from 'src/composables/useBorrador'

const $q = useQuasar()
const router = useRouter()
const formRef = ref(null)
const publicando = ref(false)
const errorPublicar = ref('')

const form = ref({
  titulo: '',
  marca: null,
  modelo: '',
  sistema: null,
  pantalla: '',
  precio: null,
  estado: 'Usado',
  descripcion: '',
  vendedor: '',
  telefono: '',
})

const fotos = ref([])
const previews = ref([])

const borrador = useBorrador('tiendacellphone_borrador_nuevo', form)

const marcas = ['Samsung', 'Apple', 'Xiaomi', 'Google', 'Motorola', 'OnePlus', 'Honor', 'Otro']
const sistemas = ['Android', 'iOS', 'Otro']
const estados = ['Nuevo', 'Usado']

const req = (v) => !!String(v || '').trim() || 'Campo requerido'
const reqPrecio = (v) => (Number(v) > 0 ? true : 'Ingresa un precio válido')

function onFotosChange(files) {
  previews.value.forEach((u) => URL.revokeObjectURL(u))
  previews.value = []
  const arr = Array.from(files || [])
  for (const f of arr) {
    previews.value.push(URL.createObjectURL(f))
  }
}

function quitarFoto(i) {
  const arr = Array.from(fotos.value || [])
  arr.splice(i, 1)
  fotos.value = arr
  onFotosChange(arr)
}

function limpiarFormulario() {
  form.value = {
    titulo: '',
    marca: null,
    modelo: '',
    sistema: null,
    pantalla: '',
    precio: null,
    estado: 'Usado',
    descripcion: '',
    vendedor: '',
    telefono: '',
  }
  fotos.value = []
  onFotosChange([])
  borrador.limpiar()
  errorPublicar.value = ''
  formRef.value?.resetValidation()
}

function descartarBorrador() {
  limpiarFormulario()
  $q.notify({ type: 'info', message: 'Borrador descartado' })
}

async function publicar() {
  errorPublicar.value = ''
  const ok = await formRef.value?.validate()
  if (!ok) return

  publicando.value = true
  try {
    const res = await crearAnuncio({ ...form.value }, fotos.value || [])
    borrador.limpiar()
    $q.notify({ type: 'positive', message: 'Anuncio publicado correctamente', icon: 'check_circle' })
    await router.push(`/anuncio/${res.id}`)
  } catch (e) {
    console.error(e)
    errorPublicar.value =
      e?.response?.data?.reason || e?.message || 'No se pudo publicar. Verifica la conexión con CouchDB.'
    $q.notify({ type: 'negative', message: 'Error al publicar el anuncio' })
  } finally {
    publicando.value = false
  }
}
</script>

<style scoped>
.sticky-card {
  position: sticky;
  top: 88px;
}
</style>
