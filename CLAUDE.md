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
├── page.js               (571 L)  UI del formulario + DEMO_DATA (semilla con datos de Rolo) + loader JSON/docx
├── api/generate/route.js (814 L)  EL núcleo: construye el docx con `docx`, i18n inline, mapas de género
└── i18n.js               (255 L)  traducciones de la UI (ES/EN/FR)
```

## Contrato del API
- `POST /api/generate`, body = JSON, devuelve `.docx` (attachment `GENERALES.docx`). `lang` default `'es'`.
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
- **10 secciones**; sec 9 es el bloque INM extendido (toggle `showMigra`: hijos, escolaridad, complexión, señas…),
  sec 10 fideicomisarios sustitutos (`showFidei`). Las referencias (sec 7-8) se activan por trámite (`showRef1/2`).

## Seguridad
- Sin secretos en el repo (verificado). Sin `.env` con tokens.
- Boundary: la app genera el docx; **el submit/firma es humano**. La IA no teclea en portal bancario vivo.

## Estado
- Última: `7252dd3` (fix de género). `main` sincronizado con origin. Sin cambios pendientes.
