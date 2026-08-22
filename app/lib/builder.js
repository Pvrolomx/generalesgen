// ─── ARMADO DEL DOCUMENTO (JSON → .docx) ─────────────────────────────
// El núcleo de GeneralesGen vive FUERA de la ruta API a propósito: así lo
// importan por igual la ruta de Next (app/api/generate/route.js) y los
// scripts headless de lote (generar_*.mjs), sin arrastrar dependencias de
// Next al mundo Node puro. Este módulo solo depende de `docx` y de
// notarial.js — no importa nada de 'next/*'.
//
// Exporta:
//   buildDocument(data, lang)   → el Document de docx, listo para Packer
//   collectCatalogWarnings(data) → claves de catálogo inválidas, para avisar
//                                  en corridas headless antes de empaquetar
import {
  Document, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, BorderStyle, WidthType, ShadingType, VerticalAlign,
} from 'docx'
import { derivarNotariales } from './notarial.js'



// ─── INLINE i18n (ES / EN / FR) ──────────────────────────────────────
const TRANSLATIONS = {
  sec1: { es:'1. INFORMACIÓN PERSONAL', en:'1. PERSONAL INFORMATION', fr:'1. INFORMATIONS PERSONNELLES' },
  sec2: { es:'2. DOCUMENTOS DE IDENTIFICACIÓN', en:'2. IDENTIFICATION DOCUMENTS', fr:"2. DOCUMENTS D'IDENTIFICATION" },
  sec3: { es:'3. IDENTIFICADORES FISCALES', en:'3. TAX IDENTIFIERS', fr:'3. IDENTIFIANTS FISCAUX' },
  sec4: { es:'4. INFORMACIÓN DE CONTACTO', en:'4. CONTACT INFORMATION', fr:'4. COORDONNÉES' },
  sec5: { es:'5. DOMICILIO', en:'5. ADDRESS', fr:'5. ADRESSE' },
  sec6: { es:'6. OCUPACIÓN / PROFESIÓN', en:'6. OCCUPATION / PROFESSION', fr:'6. PROFESSION' },
  sec6emp: { es:'6. OCUPACIÓN / EMPRESA', en:'6. OCCUPATION / COMPANY', fr:'6. PROFESSION / ENTREPRISE' },
  sec6noemp: { es:'6. OCUPACIÓN', en:'6. OCCUPATION', fr:'6. PROFESSION' },
  sec7: { es:'7. REFERENCIA PERSONAL 1', en:'7. PERSONAL REFERENCE 1', fr:'7. RÉFÉRENCE PERSONNELLE 1' },
  sec8: { es:'8. REFERENCIA PERSONAL 2', en:'8. PERSONAL REFERENCE 2', fr:'8. RÉFÉRENCE PERSONNELLE 2' },
  sec9: { es:'9. FORMATO BÁSICO — MIGRACIÓN / INM', en:'9. INM BASIC FORM — MIGRATION', fr:'9. FORMULAIRE DE BASE — MIGRATION / INM' },
  sec10: { es:'10. FIDEICOMISARIO(S) SUSTITUTO(S)', en:'10. SUBSTITUTE TRUST BENEFICIARY(IES)', fr:'10. BÉNÉFICIAIRE(S) SUBSTITUT(S) DE LA FIDUCIE' },
  firstName:       { es:'Nombre(s)', en:'First Name(s)', fr:'Prénom(s)' },
  lastName:        { es:'Apellido(s)', en:'Last Name(s)', fr:'Nom(s) de famille' },
  dob:             { es:'Fecha de Nacimiento', en:'Date of Birth', fr:'Date de naissance' },
  pob:             { es:'Lugar de Nacimiento', en:'Place of Birth', fr:'Lieu de naissance' },
  nationality:     { es:'Nacionalidad', en:'Nationality', fr:'Nationalité' },
  maritalStatus:   { es:'Estado Civil', en:'Marital Status', fr:'État civil' },
  maritalRegime:   { es:'Régimen Matrimonial', en:'Marital Regime', fr:'Régime matrimonial' },
  spouseName:      { es:'Nombre del Cónyuge', en:'Spouse Name', fr:'Nom du conjoint/de la conjointe' },
  idType:          { es:'Tipo de Identificación', en:'ID Type', fr:"Type d'identification" },
  idNumber:        { es:'Número de Documento', en:'ID Number', fr:'Numéro de document' },
  idIssued:        { es:'Fecha de Emisión', en:'Date Issued', fr:'Date de délivrance' },
  idExpiry:        { es:'Fecha de Vencimiento', en:'Expiration Date', fr:"Date d'expiration" },
  idIssuingAuth:   { es:'Autoridad Emisora', en:'Issuing Authority', fr:'Autorité émettrice' },
  legalStatus:     { es:'Condición Migratoria en México', en:'Legal Status in Mexico', fr:'Statut migratoire au Mexique' },
  migraDocNumber:  { es:'No. Documento Migratorio', en:'Migration Document No.', fr:'No. document migratoire' },
  curpLabel:       { es:'CURP', en:'CURP', fr:'CURP' },
  rfcLabel:        { es:'RFC', en:'RFC', fr:'RFC' },
  ssnUS:           { es:'Núm. Seguro Social (SSN)', en:'Social Security Number (SSN)', fr:"Numéro d'assurance (SSN)" },
  email:           { es:'Correo electrónico', en:'Email', fr:'Courriel' },
  cellPhone:       { es:'Celular', en:'Cell Phone', fr:'Cellulaire' },
  homePhone:       { es:'Tel. Casa', en:'Home Phone', fr:'Tél. domicile' },
  addressMX:       { es:'Domicilio en México', en:'Address in Mexico', fr:'Adresse au Mexique' },
  addressAbroad:   { es:'Domicilio en el Extranjero', en:'Address Abroad', fr:"Adresse à l'étranger" },
  employmentStatus:{ es:'Situación Laboral', en:'Employment Status', fr:'Situation professionnelle' },
  occupationDetail:{ es:'Ocupación', en:'Occupation', fr:'Profession' },
  position:        { es:'Puesto', en:'Position', fr:'Poste' },
  companyName:     { es:'Nombre de la Empresa', en:'Company Name', fr:"Nom de l'entreprise" },
  companyType:     { es:'Tipo de Empresa', en:'Type of Company', fr:"Type d'entreprise" },
  companyPhone:    { es:'Tel. Empresa', en:'Company Phone', fr:'Tél. entreprise' },
  companyAddress:  { es:'Domicilio Empresa', en:'Company Address', fr:"Adresse de l'entreprise" },
  refName:         { es:'Nombre', en:'Name', fr:'Nom' },
  refPhone:        { es:'Teléfono', en:'Phone', fr:'Téléphone' },
  refAddress:      { es:'Domicilio', en:'Address', fr:'Adresse' },
  sexo:            { es:'Sexo', en:'Sex', fr:'Sexe' },
  numHijos:        { es:'Número de hijos', en:'No. of Children', fr:"Nombre d'enfants" },
  idiomaMaterno:   { es:'Idioma materno', en:'Native Language', fr:'Langue maternelle' },
  hablaEspanol:    { es:'¿Habla español?', en:'Speaks Spanish?', fr:'Parle espagnol?' },
  religion:        { es:'Religión', en:'Religion', fr:'Religion' },
  raza:            { es:'Raza', en:'Race', fr:'Race' },
  escolaridad:     { es:'Nivel de estudios', en:'Education Level', fr:"Niveau d'études" },
  areaConocimiento:{ es:'Área de conocimiento', en:'Field of Study', fr:"Domaine d'études" },
  labelEstatura:   { es:'Estatura (m)', en:'Height (m)', fr:'Taille (m)' },
  complexion:      { es:'Complexión', en:'Build', fr:'Corpulence' },
  labelPeso:       { es:'Peso (kg)', en:'Weight (kg)', fr:'Poids (kg)' },
  senas:           { es:'Señas particulares', en:'Distinguishing marks', fr:'Signes particuliers' },
  paisAnterior:    { es:'País de residencia anterior', en:'Prior country of residence', fr:'Pays de résidence antérieur' },
  tipoPoblacion:   { es:'Tipo de población', en:'Type of area', fr:'Type de localité' },
  nombrePoblacion: { es:'Nombre de la ciudad/pueblo', en:'City or Town', fr:'Ville ou bourg' },
  estadoProvincia: { es:'Estado / Provincia', en:'State or Province', fr:'État ou Province' },
  actividadPrincipal:{ es:'Actividad principal', en:'Primary activity', fr:'Activité principale' },
  ingresoUSD:      { es:'Ingreso mensual neto (USD)', en:'Monthly net income (USD)', fr:'Revenu mensuel net (USD)' },
  sectorTrabajo:   { es:'Sector de trabajo', en:'Work sector', fr:"Secteur d'activité" },
  situacionTrabajo:{ es:'Situación en el trabajo', en:'Employment type', fr:'Situation professionnelle' },
  ocupacionTrabajo:{ es:'Tipo de ocupación', en:'Occupation type', fr:"Type d'occupation" },
  anosExp:         { es:'Años exp. laboral en México', en:'Work exp. years in Mexico', fr:"Années d'expérience au Mexique" },
  periodoContrat:  { es:'Período de contratación (meses)', en:'Contract period (months)', fr:'Période de contrat (mois)' },
  // ── Fideicomisarios sustitutos (sec 10). Labels per-N se construyen en el loop.
  fideiSub:        { es:'Sustituto', en:'Substitute', fr:'Substitut' },
  fideiNameL:      { es:'Nombre', en:'Name', fr:'Nom' },
  fideiPorcentajeL:{ es:'Porcentaje de derechos', en:'Share (%)', fr:'Pourcentage' },
  // ── Concept/subconcept group labels (sec 1, 2, 4)
  idConcepto:      { es:'Identificación', en:'Identification', fr:'Identification' },
  condMigratoria:  { es:'Condición Migratoria', en:'Migration Status', fr:'Statut migratoire' },
  telCelular:      { es:'Teléfono Celular', en:'Cell Phone', fr:'Cellulaire' },
  telCasa:         { es:'Tel. Casa', en:'Home Phone', fr:'Tél. domicile' },
  emision:         { es:'Emisión', en:'Issued', fr:'Délivrance' },
  vencimiento:     { es:'Vencimiento', en:'Expiry', fr:'Expiration' },
  autoridadEm:     { es:'Autoridad Emisora', en:'Issuing Authority', fr:'Autorité émettrice' },
  numDocumento:    { es:'No. de Documento', en:'Document No.', fr:'No. de document' },
  regimen:         { es:'Régimen Matrimonial', en:'Marital Regime', fr:'Régime matrimonial' },
  nombreConyuge:   { es:'Nombre del Cónyuge', en:'Spouse Name', fr:'Nom du conjoint' },
  sustituto:       { es:'Sustituto', en:'Substitute', fr:'Substitut' },
  // ── Extensión: doble nacionalidad · KYC · beneficiario controlador · datos bancarios
  sec11:           { es:'11. ORIGEN DE RECURSOS / KYC', en:'11. SOURCE OF FUNDS / KYC', fr:'11. ORIGINE DES FONDS / KYC' },
  sec12:           { es:'12. BENEFICIARIO CONTROLADOR', en:'12. BENEFICIAL OWNER', fr:'12. BÉNÉFICIAIRE EFFECTIF' },
  sec13:           { es:'13. DATOS BANCARIOS', en:'13. BANKING DETAILS', fr:'13. COORDONNÉES BANCAIRES' },
  sec14:           { es:'14. EMPRESA / EMPLEADOR', en:'14. COMPANY / EMPLOYER', fr:'14. ENTREPRISE / EMPLOYEUR' },
  // ── Doble salida: inmueble · antecedentes notariales · cierre
  sec15:           { es:'15. INMUEBLE', en:'15. PROPERTY', fr:'15. BIEN IMMOBILIER' },
  sec16:           { es:'16. ANTECEDENTES NOTARIALES', en:'16. PRIOR DEED / TITLE HISTORY', fr:'16. ANTÉCÉDENTS NOTARIÉS' },
  sec17:           { es:'17. DATOS DE CIERRE', en:'17. CLOSING DETAILS', fr:'17. DONNÉES DE CLÔTURE' },
  condoName:       { es:'Condominio / Desarrollo', en:'Condominium / Development', fr:'Copropriété / Développement' },
  unitNumber:      { es:'Unidad / Lote', en:'Unit / Lot', fr:'Unité / Lot' },
  propertyAddressMX:{ es:'Ubicación del Inmueble', en:'Property Address', fr:'Adresse du bien' },
  predialAccount:  { es:'Cuenta Predial', en:'Property Tax Account', fr:'Compte foncier' },
  cadastralKey:    { es:'Clave Catastral', en:'Cadastral Key', fr:'Clé cadastrale' },
  folioReal:       { es:'Folio Real', en:'Real Folio (RPP)', fr:'Folio réel' },
  antecedentDeedNumber:  { es:'Escritura Antecedente No.', en:'Prior Deed No.', fr:'Acte antérieur nº' },
  antecedentNotaryNumber:{ es:'Notaría No.', en:'Notary Office No.', fr:'Étude notariale nº' },
  antecedentNotaryCity:  { es:'Plaza de la Notaría', en:'Notary Location', fr:'Ville de l\'étude' },
  antecedentDate:  { es:'Fecha de la Escritura', en:'Deed Date', fr:'Date de l\'acte' },
  measuresAndBoundaries: { es:'Medidas y Colindancias', en:'Measurements and Boundaries', fr:'Mesures et limites' },
  priceUSD:        { es:'Precio (USD)', en:'Price (USD)', fr:'Prix (USD)' },
  priceMXN:        { es:'Precio (MXN)', en:'Price (MXN)', fr:'Prix (MXN)' },
  trustBank:       { es:'Institución Fiduciaria', en:'Trustee Bank', fr:'Institution fiduciaire' },
  trustContractNumber:{ es:'Contrato de Fideicomiso No.', en:'Trust Agreement No.', fr:'Contrat de fiducie nº' },
  notaryNumber:    { es:'Notaría del Cierre', en:'Closing Notary', fr:'Notaire de clôture' },
  escrowCompany:   { es:'Compañía de Escrow', en:'Escrow Company', fr:'Société d\'entiercement' },
  // Sufijo de los subconceptos pre-cocinados (solo perfil canónico)
  enLetras:        { es:'en letra', en:'in words', fr:'en lettres' },
  otherNationality:{ es:'Segunda Nacionalidad', en:'Second Nationality', fr:'Deuxième nationalité' },
  sourceOfFunds:   { es:'Origen de Recursos', en:'Source of Funds', fr:'Origine des fonds' },
  sourceDefault:   { es:'Ahorros', en:'Savings', fr:'Épargne' },
  isIntermediary:  { es:'¿Actúa por cuenta de un tercero?', en:'Acting on behalf of a third party?', fr:'Agit pour le compte d\'un tiers?' },
  intermediaryDetail:{ es:'Detalle (a nombre de quién)', en:'Details (on whose behalf)', fr:'Détails (pour le compte de qui)' },
  boName:          { es:'Nombre del Beneficiario Controlador', en:'Beneficial Owner Name', fr:'Nom du bénéficiaire effectif' },
  boIdType:        { es:'Tipo de Identificación', en:'ID Type', fr:'Type d\'identification' },
  boIdNumber:      { es:'Número de Documento', en:'ID Number', fr:'Numéro de document' },
  boNationality:   { es:'Nacionalidad', en:'Nationality', fr:'Nationalité' },
  boCurp:          { es:'CURP', en:'CURP', fr:'CURP' },
  boRfc:           { es:'RFC',  en:'RFC',  fr:'RFC'  },
  boAddress:       { es:'Domicilio', en:'Address', fr:'Adresse' },
  boRelationship:  { es:'Relación con el Cliente', en:'Relationship to Client', fr:'Lien avec le client' },
  bankName:        { es:'Banco', en:'Bank', fr:'Banque' },
  accountBeneficiary:{ es:'Beneficiario de la Cuenta', en:'Account Beneficiary', fr:'Bénéficiaire du compte' },
  accountNumber:   { es:'Número de Cuenta', en:'Account Number', fr:'Numéro de compte' },
  clabe:           { es:'CLABE', en:'CLABE', fr:'CLABE' },
  aba:             { es:'ABA / Routing', en:'ABA / Routing', fr:'ABA / Routing' },
  swift:           { es:'SWIFT / BIC', en:'SWIFT / BIC', fr:'SWIFT / BIC' },
  bankAddress:     { es:'Domicilio del Banco', en:'Bank Address', fr:'Adresse de la banque' },
  accountCurrency: { es:'Moneda de la Cuenta', en:'Account Currency', fr:'Devise du compte' },
  correspondentBank:{ es:'Banco Corresponsal', en:'Correspondent Bank', fr:'Banque correspondante' },
  correspondentAba:{ es:'ABA del Corresponsal', en:'Correspondent ABA', fr:'ABA correspondante' },
  // ── FIXED DOCUMENT STRINGS (institutional text only; Rolo's fixed data
  //    — cédula, name, URL — stays inline in the builder, untranslated)
  docTitle:  {
    es:'INFORMACIÓN GENERAL DEL CLIENTE',
    en:'CUSTOMER GENERAL INFORMATION',
    fr:'INFORMATIONS GÉNÉRALES DU CLIENT',
  },
  declLabel: { es:'Declaración:', en:'Declaration:', fr:'Déclaration:' },
  declText:  {
    es:'Declaro bajo protesta de decir verdad que toda la información aquí proporcionada es verídica y correcta.',
    en:'I declare under penalty of perjury that all information provided herein is true and correct.',
    fr:'Je déclare sous peine de parjure que toutes les informations fournies dans le présent document sont véridiques et exactes.',
  },
  sigDate:   { es:'FECHA', en:'DATE', fr:'DATE' },
  sigName:   { es:'NOMBRE Y FIRMA', en:'NAME AND SIGNATURE', fr:'NOM ET SIGNATURE' },
}
function i18nT(key, lang) {
  const l = lang || 'es'
  return TRANSLATIONS[key]?.[l] ?? TRANSLATIONS[key]?.['es'] ?? key
}

