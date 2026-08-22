// ─── PRE-COCINADO NOTARIAL ───────────────────────────────────────────
// Regla de Rolo: en escritura, TODO número se deletrea — pasaportes, CURP,
// RFC, INE, folios, cuentas prediales. Excepciones: transcripciones
// verbatim y correos electrónicos (esos NO se deletrean).
//
// Dos operaciones distintas, no confundirlas:
//   · deletrear()    → identificadores alfanuméricos, carácter por carácter
//                      ("ROGR800101XYZ" → "erre o ge erre ocho cero cero uno…")
//   · montoALetras() → cantidades, como número cardinal
//                      (350000 → "trescientos cincuenta mil dólares 00/100")

// ─── Deletreo fonético ───────────────────────────────────────────────
// Convención fonética de Rolo: R = "erre" (no "ere").
const LETRAS = {
  a: 'a',  b: 'be',   c: 'ce',   d: 'de',  e: 'e',    f: 'efe',
  g: 'ge', h: 'hache', i: 'i',   j: 'jota', k: 'ka',  l: 'ele',
  m: 'eme', n: 'ene', 'ñ': 'eñe', o: 'o',  p: 'pe',   q: 'cu',
  r: 'erre', s: 'ese', t: 'te',  u: 'u',   v: 'uve',  w: 'doble uve',
  x: 'equis', y: 'ye', z: 'zeta',
}
const DIGITOS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve']
const SEPARADORES = { '-': 'guion', '/': 'diagonal' }

/** Partes fonéticas de un identificador, separadas por coma. */
export function deletrear(valor) {
  if (valor == null) return ''
  const s = String(valor).trim()
  if (!s) return ''
  const out = []
  for (const ch of s.toLowerCase()) {
    if (ch >= '0' && ch <= '9') out.push(DIGITOS[Number(ch)])
    else if (LETRAS[ch]) out.push(LETRAS[ch])
    else if (SEPARADORES[ch]) out.push(SEPARADORES[ch])
    // espacios y puntuación restante: separan, no se pronuncian
  }
  return out.join(', ')
}

/**
 * Forma lista para pegar en la escritura: el código seguido de su deletreo
 * entre paréntesis — `AC536054 (a, ce, cinco, tres, seis, cero, cinco, cuatro)`.
 */
export function deletreoNotarial(valor) {
  const partes = deletrear(valor)
  if (!partes) return ''
  return String(valor).trim() + ' (' + partes + ')'
}

// ─── Número a letras (español) ───────────────────────────────────────
const CARDINALES = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve',
  'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
  'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro',
  'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve',
]
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']
const CENTENAS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos',
                  'seiscientos', 'setecientos', 'ochocientos', 'novecientos']

function menorMil(n) {
  if (n < 30) return CARDINALES[n]
  if (n < 100) {
    const d = DECENAS[Math.floor(n / 10)]
    const u = n % 10
    return u ? d + ' y ' + CARDINALES[u] : d
  }
  if (n === 100) return 'cien'
  const c = CENTENAS[Math.floor(n / 100)]
  const r = n % 100
  return r ? c + ' ' + menorMil(r) : c
}

// "uno" se apocopa a "un" delante de mil/millones: veintiún mil, treinta y un mil.
function apocopar(s) {
  return s.replace(/veintiuno$/, 'veintiún').replace(/(^|\s)uno$/, '$1un')
}

/** Convierte un entero a su forma cardinal en español. */
export function numeroALetras(valor) {
  const n = Math.floor(Math.abs(Number(valor) || 0))
  if (n === 0) return 'cero'
  if (n >= 1e12) return String(n) // fuera de rango notarial razonable

  const partes = []
  const millones = Math.floor(n / 1e6)
  const resto = n % 1e6
  const miles = Math.floor(resto / 1000)
  const unidades = resto % 1000

  if (millones === 1) partes.push('un millón')
  else if (millones > 1) partes.push(apocopar(numeroALetras(millones)) + ' millones')

  if (miles === 1) partes.push('mil')
  else if (miles > 1) partes.push(apocopar(menorMil(miles)) + ' mil')

  if (unidades > 0) partes.push(menorMil(unidades))

  return partes.join(' ')
}

// Convención de la casa, tomada de OfertaGen (src/lib/core/num2words.js) para
// que las dos apps digan lo mismo: el nombre largo de la moneda y su sufijo.
const MONEDAS = {
  USD: { sing: 'dólar estadounidense', plur: 'dólares estadounidenses', simbolo: '$', sufijo: 'USD' },
  MXN: { sing: 'peso',  plur: 'pesos',  simbolo: '$', sufijo: 'M.N.' },
  CAD: { sing: 'dólar canadiense', plur: 'dólares canadienses', simbolo: '$', sufijo: 'CAD' },
  EUR: { sing: 'euro',  plur: 'euros',  simbolo: '€', sufijo: 'EUR' },
}

function partes(valor) {
  if (valor == null || valor === '') return null
  const limpio = String(valor).replace(/[^0-9.,-]/g, '').replace(/,/g, '')
  const num = Number(limpio)
  if (!isFinite(num) || limpio === '') return null
  const entero = Math.floor(Math.abs(num))
  return { num: Math.abs(num), entero, centavos: Math.round((Math.abs(num) - entero) * 100) }
}

/**
 * Cantidad en letras con la fracción de centavos y el sufijo de moneda que
 * exige el uso notarial:
 *   350000 USD  → "trescientos cincuenta mil dólares estadounidenses 00/100 USD"
 *   6300000 MXN → "seis millones trescientos mil pesos 00/100 M.N."
 * Tolera "$350,000.00 USD" y demás ruido de captura.
 */
