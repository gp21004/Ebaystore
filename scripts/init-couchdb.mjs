#!/usr/bin/env node
/**
 * Inicializa CouchDB/PouchDB-server para TiendaCellPhone.
 * Crea bases, habilita CORS e inserta datos de prueba si está vacía.
 * Soporta modo admin-party (sin auth) y modo con credenciales.
 */
import fs from 'node:fs'
import path from 'node:path'

function loadEnv(file) {
  if (!fs.existsSync(file)) return
  const text = fs.readFileSync(file, 'utf8')
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m) continue
    const key = m[1]
    let val = m[2]
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1)
    if (!process.env[key]) process.env[key] = val
  }
}

const root = path.resolve(process.cwd())
loadEnv(path.join(root, '.env'))

const target = process.env.VITE_COUCHDB_PROXY_TARGET || 'http://127.0.0.1:5984'
const db = process.env.VITE_COUCHDB_DB || 'fpi-imagenes'
const user = process.env.VITE_COUCHDB_USER || ''
const pass = process.env.VITE_COUCHDB_PASS || ''

function headers(withAuth) {
  const h = { 'Content-Type': 'application/json' }
  if (withAuth && user) h.Authorization = 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64')
  return h
}

async function req(url, options = {}, withAuth = true) {
  const res = await fetch(url, { ...options, headers: { ...headers(withAuth), ...(options.headers || {}) } })
  const text = await res.text()
  let body
  try { body = text ? JSON.parse(text) : null } catch { body = text }
  return { ok: res.ok, status: res.status, body }
}

async function reqAuto(url, options = {}) {
  let r = await req(url, options, true)
  if (r.status === 401 && user) r = await req(url, options, false) // admin party fallback
  return r
}

async function ensureDb(name) {
  const r = await reqAuto(`${target}/${encodeURIComponent(name)}`, { method: 'PUT' })
  if (r.ok || r.status === 412) { console.log(`db ok: ${name} (${r.status})`); return }
  throw new Error(`No se pudo crear ${name}: ${r.status} ${JSON.stringify(r.body)}`)
}

async function setConfig(section, key, value) {
  const url = `${target}/_node/_local/_config/${encodeURIComponent(section)}/${encodeURIComponent(key)}`
  let r = await reqAuto(url, { method: 'PUT', body: JSON.stringify(value) })
  if (r.status === 404) {
    // pouchdb-server config path
    r = await reqAuto(`${target}/_config/${encodeURIComponent(section)}/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify(value) })
  }
  console.log(`config ${section}/${key}: ${r.status}`)
}

async function seedIfEmpty() {
  const all = await reqAuto(`${target}/${encodeURIComponent(db)}/_all_docs?limit=1`)
  if (!all.ok) throw new Error(`No se pudo leer ${db}: ${all.status} ${JSON.stringify(all.body)}`)
  if ((all.body?.total_rows || 0) > 0) { console.log(`seed omitido: ${db} ya tiene documentos`); return }
  const now = new Date().toISOString()
  const docs = [
    { _id: 'cel-001-samsung-s24', type: 'celular', titulo: 'Samsung Galaxy S24 256GB', marca: 'Samsung', modelo: 'Galaxy S24', sistema: 'Android', pantalla: '6.2 pulgadas', precio: 799, estado: 'Nuevo', descripcion: 'Equipo nuevo, sellado, con garantía de fábrica y carga rápida.', vendedor: 'TiendaCellPhone', telefono: '7000-0001', fecha: now, imagenes: ['https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=1000&q=80'] },
    { _id: 'cel-002-iphone-14', type: 'celular', titulo: 'iPhone 14 128GB', marca: 'Apple', modelo: 'iPhone 14', sistema: 'iOS', pantalla: '6.1 pulgadas', precio: 650, estado: 'Usado', descripcion: 'Excelente estado, batería al 89%, incluye caja y cable.', vendedor: 'TiendaCellPhone', telefono: '7000-0002', fecha: now, imagenes: ['https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=1000&q=80'] },
    { _id: 'cel-003-xiaomi-redmi', type: 'celular', titulo: 'Xiaomi Redmi Note 13 Pro', marca: 'Xiaomi', modelo: 'Redmi Note 13 Pro', sistema: 'Android', pantalla: '6.67 pulgadas', precio: 320, estado: 'Nuevo', descripcion: 'Cámara 200MP, pantalla AMOLED, ideal para fotos y redes.', vendedor: 'TiendaCellPhone', telefono: '7000-0003', fecha: now, imagenes: ['https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=1000&q=80'] },
  ]
  const r = await reqAuto(`${target}/${encodeURIComponent(db)}/_bulk_docs`, { method: 'POST', body: JSON.stringify({ docs }) })
  if (!r.ok) throw new Error(`Seed falló: ${r.status} ${JSON.stringify(r.body)}`)
  console.log(`seed ok: ${docs.length} documentos`)
}

async function main() {
  console.log(`CouchDB target: ${target}`)
  const up = await reqAuto(`${target}/`)
  if (!up.ok) throw new Error(`CouchDB no accesible: ${up.status} ${JSON.stringify(up.body)}`)
  console.log(`couchdb: ${up.body?.version || up.body?.express_pouchdb || 'ok'}`)
  for (const name of ['_users', '_replicator', '_global_changes', db]) {
    await ensureDb(name).catch((e) => console.log(`warn ${name}: ${e.message}`))
  }
  for (const [s, k, v] of [['chttpd','enable_cors','true'],['cors','origins','*'],['cors','credentials','true'],['cors','methods','GET, PUT, POST, HEAD, DELETE'],['cors','headers','accept, authorization, content-type, origin, referer'],['httpd','enable_cors','true']]) {
    await setConfig(s, k, v).catch((e) => console.log(`warn config: ${e.message}`))
  }
  await seedIfEmpty()
  console.log('Inicialización completada.')
}

main().catch((err) => { console.error(err.message || err); process.exit(1) })