// ─── PAGE SETUP (A4) ─────────────────────────────────────────────────
const PAGE_W     = 11906
const PAGE_H     = 16838
const MARGIN     = 1080
const CONTENT_W  = PAGE_W - MARGIN * 2   // 9746 DXA
const COL_LABEL  = 2900
const COL_VALUE  = CONTENT_W - COL_LABEL

// ─── COLORS ──────────────────────────────────────────────────────────
const DARK   = '0D1F35'
const MID    = '1B3A5C'
const LIGHT  = 'D6E4F0'
const GOLD   = 'C9A84C'
const GRAY   = '4A5568'
const LINE   = 'AABBCC'
const WHITE  = 'FFFFFF'
const FONT   = 'Arial'

// ─── BORDER HELPERS ──────────────────────────────────────────────────
const none = { style: BorderStyle.NONE, size: 0, color: WHITE }
const noBorder = () => ({ top: none, bottom: none, left: none, right: none })
const bottomBorder = () => ({
  top: none, left: none, right: none,
  bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE },
})

// ─── FIELD LABELS ────────────────────────────────────────────────────
// Per-language label maps — keyed by field key, value is i18n key in i18n.js
// Fallback: show raw i18n key if not mapped
const LABEL_MAP = {
  firstName:         'firstName',
  lastName:          'lastName',
  fullName:          'firstName',  // built label
  dob:               'dob',
  pob:               'pob',
  nationality:       'nationality',
  maritalStatus:     'maritalStatus',
  maritalRegime:     'maritalRegime',
  spouseName:        'spouseName',
  idType:            'idType',
  idNumber:          'idNumber',
  idIssued:          'idIssued',
  idExpiry:          'idExpiry',
  idIssuingAuth:     'idIssuingAuth',
  legalStatus:       'legalStatus',
  migraDocNumber:    'migraDocNumber',
  curp:              'curpLabel',
  rfc:               'rfcLabel',
  ssn:               'ssnUS',
  email:             'email',
  cellPhone:         'cellPhone',
  homePhone:         'homePhone',
  addressMX:         'addressMX',
  addressAbroad:     'addressAbroad',
  occupation:        'employmentStatus',
  occupationDetail:  'occupationDetail',
  positionInCompany: 'position',
  companyName:       'companyName',
  companyType:       'companyType',
  companyPhone:      'companyPhone',
  companyAddress:    'companyAddress',
  sexo:                   'sexo',
  numHijos:               'numHijos',
  idiomaMaterno:          'idiomaMaterno',
  hablaEspanol:           'hablaEspanol',
  religion:               'religion',
  raza:                   'raza',
  escolaridad:            'escolaridad',
  areaConocimiento:       'areaConocimiento',
  estatura:               'labelEstatura',
  complexion:             'complexion',
  peso:                   'labelPeso',
  senas:                  'senas',
  paisResidenciaAnterior: 'paisAnterior',
  tipoPoblacion:          'tipoPoblacion',
  nombrePoblacion:        'nombrePoblacion',
  estadoProvincia:        'estadoProvincia',
  actividadPrincipal:     'actividadPrincipal',
  ingresoMensualUSD:      'ingresoUSD',
  sectorTrabajo:          'sectorTrabajo',
  situacionTrabajo:       'situacionTrabajo',
  ocupacionTrabajo:       'ocupacionTrabajo',
  anosExpMexico:          'anosExp',
  periodoContratacion:    'periodoContrat',
  ref1Name:          'refName',
  ref1Phone:         'refPhone',
  ref1Email:         'email',
  ref1Address:       'refAddress',
  ref2Name:          'refName',
  ref2Phone:         'refPhone',
  ref2Email:         'email',
  ref2Address:       'refAddress',
  // ── Doble salida: inmueble · antecedentes · cierre
  condoName:             'condoName',
  unitNumber:            'unitNumber',
  propertyAddressMX:     'propertyAddressMX',
  predialAccount:        'predialAccount',
  cadastralKey:          'cadastralKey',
  folioReal:             'folioReal',
  antecedentDeedNumber:  'antecedentDeedNumber',
  antecedentNotaryNumber:'antecedentNotaryNumber',
  antecedentNotaryCity:  'antecedentNotaryCity',
  antecedentDate:        'antecedentDate',
  measuresAndBoundaries: 'measuresAndBoundaries',
  priceUSD:              'priceUSD',
  priceMXN:              'priceMXN',
  trustBank:             'trustBank',
  trustContractNumber:   'trustContractNumber',
  notaryNumber:          'notaryNumber',
  escrowCompany:         'escrowCompany',
}

