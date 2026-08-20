# generalesgen — Contexto de proyecto (HO de la app)

Generador de la hoja **"Información General del Cliente"**. Entra un **JSON**, sale un **.docx** trilingüe (ES/EN/FR).
Repo: `github.com/Pvrolomx/generalesgen` (org **Pvrolomx**). Ruta canónica local: `C:\Users\pvrol\Desktop\Ofertagen\generalesgen`.

> **Dos documentos, dos propósitos:**
> - **Este `CLAUDE.md`** = mantener/operar la APP (repo, correr, deploy, código, bugs).
> - **`D:\_Flojo_Estrategico\Apps_de_Llenado\generalesgen.md`** = ALIMENTARLA (schema exacto, enums, vicios, curl). Consúltalo para el contrato de datos.

## Stack
| | |
|---|---|
| Framework | **Next.js 14.2.3** (App Router, runtime **nodejs** en la ruta API por `docx`) |
| Lenguaje | **JavaScript** (NO TypeScript) |
| Genera docx | **docx ^9.6.1** (+ `jszip`) |
| UI | React 18 + estilos inline (sin Tailwind en runtime) |
| Gestor | npm |

## Correr
```
preview_start name=generalesgen        # puerto 3000 (vía .claude/launch.json en Desktop\Ofertagen)
# o headless:
cd generalesgen && npm install && npm run dev -- -p 3000
```

## Estructura (toda la lógica en app/)
```
app/
├── page.js               (~760 L) UI del formulario + DEMO_DATA (semilla con datos de Rolo) + loader JSON/docx
├── api/generate/route.js (~990 L) EL núcleo: construye el docx con `docx`, i18n inline, mapas de género
├── lib/notarial.js       (~170 L) pre-cocinado notarial: deletreo, número→letras, fecha→letras
└── i18n.js               (~310 L) traducciones de la UI (ES/EN/FR)
```

## Doble salida (2026-08-17)
Dos documentos del MISMO formulario, cada uno con su botón:
- **Ficha Externa** (`profile:'externo'`, alias `'notarial'`) — para broker, closing coordinator y
  notaría. Generales + **resumen** del inmueble (condominio, unidad, ubicación). **Oculta** el clúster
  bancario/KYC, los identificadores registrales (predial, catastral, folio real), los antecedentes y el cierre.
- **Canónico de Cierre** (`profile:'canonico'`) — SSOT interno. Todo lo activado + los números deletreados.
- `profile:'bancario'` sigue igual que antes (lean + clúster financiero), sin antecedentes ni deletreo.

**Pre-cocinado notarial** (`app/lib/notarial.js`, regla de Rolo: en escritura TODO número se deletrea):
- `deletreoNotarial()` → **código + deletreo entre paréntesis, separado por comas**, listo para pegar:
  `"AC536054"` → `"AC536054 (a, ce, cinco, tres, seis, cero, cinco, cuatro)"`.
  Convención fonética fijada por Rolo (2026-08-17): **R = "erre" · V = "uve" · W = "doble uve"**.
  (`deletrear()` devuelve solo las partes, sin el código ni los paréntesis.)
- `montoALetras()` / `montoFormateado()` / `bloqueMonto()` → **misma convención que OfertaGen**
  (`Repos/Ofertagen/src/lib/core/num2words.js`): nombre largo de moneda + `00/100` + sufijo.
  `350000 USD` → `"$350,000.00 USD (trescientos cincuenta mil dólares estadounidenses 00/100 USD)"`;
  MXN usa sufijo `M.N.`. Apocopa ("un peso", "veintiún pesos") y **rige "de" en millón exacto**
  ("un millón **de** pesos"), pero no si hay resto ("dos millones setecientos cincuenta mil dólares").
  ⚠ **OfertaGen NO tiene la regla del "de"** — ahí `$2,000,000 USD` sale "dos millones dólares
  estadounidenses". Divergencia conocida, pendiente de decidir si se corrige allá.
- `fechaALetras()` → `"27/04/1966"` → `"veintisiete de abril de mil novecientos sesenta y seis"`.
- `derivarNotariales(data)` los inyecta como `<clave>_spelled` / `<clave>_letras` /
  `<clave>_completo` (montos: cifra + letra) en el JSON incrustado.
  **Se recalculan SIEMPRE** y se purgan los que vengan en el JSON cargado: un RFC corregido no puede
  arrastrar su deletreo viejo escondido en el XML. Se imprimen solo en el canónico; el round-trip los
  guarda en los tres perfiles. El mismo módulo se importa en `page.js` para la vista previa en vivo.

## Contrato del API
- `POST /api/generate`, body = JSON, devuelve `.docx` (attachment `GENERALES.docx`). `lang` default `'es'`.
- `profile`: `'externo'`/`'notarial'` (default) · `'bancario'` · `'canonico'`.
- **Round-trip:** el servidor incrusta el JSON completo en `docProps/custom.xml → generalesgen_data`
  (route.js:~779). Por eso el .docx se puede **recargar** en la UI para editar. Verificación: re-extraer y contar claves.
- Schema completo (60+ claves, enums exactos, condicionales, toggles `show*`) → ver la ficha en `_Flojo_Estrategico\Apps_de_Llenado\generalesgen.md`.

## Deploy
- Rama **`main`** → **Vercel despliega a producción directo** (un push a main = live, NO preview).
  **Protocolo Castle: NO push a main sin OK explícito de Rolo.**

## Gotchas / cosas que romperías sin saber
- **Concordancia de género por `sexo`:** `GENDERED_OCCUPATION` (route.js ~317) y el mapa de estado civil declinan
  Empleada/o, Jubilada/o, Casada/o. **Si agregas un enum de ocupación, agrega también sus formas M/F**, o saldrá
  en masculino para mujeres. *(Bug histórico: faltaba `Employed`; corregido 2026-07-17, commit `7252dd3`. Solo salía
  con la primera mujer con ocupación activa — Claudia.)*
- **Strings fijos del emisor** inyectados server-side (NO van en el JSON): pie "Lic. Rolando Romero García ·
  Cédula Prof. 5255863 · expatadvisormx.com". Es identidad fija de Rolo.
- **Clave trampa:** `positionInCompany`, NO `position`.
- **Enum inventado rompe en SILENCIO** (sale mal sin error). Copia los valores exactos de la ficha, no adivines.
- **NO correr `npm run build` con el dev server encendido:** el build pisa `.next` y el dev server
  empieza a dar 404 en sus chunks — React deja de hidratar y la UI parece muerta (los botones no
  responden) aunque el código esté bien. Las rutas del API siguen contestando 200, así que engaña.
  Se arregla reiniciando el dev server.
- **Falso positivo al verificar por substring:** buscar el valor `123456` (folio real) en el XML da
  positivo aunque no se imprima — es subcadena del pasaporte `A12345678`. **Verificar por ETIQUETA**
  (`'Folio Real'`), no por valor numérico.
- **17 secciones**; sec 9 es el bloque INM extendido (toggle `showMigra`: hijos, escolaridad, complexión, señas…),
  sec 10 fideicomisarios sustitutos (`showFidei`). Las referencias (sec 7-8) se activan por trámite (`showRef1/2`).

## Seguridad
- Sin secretos en el repo (verificado). Sin `.env` con tokens.
- Boundary: la app genera el docx; **el submit/firma es humano**. La IA no teclea en portal bancario vivo.

## Estado
- Última: `7252dd3` (fix de género). `main` sincronizado con origin. Sin cambios pendientes.