export function montoALetras(valor, moneda = 'USD') {
  const p = partes(valor)
  if (!p) return ''
  const m = MONEDAS[moneda] || MONEDAS.USD
  const palabra = p.entero === 1 ? m.sing : m.plur
  const frac = String(p.centavos).padStart(2, '0')

  // El cardinal se apocopa delante del sustantivo: "un peso", "veintiún pesos".
  const letras = apocopar(numeroALetras(p.entero))
  // Millón exacto rige "de": "un millón DE pesos" — pero no si hay resto
  // ("dos millones setecientos cincuenta mil dólares", sin "de").
  const nexo = /mill(ón|ones)$/.test(letras) ? ' de ' : ' '

  return letras + nexo + palabra + ' ' + frac + '/100 ' + m.sufijo
}

/** Cifra con separadores y dos decimales: 350000 USD → "$350,000.00 USD". */
export function montoFormateado(valor, moneda = 'USD') {
  const p = partes(valor)
  if (!p) return ''
  const m = MONEDAS[moneda] || MONEDAS.USD
  const cifra = p.num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return m.simbolo + cifra + ' ' + m.sufijo
}

/**
 * Bloque completo listo para pegar, cifra y letra:
 * "$350,000.00 USD (trescientos cincuenta mil dólares estadounidenses 00/100 USD)"
 */
export function bloqueMonto(valor, moneda = 'USD') {
  const cifra = montoFormateado(valor, moneda)
  if (!cifra) return ''
  return cifra + ' (' + montoALetras(valor, moneda) + ')'
}

// ─── Fecha a letras ──────────────────────────────────────────────────
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
               'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** "27/04/1966" o "1966-04-27" → "veintisiete de abril de mil novecientos sesenta y seis". */
export function fechaALetras(valor) {
  if (!valor) return ''
  const s = String(valor).trim()
  let d, m, a
  let mm = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/)       // DD/MM/AAAA
  if (mm) { d = +mm[1]; m = +mm[2]; a = +mm[3] }
  else {
    mm = s.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/)          // AAAA-MM-DD
    if (mm) { a = +mm[1]; m = +mm[2]; d = +mm[3] }
  }
  if (!d || !m || !a || m < 1 || m > 12) return ''
  return numeroALetras(d) + ' de ' + MESES[m - 1] + ' de ' + numeroALetras(a)
}

// ─── Derivación en bloque ────────────────────────────────────────────
// Qué campo se pre-cocina y cómo. El sufijo distingue la operación:
//   _spelled = deletreo carácter por carácter · _letras = cardinal / fecha.
const DELETREAR = [
  'curp', 'rfc', 'ssn', 'idNumber', 'migraDocNumber',
  'predialAccount', 'cadastralKey', 'folioReal', 'unitNumber',
  'antecedentDeedNumber', 'antecedentNotaryNumber',
  'trustContractNumber', 'notaryNumber',
  'accountNumber', 'clabe', 'aba', 'swift',
]
const FECHAS = ['dob', 'antecedentDate']

// ─── ¿Es un identificador, o es una nota? ────────────────────────────
// El deletreo es para CÓDIGOS. Cuando el dato todavía no existe, el campo
// suele traer una nota en su lugar ("Pendiente homoclave (Tramitado en SAT
// GDL)") y deletrearla escupe basura en el documento:
//   "RFC Pendiente homoclave … en letra … (pe, e, ene, de, i, e, e…"
// Por eso solo se deletrea lo que TIENE FORMA de identificador; lo demás
// simplemente no genera su fila "en letra".
const FORMA = {
  rfc:   /^([A-ZÑ&]{3}|[A-ZÑ&]{4})\d{6}[A-Z\d]{3}$/i,   // 12 (moral) o 13 (física)
  curp:  /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z\d]\d$/i,       // 18
  ssn:   /^\d{3}-?\d{2}-?\d{4}$/,
  clabe: /^\d{18}$/,
  aba:   /^\d{9}$/,
  swift: /^[A-Z]{6}[A-Z\d]{2}([A-Z\d]{3})?$/i,          // 8 u 11
}
// Para el resto (pasaportes, folios reales, cuentas prediales, claves
// catastrales…) no hay un formato único, así que se pide lo mínimo que
// separa un código de una frase: sin espacios y con al menos un dígito.
// "AC536054" pasa · "17,779" pasa · "Pendiente" no · "En trámite" no.
const FORMA_GENERICA = /^[A-Za-z0-9][A-Za-z0-9\-/.,]*$/

function esIdentificador(campo, valor) {
  const v = String(valor == null ? '' : valor).trim()
  if (!v) return false
  const estricta = FORMA[campo]
  if (estricta) return estricta.test(v)
  return FORMA_GENERICA.test(v) && /\d/.test(v)
}

/**
 * Devuelve SOLO los campos derivados, recalculados desde los valores
 * actuales. Se recalculan siempre (nunca se confía en los que vengan en
 * el JSON cargado), para que un valor corregido no arrastre su deletreo viejo.
 */
export function derivarNotariales(data = {}) {
  const out = {}
  for (const k of DELETREAR) {
    const v = data[k]
    if (esIdentificador(k, v)) out[k + '_spelled'] = deletreoNotarial(v)
  }
  for (const k of FECHAS) {
    const v = data[k]
    if (v && String(v).trim()) {
      const letras = fechaALetras(v)
      if (letras) out[k + '_letras'] = letras
    }
  }
  // Montos: la letra por separado y el bloque cifra+letra listo para pegar.
  for (const [k, moneda] of [['priceUSD', 'USD'], ['priceMXN', 'MXN']]) {
    const v = data[k]
    if (v && String(v).trim()) {
      out[k + '_letras'] = montoALetras(v, moneda)
      out[k + '_completo'] = bloqueMonto(v, moneda)
    }
  }
  return out
}