// ─── VALUE LABELS ────────────────────────────────────────────────────
// Translates internal select VALUES (stored crudos: 'Married','SepProp','INE'…)
// to human-readable text per language. Unmapped values print as-is (safe fallback).
// Note: 'Other'/'Agro' codes are shared across sector/situacion/ocupacion fields;
// their text is equivalent, so a single flat map is safe.
const VALUE_LABELS = {
  // nationality
  Mexicana:    { es:'Mexicana', en:'Mexican', fr:'Mexicaine' },
  American:    { es:'Estadounidense', en:'American', fr:'Américain(e)' },
  Canadian:    { es:'Canadiense', en:'Canadian', fr:'Canadien(ne)' },
  Other:       { es:'Otra', en:'Other', fr:'Autre' },
  // maritalStatus
  Single:      { es:'Soltero(a)', en:'Single', fr:'Célibataire' },
  Married:     { es:'Casado(a)', en:'Married', fr:'Marié(e)' },
  Divorced:    { es:'Divorciado(a)', en:'Divorced', fr:'Divorcé(e)' },
  Widowed:     { es:'Viudo(a)', en:'Widowed', fr:'Veuf/Veuve' },
  CommonLaw:   { es:'Unión libre', en:'Common Law', fr:'Union de fait' },
  // Matrimonio celebrado fuera de México: un acta extranjera NO consigna
  // régimen patrimonial, así que asentar uno sería inventarlo. Esta clave
  // existe justamente para no imprimir la fila de régimen (ver maritalGroup).
  MarriedAbroad: { es:'Casado(a) en el extranjero', en:'Married abroad', fr:"Marié(e) à l'étranger" },
  // maritalRegime
  SepProp:     { es:'Bienes Separados', en:'Separate Property', fr:'Séparation de biens' },
  CommProp:    { es:'Sociedad Conyugal', en:'Community Property', fr:'Communauté de biens' },
  // idType
  INE:         { es:'INE / IFE', en:'INE / IFE', fr:'INE / IFE' },
  Passport:    { es:'Pasaporte', en:'Passport', fr:'Passeport' },
  License:     { es:'Licencia de Conducir', en:"Driver's License", fr:'Permis de conduire' },
  Resident:    { es:'Tarjeta de Residencia', en:'Resident Card', fr:'Carte de résident' },
  // legalStatus
  Tourist:     { es:'Turista (FMM)', en:'Tourist (FMM)', fr:'Touriste (FMM)' },
  RT:          { es:'Residente Temporal', en:'Temporary Resident', fr:'Résident temporaire' },
  RP:          { es:'Residente Permanente', en:'Permanent Resident', fr:'Résident permanent' },
  // occupation (employment status)
  Employed:    { es:'Empleado', en:'Employed', fr:'Employé(e)' },
  Retired:     { es:'Jubilado', en:'Retired', fr:'Retraité(e)' },
  Unemployed:  { es:'Desempleado', en:'Unemployed', fr:'Sans emploi' },
  // sexo
  M:           { es:'Masculino', en:'Male', fr:'Masculin' },
  F:           { es:'Femenino', en:'Female', fr:'Féminin' },
  // hablaEspanol
  Si:          { es:'Sí', en:'Yes', fr:'Oui' },
  No:          { es:'No', en:'No', fr:'Non' },
  Basico:      { es:'Básico', en:'Basic', fr:'Basique' },
  // raza
  Blanca:      { es:'Blanca', en:'White', fr:'Blanche' },
  Amarilla:    { es:'Amarilla (Asiática)', en:'Asian', fr:'Asiatique' },
  Negra:       { es:'Negra', en:'Black', fr:'Noire' },
  Nativa:      { es:'Nativa / Indígena', en:'Indigenous', fr:'Autochtone' },
  Mestiza:     { es:'Mestiza', en:'Mixed', fr:'Métis(se)' },
  // escolaridad
  None:        { es:'Sin estudios', en:'No formal education', fr:'Sans études' },
  Prim:        { es:'Primaria', en:'Elementary', fr:'Primaire' },
  Sec:         { es:'Secundaria', en:'Middle School', fr:'Collège' },
  Prep:        { es:'Preparatoria / Bachillerato', en:'High School', fr:'Lycée / Baccalauréat' },
  Lic:         { es:'Licenciatura', en:"Bachelor's", fr:'Licence' },
  Mae:         { es:'Maestría', en:"Master's", fr:'Master' },
  Doc:         { es:'Doctorado', en:'PhD', fr:'Doctorat' },
  Pos:         { es:'Posgrado', en:'Postgraduate', fr:'Post-graduate' },
  // complexion
  Delgada:     { es:'Delgada', en:'Slim', fr:'Mince' },
  Mediana:     { es:'Mediana', en:'Medium', fr:'Moyenne' },
  Robusta:     { es:'Robusta', en:'Heavy', fr:'Robuste' },
  // tipoPoblacion
  Ciudad:      { es:'Ciudad', en:'City', fr:'Ville' },
  Suburbio:    { es:'Suburbio', en:'Suburb', fr:'Banlieue' },
  Pueblo:      { es:'Pueblo', en:'Town', fr:'Bourg' },
  Aldea:       { es:'Aldea', en:'Village', fr:'Village' },
  Caserio:     { es:'Caserío', en:'Hamlet', fr:'Hameau' },
  // actividadPrincipal
  Working:     { es:'Trabajar', en:'Working', fr:'Travail' },
  Studying:    { es:'Estudiar', en:'Studying', fr:'Études' },
  Hogar:       { es:'Hogar', en:'Homemaker', fr:'Foyer' },
  Minister:    { es:'Ministro de culto', en:'Minister', fr:'Ministre du culte' },
  Investor:    { es:'Rentista', en:'Investor', fr:'Rentier(ère)' },
  // sectorTrabajo
  Agro:        { es:'Agropecuario', en:'Agriculture', fr:'Agriculture' },
  Mining:      { es:'Minería', en:'Mining', fr:'Mines' },
  Constr:      { es:'Construcción', en:'Construction', fr:'Construction' },
  Manuf:       { es:'Manufactura', en:'Manufacturing', fr:'Fabrication' },
  Commerce:    { es:'Comercio', en:'Commerce', fr:'Commerce' },
  Transport:   { es:'Transportes', en:'Transportation', fr:'Transports' },
  Edu:         { es:'Servicios educativos', en:'Education', fr:'Éducation' },
  Health:      { es:'Salud', en:'Health', fr:'Santé' },
  Tech:        { es:'Tecnología', en:'Technology', fr:'Technologie' },
  Gov:         { es:'Gobierno', en:'Government', fr:'Gouvernement' },
  // situacionTrabajo
  Employee:    { es:'Empleado', en:'Employee', fr:'Employé(e)' },
  Patron:      { es:'Patrón', en:'Employer', fr:'Employeur' },
  Independent: { es:'Independiente', en:'Self-employed', fr:'Indépendant(e)' },
  DayLabor:    { es:'Jornalero', en:'Day laborer', fr:'Journalier' },
  // ocupacionTrabajo
  Prof:        { es:'Profesionista', en:'Professional', fr:'Professionnel(le)' },
  Exec:        { es:'Directivo', en:'Executive', fr:'Cadre dirigeant' },
  Admin:       { es:'Administrativo', en:'Administrative', fr:'Administratif' },
  Sales:       { es:'Comerciante', en:'Sales', fr:'Commerçant(e)' },
  Services:    { es:'Servicios', en:'Services', fr:'Services' },
  Industrial:  { es:'Industrial', en:'Industrial', fr:'Industriel' },
}
// Gendered marital-status forms by sexo (M/F). Used only when sexo is known;
// otherwise resolveValue falls back to the neutral "(a)" forms in VALUE_LABELS.
const GENDERED_MARITAL = {
  Single:   { M:{es:'Soltero',en:'Single',fr:'Célibataire'},      F:{es:'Soltera',en:'Single',fr:'Célibataire'} },
  Married:  { M:{es:'Casado',en:'Married',fr:'Marié'},            F:{es:'Casada',en:'Married',fr:'Mariée'} },
  Divorced: { M:{es:'Divorciado',en:'Divorced',fr:'Divorcé'},     F:{es:'Divorciada',en:'Divorced',fr:'Divorcée'} },
  Widowed:  { M:{es:'Viudo',en:'Widowed',fr:'Veuf'},              F:{es:'Viuda',en:'Widowed',fr:'Veuve'} },
  CommonLaw:{ M:{es:'Unión libre',en:'Common Law',fr:'Union de fait'}, F:{es:'Unión libre',en:'Common Law',fr:'Union de fait'} },
  MarriedAbroad:{ M:{es:'Casado en el extranjero',en:'Married abroad',fr:"Marié à l'étranger"},
                  F:{es:'Casada en el extranjero',en:'Married abroad',fr:"Mariée à l'étranger"} },
}
// Gendered occupation-status forms by sexo (M/F). Same mechanism as marital.
const GENDERED_OCCUPATION = {
  Employed:   { M:{es:'Empleado',en:'Employed',fr:'Employé'},     F:{es:'Empleada',en:'Employed',fr:'Employée'} },
  Retired:    { M:{es:'Jubilado',en:'Retired',fr:'Retraité'},     F:{es:'Jubilada',en:'Retired',fr:'Retraitée'} },
  Unemployed: { M:{es:'Desempleado',en:'Unemployed',fr:'Sans emploi'}, F:{es:'Desempleada',en:'Unemployed',fr:'Sans emploi'} },
}
// ─── CATÁLOGOS CERRADOS (validación) ─────────────────────────────────
// Campos cuyo valor DEBE ser una clave del catálogo. Un valor fuera de la lista
// es casi siempre una clave mal escrita ('SepBienes' por 'SepProp'), y antes se
// imprimía CRUDA en el documento sin aviso alguno.
// ⚠ maritalStatus y occupation NO van aquí a propósito: ahí el texto libre es un
// workaround sancionado ('Casado en el extranjero', 'Jubilada', 'Trabajador
// independiente') y debe seguir imprimiéndose tal cual.
const CLOSED_CATALOGS = {
  maritalRegime: ['SepProp', 'CommProp'],
  idType:        ['INE', 'Passport', 'License', 'Resident'],
  legalStatus:   ['Tourist', 'RT', 'RP'],
  sexo:          ['M', 'F'],
}
// Sentinela: el valor marcado se imprime resaltado (ver valueRunStyle).
const UNRESOLVED_MARK = '⚠'
const UNRESOLVED_NOTE = {
  es: 'VALOR NO RECONOCIDO — REVISAR',
  en: 'UNRECOGNIZED VALUE — REVIEW',
  fr: 'VALEUR NON RECONNUE — À VÉRIFIER',
}
function flagUnresolved(value, lang) {
  return `${UNRESOLVED_MARK} ${value} (${UNRESOLVED_NOTE[lang] ?? UNRESOLVED_NOTE.es})`
}
// Estilo del run de valor: lo marcado sale en rojo, negritas y resaltado, para
// que sea imposible entregar el documento sin verlo.
function valueRunStyle(value, normalColor = '111111') {
  const flagged = String(value).startsWith(UNRESOLVED_MARK)
  return flagged
    ? { color: 'C00000', bold: true, highlight: 'yellow' }
    : { color: normalColor }
}
// Barrido previo al armado: devuelve la lista de campos con clave inválida.
// Lo usa la ruta API para avisar por consola y por header, y lo pueden usar los
// drivers headless, donde nadie está mirando el documento.
export function collectCatalogWarnings(data) {
  const out = []
  for (const [field, allowed] of Object.entries(CLOSED_CATALOGS)) {
    const v = String(data?.[field] ?? '').trim()
    if (v && !allowed.includes(v)) {
      out.push(`${field}="${v}" no es una clave válida (esperado: ${allowed.join(' | ')})`)
    }
  }
  return out
}
function resolveValue(value, lang, sexo, field) {
  if (value == null) return ''
  const v = String(value).trim()
  if (!v) return ''
  // Catálogo cerrado: si la clave no existe, se marca en vez de pasar cruda.
  const allowed = field && CLOSED_CATALOGS[field]
  if (allowed && !allowed.includes(v)) return flagUnresolved(v, lang)
  // Gendered concordance when sexo is known (marital status + occupation).
  if (sexo === 'M' || sexo === 'F') {
    const g = (GENDERED_MARITAL[v] || GENDERED_OCCUPATION[v])?.[sexo]
    if (g) return g[lang] ?? g['es'] ?? v
  }
  const entry = VALUE_LABELS[v]
  if (!entry) return v               // safe fallback: print as-is
  return entry[lang] ?? entry['es'] ?? v
}
// Gender-aware declaration text. Spanish prepends "El suscrito"/"La suscrita";
// EN/FR keep their neutral wording. Neutral fallback when sexo is unknown.
function declarationText(lang, sexo) {
  if (lang === 'es') {
    const subj = sexo === 'M' ? 'El suscrito declara' : sexo === 'F' ? 'La suscrita declara' : 'Declaro'
    return subj + ' bajo protesta de decir verdad que toda la información aquí proporcionada es verídica y correcta.'
  }
  return i18nT('declText', lang)
}

