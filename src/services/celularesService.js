import axios from 'axios'

const BASE = (import.meta.env.VITE_COUCHDB_URL || '/couchdb').replace(/\/$/, '')
const DB = import.meta.env.VITE_COUCHDB_DB || 'fpi-imagenes'
const USER = import.meta.env.VITE_COUCHDB_USER || ''
const PASS = import.meta.env.VITE_COUCHDB_PASS || ''

const api = axios.create({
  baseURL: `${BASE}/${DB}`,
  timeout: 20000,
})

if (USER) {
  api.defaults.auth = { username: USER, password: PASS }
}

// Compatibilidad con PouchDB-server en modo admin-party: si las credenciales
// no aplican, reintentar una vez sin Authorization.
api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const cfg = error?.config
    if (error?.response?.status === 401 && cfg && !cfg.__retriedNoAuth && USER) {
      cfg.__retriedNoAuth = true
      // PouchDB-server en modo admin-party rechaza Basic Auth: después del primer
      // 401 desactivamos auth para no repetir el round-trip en cada petición.
      api.defaults.auth = null
      const headers = { ...(cfg.headers || {}) }
      delete headers.Authorization
      delete headers.authorization
      return api.request({ ...cfg, headers, auth: null })
    }
    return Promise.reject(error)
  },
)

function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.readAsDataURL(file)
  })
}

function buildImageUrls(doc) {
  const baseDocUrl = `${BASE}/${DB}/${encodeURIComponent(doc._id)}`
  const fromAttachments = Object.keys(doc._attachments || {}).map((name) => {
    return `${baseDocUrl}/${encodeURIComponent(name)}?rev=${encodeURIComponent(doc._rev || '')}`
  })
  const fromArray = Array.isArray(doc.imagenes)
    ? doc.imagenes.filter((x) => typeof x === 'string' && x)
    : []
  const legacy = [doc.imagen, doc.image].filter((x) => typeof x === 'string' && x)
  // Evitar duplicados manteniendo orden
  return [...new Set([...fromAttachments, ...fromArray, ...legacy])]
}

function normalizarDoc(doc) {
  const imagenes = buildImageUrls(doc)
  return {
    id: doc._id,
    _id: doc._id,
    _rev: doc._rev,
    titulo: doc.titulo || doc.tituloAnuncio || doc.nombre || 'Sin título',
    marca: doc.marca || '',
    modelo: doc.modelo || '',
    sistema: doc.sistema || doc.sistemaOperativo || doc.os || '',
    pantalla: doc.pantalla || '',
    precio: Number(doc.precio ?? 0),
    estado: doc.estado || 'Usado',
    descripcion: doc.descripcion || '',
    vendedor: doc.vendedor || doc.nombreVendedor || '',
    telefono: doc.telefono || doc.contacto || '',
    fecha: doc.fecha || doc.fechaCreacion || doc.createdAt || null,
    imagenes,
    imagen: imagenes[0] || '',
    raw: doc,
  }
}

export async function obtenerAnuncios() {
  try {
    const { data } = await api.get('/_all_docs', {
      params: { include_docs: true, descending: true },
    })
    const rows = Array.isArray(data?.rows) ? data.rows : []
    return rows
      .map((r) => r.doc)
      .filter((doc) => doc && !String(doc._id || '').startsWith('_design/'))
      .filter((doc) => doc.type === 'celular' || doc.marca || doc.titulo || doc.tituloAnuncio)
      .map(normalizarDoc)
  } catch (error) {
    console.error('Error obteniendo anuncios:', error)
    throw error
  }
}

export async function obtenerAnuncioPorId(id) {
  try {
    const { data } = await api.get(`/${encodeURIComponent(id)}`)
    return normalizarDoc(data)
  } catch (error) {
    console.error('Error obteniendo anuncio por id:', error)
    throw error
  }
}

export async function subirFoto(docId, rev, archivo, index = 0) {
  const nombreSeguro = (archivo?.name || `foto-${index + 1}.jpg`).replace(/[^\w.\-]/g, '_')
  const attachmentName = `foto_${Date.now()}_${index}_${nombreSeguro}`
  const contentType = archivo?.type || 'image/jpeg'
  const { data } = await api.put(
    `/${encodeURIComponent(docId)}/${encodeURIComponent(attachmentName)}`,
    archivo,
    {
      params: { rev },
      headers: { 'Content-Type': contentType },
    },
  )
  return data.rev
}

export async function crearAnuncio(datos, archivosFotos = []) {
  try {
    const now = new Date().toISOString()
    const doc = {
      type: 'celular',
      titulo: datos.titulo?.trim() || '',
      marca: datos.marca || '',
      modelo: datos.modelo?.trim() || '',
      sistema: datos.sistema || '',
      pantalla: datos.pantalla?.trim() || '',
      precio: Number(datos.precio || 0),
      estado: datos.estado || 'Usado',
      descripcion: datos.descripcion?.trim() || '',
      vendedor: datos.vendedor?.trim() || '',
      telefono: datos.telefono?.trim() || '',
      fecha: now,
      createdAt: now,
      imagenes: [],
    }

    const createRes = await api.post('', doc)
    let docId = createRes.data.id
    let rev = createRes.data.rev

    const archivos = Array.from(archivosFotos || []).filter(Boolean)
    for (let i = 0; i < archivos.length; i++) {
      rev = await subirFoto(docId, rev, archivos[i], i)
    }

    // Si no se pudieron subir adjuntos (o para fallback), intentar guardar previews en doc
    // No sobrescribimos adjuntos; solo garantizamos que el doc sea legible.
    if (archivos.length > 0) {
      try {
        const { data: latest } = await api.get(`/${encodeURIComponent(docId)}`)
        docId = latest._id
        rev = latest._rev
      } catch {
        // ignorar
      }
    }

    // Fallback: si no hay attachments por algún motivo, guardar dataURLs (limitado)
    const { data: finalDoc } = await api.get(`/${encodeURIComponent(docId)}`)
    if (!finalDoc._attachments && archivos.length > 0) {
      const previews = []
      for (const f of archivos.slice(0, 4)) {
        try { previews.push(await toDataUrl(f)) } catch { /* ignore */ }
      }
      if (previews.length) {
        await api.put(`/${encodeURIComponent(docId)}`, { ...finalDoc, imagenes: previews })
      }
    }

    return { id: docId, rev }
  } catch (error) {
    console.error('Error creando anuncio:', error)
    throw error
  }
}

export const celularesService = {
  obtenerAnuncios,
  obtenerAnuncioPorId,
  crearAnuncio,
  subirFoto,
}

export default celularesService