// Free-text idIssuingAuth normalization (not a select, so resolveValue
// doesn't touch it). Maps common English authority strings to ES; any
// other value prints as-is (safe fallback).
const AUTHORITY_MAP = {
  'Mexican Government':       'Gobierno Mexicano / SRE',
  'United States Government': 'Gobierno de los Estados Unidos',
  'Canadian Government':      'Gobierno de Canadá',
}
function normalizeAuthority(value) {
  if (value == null) return ''
  const v = String(value).trim()
  if (!v) return ''
  return AUTHORITY_MAP[v] ?? v
}

// ─── SECTION GROUPING ────────────────────────────────────────────────
const SECTIONS = [
  {
    // Marital status (concept) + regime/spouse (subs) built manually as a group.
    titleKey: 'sec1',
    keys: ['firstName', 'lastName', 'dob', 'pob', 'nationality'],
  },
  {
    // Whole section built manually: ID concept/subs group + migration group.
    titleKey: 'sec2',
    keys: [],
  },
  {
    titleKey: 'sec3',
    keys: ['curp', 'rfc', 'ssn'],
  },
  {
    // cellPhone (concept) + homePhone (sub, only if different) built manually.
    titleKey: 'sec4',
    keys: ['email'],
  },
  {
    titleKey: 'sec5',
    keys: ['addressMX', 'addressAbroad'],
  },
  {
    // Occupation/profession is personal — shows in both profiles.
    titleKey: 'sec6',
    keys: ['occupation', 'occupationDetail'],
    optional: false,
  },
  {
    titleKey: 'sec9',
    keys: ['numHijos','idiomaMaterno','hablaEspanol','religion','raza','escolaridad','areaConocimiento',
           'estatura','complexion','peso','senas',
           'paisResidenciaAnterior','tipoPoblacion','nombrePoblacion','estadoProvincia',
           'actividadPrincipal','ingresoMensualUSD','sectorTrabajo','situacionTrabajo','ocupacionTrabajo',
           'anosExpMexico','periodoContratacion'],
    optional: true,
  },
  {
    // Substitutes built manually: one row each, "name  pct%" in the value cell.
    titleKey: 'sec10',
    keys: [],
    optional: true,
  },
  {
    titleKey: 'sec7',
    keys: ['ref1Name', 'ref1Phone', 'ref1Email', 'ref1Address'],
    optional: true,
  },
  {
    titleKey: 'sec8',
    keys: ['ref2Name', 'ref2Phone', 'ref2Email', 'ref2Address'],
    optional: true,
  },
  {
    // KYC: sourceOfFunds always (canonical) + intermediary block when toggled.
    titleKey: 'sec11',
    keys: [],
  },
  {
    // Beneficial owner — gated by showBeneficialOwner. Built manually.
    titleKey: 'sec12',
    keys: [],
    optional: true,
  },
  {
    // Client banking details — gated by showBank. Built manually.
    titleKey: 'sec13',
    keys: [],
    optional: true,
  },
  {
    // Employer/company block — bank/escrow oriented, so bancario profile only.
    titleKey: 'sec14',
    keys: ['positionInCompany', 'companyName', 'companyType', 'companyPhone', 'companyAddress'],
    optional: true,
  },
  {
    // Property. Renders in EVERY profile, but the external sheet shows only the
    // identifying summary (leanKeys); registry identifiers are canonical-only.
    titleKey: 'sec15',
    keys: ['condoName', 'unitNumber', 'propertyAddressMX', 'predialAccount', 'cadastralKey', 'folioReal'],
    leanKeys: ['condoName', 'unitNumber', 'propertyAddressMX'],
    gate: 'showProperty',
    optional: true,
  },
  {
    // Prior deed / title history. Carries measuresAndBoundaries, the heavy text
    // that has no business in a sheet meant for a broker — canonical only.
    titleKey: 'sec16',
    keys: ['antecedentDeedNumber', 'antecedentNotaryNumber', 'antecedentNotaryCity',
           'antecedentDate', 'measuresAndBoundaries'],
    gate: 'showProperty',
    canonicoOnly: true,
    optional: true,
  },
  {
    // Closing cluster: price, trust, notary, escrow. Financial by nature.
    titleKey: 'sec17',
    keys: ['priceUSD', 'priceMXN', 'trustBank', 'trustContractNumber', 'notaryNumber', 'escrowCompany'],
    gate: 'showClosing',
    financial: true,
    optional: true,
  },
]

// ─── BUILDERS ────────────────────────────────────────────────────────

function sectionHeader(title) {
  return new Paragraph({
    spacing: { before: 200, after: 80 },
    shading: { fill: MID, type: ShadingType.CLEAR },
    children: [
      new TextRun({ text: '  ' + title, font: FONT, size: 20, bold: true, color: WHITE }),
    ],
  })
}

function fieldRow(label, value, shade) {
  const fill = shade ? LIGHT : WHITE
  const m = { top: 80, bottom: 80, left: 140, right: 100 }
  const isEmpty = !value || !String(value).trim()

  return new TableRow({
    children: [
      new TableCell({
        width: { size: COL_LABEL, type: WidthType.DXA },
        borders: bottomBorder(),
        shading: { fill, type: ShadingType.CLEAR },
        margins: m,
        verticalAlign: VerticalAlign.BOTTOM,
        children: [new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [new TextRun({ text: label, font: FONT, size: 16, color: GRAY, bold: true })],
        })],
      }),
      new TableCell({
        width: { size: COL_VALUE, type: WidthType.DXA },
        borders: bottomBorder(),
        shading: { fill, type: ShadingType.CLEAR },
        margins: m,
        verticalAlign: VerticalAlign.BOTTOM,
        children: [new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [new TextRun({
            text: isEmpty ? ' ' : String(value),
            font: FONT,
            size: 18,
            italics: isEmpty,
            ...(isEmpty ? { color: 'CCCCCC' } : valueRunStyle(value)),
          })],
        })],
      }),
    ],
  })
}

// Secondary "subconcepto" row: dimmer label, extra left indent, always white,
// no shade alternation. Returns null for empty values (subs never render blank).
function subFieldRow(label, value) {
  const m = { top: 60, bottom: 60, left: 420, right: 100 }
  const isEmpty = !value || !String(value).trim()
  if (isEmpty) return null

  return new TableRow({
    children: [
      new TableCell({
        width: { size: COL_LABEL, type: WidthType.DXA },
        borders: bottomBorder(),
        shading: { fill: WHITE, type: ShadingType.CLEAR },
        margins: m,
        verticalAlign: VerticalAlign.BOTTOM,
        children: [new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [new TextRun({ text: label, font: FONT, size: 15, color: '555555' })],
        })],
      }),
      new TableCell({
        width: { size: COL_VALUE, type: WidthType.DXA },
        borders: bottomBorder(),
        shading: { fill: WHITE, type: ShadingType.CLEAR },
        margins: m,
        verticalAlign: VerticalAlign.BOTTOM,
        children: [new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [new TextRun({
            text: String(value),
            font: FONT, size: 17,
            ...valueRunStyle(value),
          })],
        })],
      }),
    ],
  })
}

function dataTable(rows) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [COL_LABEL, COL_VALUE],
    borders: noBorder(),
    rows,
  })
}

function spacer(pts = 80) {
  return new Paragraph({
    spacing: { before: 0, after: pts },
    children: [new TextRun({ text: '', font: FONT, size: 8 })],
  })
}

// ─── MAIN BUILDER ────────────────────────────────────────────────────

export function buildDocument(data, lang) {
  const TT = (key) => i18nT(key, lang)
  const getLabel = (key) => TT(LABEL_MAP[key]) || key

  // Output profile — DOBLE SALIDA, modelo binario:
  //   'canonico'            → Canónico Maestro: TODO lo activado (clúster
  //                           financiero/KYC, antecedentes, medidas, números
  //                           deletreados).
  //   'externo'/'notarial'  → Ficha Externa limpia (default): omite el clúster
  //                           financiero/KYC y los textos pesados de medidas.
  // 'bancario' es legado → se trata como canónico para no romper los JSON/.docx
  // guardados antes de este cambio.
  const rawProfile = data.profile || 'notarial'
  const isCanonico = rawProfile === 'canonico' || rawProfile === 'bancario'
  const showsFinancial = isCanonico
  const FINANCIAL_SECTIONS = ['sec11', 'sec12', 'sec13', 'sec14']

  // Números pre-cocinados: se recalculan desde los valores actuales, nunca se
  // heredan del JSON cargado (un valor corregido no debe arrastrar su deletreo
  // viejo). Solo se imprimen en el canónico; el round-trip los guarda siempre.
  const derivados = derivarNotariales(data)

  const children = []

  // ── TITLE BLOCK
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 60 },
      children: [
        new TextRun({ text: TT('docTitle'), font: FONT, size: 28, bold: true, color: DARK }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 20 },
      children: [
        new TextRun({ text: 'Expat Advisor MX  |  Lic. Rolando Romero García  |  expatadvisormx.com', font: FONT, size: 14, color: GOLD }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: GOLD, space: 1 } },
      children: [new TextRun({ text: '', font: FONT, size: 6 })],
    }),
    spacer(80),
  )

  // ── CONCEPT / SUBCONCEPT GROUPS ──────────────────────────────────────
  // Built manually and merged into their sections' rows (below), so the
  // concept prints once with its subs indented beneath it.
  // Each builder receives pushMain(label,value) — which advances the section's
  // main-row shading counter — and pushSub(row) for subconcepts (no shading,
  // no counter advance).
  const maritalGroup = (pushMain, pushSub) => {
    const ms = data.maritalStatus
    if (!ms || !String(ms).trim()) return
    pushMain(TT('maritalStatus'), resolveValue(ms, lang, data.sexo))
    // El régimen patrimonial es un concepto del matrimonio MEXICANO. Casado en
    // el extranjero lleva cónyuge pero NO lleva régimen: el acta extranjera no
    // lo consigna y asentarlo sería inventarlo. No "arreglar" agregando
    // MarriedAbroad a esta condición.
    const showsRegime = ms === 'Married' || ms === 'CommonLaw'
    if (showsRegime) pushSub(subFieldRow(TT('regimen'), resolveValue(data.maritalRegime || '', lang, data.sexo, 'maritalRegime')))
    pushSub(subFieldRow(TT('nombreConyuge'), data.spouseName || ''))
  }
  const idGroup = (pushMain, pushSub) => {
    const idType = resolveValue(data.idType || '', lang, data.sexo, 'idType')
    const combined = [idType, data.idNumber || ''].map(v => String(v).trim()).filter(Boolean).join('  ')
    const subs = [
      subFieldRow(TT('emision'), data.idIssued || ''),
      subFieldRow(TT('vencimiento'), data.idExpiry || ''),
      subFieldRow(TT('autoridadEm'), normalizeAuthority(data.idIssuingAuth || '')),
    ].filter(Boolean)
    if (!combined && subs.length === 0) return
    pushMain(TT('idConcepto'), combined)
    subs.forEach(pushSub)
  }
  const migraGroup = (pushMain, pushSub) => {
    const isForeign = !!data.nationality && data.nationality !== 'Mexicana'
    const ls = data.legalStatus
    if (!isForeign || !ls || !String(ls).trim()) return
    pushMain(TT('condMigratoria'), resolveValue(ls, lang, data.sexo, 'legalStatus'))
    pushSub(subFieldRow(TT('numDocumento'), data.migraDocNumber || ''))
  }
  const phoneGroup = (pushMain, pushSub) => {
    const cell = data.cellPhone || ''
    if (!String(cell).trim()) return
    pushMain(TT('telCelular'), cell)
    const home = data.homePhone || ''
    if (String(home).trim() && home !== cell) pushSub(subFieldRow(TT('telCasa'), home))
  }
  // One row per substitute: "name  pct%" (name only if percentage is blank).
  const fideiGroup = (pushMain) => {
    for (let n = 1; n <= 4; n++) {
      const name = data[`fidei${n}Name`]
      if (!name || !String(name).trim()) continue
      const pct = data[`fidei${n}Porcentaje`]
      const value = (pct != null && String(pct).trim())
        ? `${String(name).trim()} ${String(pct).trim()}%`
        : String(name).trim()
      pushMain(`${TT('sustituto')} ${n}`, value)
    }
  }
  // Second nationality (sec 1) — only when toggled on and set.
  const otherNatRow = (pushMain) => {
    if (!data.showDualNat) return
    const v = resolveValue(data.otherNationality || '', lang, data.sexo)
    if (String(v).trim()) pushMain(TT('otherNationality'), v)
  }
  // KYC: source of funds always (default per lang) + intermediary when toggled.
  const kycGroup = (pushMain, pushSub) => {
    const src = (data.sourceOfFunds && String(data.sourceOfFunds).trim())
      ? String(data.sourceOfFunds)
      : TT('sourceDefault')
    pushMain(TT('sourceOfFunds'), src)
    if (data.showIntermediary) {
      pushMain(TT('isIntermediary'), resolveValue(data.isIntermediary || 'No', lang, data.sexo))
      pushSub(subFieldRow(TT('intermediaryDetail'), data.intermediaryDetail || ''))
    }
  }
  // Beneficial owner — one row per field, empties skipped. Enums resolved.
  const boGroup = (pushMain) => {
    const spec = [
      ['boName', data.boName, false],
      ['boRelationship', data.boRelationship, false],
      ['boNationality', data.boNationality, true],
      ['boIdType', data.boIdType, true],
      ['boIdNumber', data.boIdNumber, false],
      ['boCurp', data.boCurp, false],
      ['boRfc', data.boRfc, false],
      ['boAddress', data.boAddress, false],
    ]
    for (const [key, val, isEnum] of spec) {
      if (!val || !String(val).trim()) continue
      pushMain(TT(key), isEnum ? resolveValue(val, lang, data.sexo, key) : String(val))
    }
  }
  // Client banking details — one row per field, empties skipped.
  const bankGroup = (pushMain) => {
    const spec = ['bankName', 'accountBeneficiary', 'accountNumber', 'clabe', 'aba', 'swift',
                  'bankAddress', 'accountCurrency', 'correspondentBank', 'correspondentAba']
    for (const key of spec) {
      const val = data[key]
      if (!val || !String(val).trim()) continue
      pushMain(TT(key), String(val))
    }
  }

  // ── SECTIONS
  SECTIONS.forEach((sec) => {
    // Financial/KYC cluster: hidden from the external sheet.
    if (FINANCIAL_SECTIONS.includes(sec.titleKey) && !showsFinancial) return
    if (sec.financial && !showsFinancial) return
    // Heavy/registry sections belong to the closing master only.
    if (sec.canonicoOnly && !isCanonico) return
    // Toggle-gated sections (showProperty / showClosing).
    if (sec.gate && !data[sec.gate]) return

    // The external sheet prints only the identifying subset when one is declared.
    const secKeys = (!isCanonico && sec.leanKeys) ? sec.leanKeys : sec.keys

    // Skip optional sections if all fields are empty
    if (sec.optional) {
      // Sections built manually from keys outside sec.keys activate on their
      // own signal: sec10 = any substitute name; sec12/sec13 = their toggle.
      const hasData =
          sec.titleKey === 'sec10' ? [1, 2, 3, 4].some(n => data[`fidei${n}Name`] && String(data[`fidei${n}Name`]).trim())
        : sec.titleKey === 'sec12' ? !!data.showBeneficialOwner
        : sec.titleKey === 'sec13' ? !!data.showBank
        : secKeys.some(k => data[k] && String(data[k]).trim())
      if (!hasData) return
    }
    // Keys that should not render an empty row (e.g. blank for Mexicans).
    const SKIP_IF_EMPTY = ['legalStatus', 'migraDocNumber', 'ssn', 'addressAbroad', 'spouseName', 'idIssued', 'idExpiry', 'idIssuingAuth']
    // Company-related keys: hidden when the client is retired/unemployed, even if
    // stale values remain in the JSON from a prior "Employed" selection.
    const COMPANY_KEYS = ['occupationDetail', 'positionInCompany', 'companyName', 'companyType', 'companyPhone', 'companyAddress']
    const notWorking = data.occupation === 'Retired' || data.occupation === 'Unemployed'
    // Dynamic label for fideicomisario keys: "Sustituto N — <campo>".
    const fideiLabel = (key) => {
      const m = key.match(/^fidei(\d)(Name|Porcentaje)$/)
      if (!m) return null
      const sub = `${TT('fideiSub')} ${m[1]}`
      const field = m[2] === 'Name' ? TT('fideiNameL') : TT('fideiPorcentajeL')
      return `${sub} — ${field}`
    }
    // Shading alternates on main rows only; subconcepts don't advance the
    // counter, so the zebra pattern stays correct when subs are interleaved.
    const rows = []
    let mainRowIdx = 0
    const pushMain = (label, value) => {
      rows.push(fieldRow(label, value, mainRowIdx % 2 === 1))
      mainRowIdx++
    }
    const pushSub = (row) => { if (row) rows.push(row) }

    secKeys
      .filter(key => {
        // Hide company fields for retired/unemployed clients (ignore stale JSON).
        if (notWorking && COMPANY_KEYS.includes(key)) return false
        // Fidei group skip: hide a substitute's 3 fields unless its name is set.
        const fm = key.match(/^fidei(\d)/)
        if (fm) {
          const nameKey = `fidei${fm[1]}Name`
          return !!(data[nameKey] && String(data[nameKey]).trim())
        }
        if (!SKIP_IF_EMPTY.includes(key)) return true
        return !!(data[key] && String(data[key]).trim())
      })
      .forEach(key => {
        const label = fideiLabel(key) || getLabel(key)
        // RFC always renders its row; substitute "N/A" for an empty value.
        const rawVal = (key === 'rfc' && !String(data[key] || '').trim())
          ? 'N/A'
          : (data[key] || '')
        const raw = key === 'idIssuingAuth'
          ? normalizeAuthority(rawVal)
          : resolveValue(rawVal, lang, data.sexo, key)
        pushMain(label, raw)
        // Canónico: debajo del dato crudo, su forma deletreada/en letra, lista
        // para copiarse al proyecto de escritura sin volver a teclearla.
        if (isCanonico) {
          // En montos gana el bloque completo (cifra + letra entre paréntesis).
          const dv = derivados[`${key}_completo`] || derivados[`${key}_spelled`] || derivados[`${key}_letras`]
          if (dv) pushSub(subFieldRow(TT('enLetras'), dv))
        }
      })

    // Merge manual concept/subconcept groups into the affected sections.
    if (sec.titleKey === 'sec1') { otherNatRow(pushMain); maritalGroup(pushMain, pushSub) }
    else if (sec.titleKey === 'sec2') { idGroup(pushMain, pushSub); migraGroup(pushMain, pushSub) }
    else if (sec.titleKey === 'sec4') phoneGroup(pushMain, pushSub)
    else if (sec.titleKey === 'sec10') fideiGroup(pushMain)
    else if (sec.titleKey === 'sec11') kycGroup(pushMain, pushSub)
    else if (sec.titleKey === 'sec12') boGroup(pushMain)
    else if (sec.titleKey === 'sec13') bankGroup(pushMain)

    // Don't emit an orphan header if every key was filtered out.
    if (rows.length === 0) return

    children.push(sectionHeader(TT(sec.titleKey)))
    children.push(dataTable(rows), spacer(40))
  })

  // ── SIGNATURE BLOCK
  children.push(
    spacer(120),
    new Paragraph({
      spacing: { before: 0, after: 60 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: DARK, space: 1 } },
      children: [new TextRun({ text: '  ' + TT('declLabel'), font: FONT, size: 16, bold: true, color: DARK })],
    }),
    new Paragraph({
      spacing: { before: 8, after: 100 },
      children: [new TextRun({
        text: declarationText(lang, data.sexo),
        font: FONT, size: 14, color: GRAY, italics: true,
      })],
    }),
    spacer(100),

    // Signature lines
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: [
        Math.floor(CONTENT_W * 0.35),
        Math.floor(CONTENT_W * 0.08),
        Math.floor(CONTENT_W * 0.57),
      ],
      borders: noBorder(),
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: Math.floor(CONTENT_W * 0.35), type: WidthType.DXA },
              borders: { ...noBorder(), bottom: { style: BorderStyle.SINGLE, size: 6, color: DARK } },
              margins: { top: 0, bottom: 60, left: 0, right: 0 },
              children: [new Paragraph({ children: [new TextRun({ text: ' ', font: FONT, size: 18 })] })],
            }),
            new TableCell({
              width: { size: Math.floor(CONTENT_W * 0.08), type: WidthType.DXA },
              borders: noBorder(),
              children: [new Paragraph({ children: [new TextRun({ text: ' ' })] })],
            }),
            new TableCell({
              width: { size: Math.floor(CONTENT_W * 0.57), type: WidthType.DXA },
              borders: { ...noBorder(), bottom: { style: BorderStyle.SINGLE, size: 6, color: DARK } },
              margins: { top: 0, bottom: 60, left: 0, right: 0 },
              children: [new Paragraph({ children: [new TextRun({ text: ' ', font: FONT, size: 18 })] })],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              width: { size: Math.floor(CONTENT_W * 0.35), type: WidthType.DXA },
              borders: noBorder(),
              margins: { top: 40, bottom: 0, left: 0, right: 0 },
              children: [new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: TT('sigDate'), font: FONT, size: 14, color: GRAY, bold: true })],
              })],
            }),
            new TableCell({
              width: { size: Math.floor(CONTENT_W * 0.08), type: WidthType.DXA },
              borders: noBorder(),
              children: [new Paragraph({ children: [new TextRun({ text: ' ' })] })],
            }),
            new TableCell({
              width: { size: Math.floor(CONTENT_W * 0.57), type: WidthType.DXA },
              borders: noBorder(),
              margins: { top: 40, bottom: 0, left: 0, right: 0 },
              children: [new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: TT('sigName'), font: FONT, size: 14, color: GRAY, bold: true })],
              })],
            }),
          ],
        }),
      ],
    }),
    spacer(80),

    // Footer note
    new Paragraph({
      spacing: { before: 40, after: 0 },
      border: { top: { style: BorderStyle.SINGLE, size: 6, color: GOLD, space: 4 } },
      children: [
        new TextRun({
          text: 'Expat Advisor MX  |  Lic. Rolando Romero García  |  Cédula Prof. 5255863  |  expatadvisormx.com  |  Puerto Vallarta / Riviera Nayarit',
          font: FONT, size: 13, color: '888888', italics: true,
        }),
      ],
    }),
  )

  // Payload del round-trip. Se purgan los derivados que vinieran en el JSON
  // cargado ANTES de mezclar los recién calculados: si un RFC se corrigió, su
  // deletreo viejo no puede sobrevivir escondido en el XML.
  const sinDerivados = Object.fromEntries(
    Object.entries(data).filter(([k]) => !/_(spelled|letras|completo)$/.test(k))
  )
  const payloadCanonico = { ...sinDerivados, ...derivados }

  return new Document({
    // Embed the full payload as a custom document property so the DOCX can be
    // re-loaded into the form later (docProps/custom.xml → generalesgen_data).
    // Lleva además los campos pre-cocinados (_spelled / _letras).
    customProperties: [
      { name: 'generalesgen_data', value: JSON.stringify(payloadCanonico) },
    ],
    sections: [{
      properties: {
        page: {
          size: { width: PAGE_W, height: PAGE_H },
          margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
        },
      },
      children,
    }],
  })
}

// ─── ROUTE HANDLER ───────────────────────────────────────────────────
