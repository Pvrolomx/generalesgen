'use client'
import { useState } from 'react'
import JSZip from 'jszip'
import { LANGS, t } from './i18n'
// Mismo motor que usa el servidor: la vista previa en letra que se ve aquí es
// exactamente la que va a quedar impresa en el canónico.
import { bloqueMonto, deletreoNotarial } from './lib/notarial'

const C = {
  bg:'#080F1A',bgCard:'#0E1B2E',bgInput:'#111E30',
  border:'rgba(201,168,76,0.2)',borderFocus:'rgba(201,168,76,0.6)',
  gold:'#C9A84C',goldBright:'#E8C96A',cream:'#F5F0E8',
  muted:'rgba(245,240,232,0.45)',dim:'rgba(245,240,232,0.25)',section:'#1B3A5C',
}

function feetInchesToMeters(ft,inches){const t=(parseFloat(ft)||0)*12+(parseFloat(inches)||0);return t>0?(t*0.0254).toFixed(2):''}
function lbsToKg(lbs){const v=parseFloat(lbs);return v>0?(v*0.453592).toFixed(1):''}

const DEMO_DATA={
  firstName:'Rolando',lastName:'Romero García',dob:'27/04/1966',pob:'Puerto Vallarta, Jalisco',
  nationality:'Mexicana',maritalStatus:'Married',maritalRegime:'SepProp',sexo:'M',spouseName:'Claudia Rebeca Castillo Soto',
  idType:'INE',idNumber:'1974076048195',idIssued:'2018',idExpiry:'2028',idIssuingAuth:'Mexican Government',
  curp:'ROGR660427HJCMRL00',rfc:'ROGR660427SK8',
  email:'pvrolomx@yahoo.com.mx',cellPhone:'322 111 0294',
  addressMX:'Brasil 1434, 5 de Diciembre, Puerto Vallarta, Jalisco, 48350',
  occupation:'Employed',occupationDetail:'Abogado',positionInCompany:'Auto Empleado',
  companyName:'Expat Advisor MX',companyType:'Consultoría Inmobiliaria',companyPhone:'322 111 0294',
  companyAddress:'Brasil 1434, 5 de Diciembre, Puerto Vallarta, Jalisco, 48350',
  showRef1:true,ref1Name:'Claudia Rebeca Castillo Soto',ref1Address:'Paseo del Arque 59, Las Ceibas, Bahía de Banderas, Nayarit, 63735',ref1Phone:'322 306 8482',ref1Email:'claudia@castlesolutions.biz',
  showRef2:true,ref2Name:'Sergio Arturo Miramontes Macías',ref2Address:'Bolivia 1008, 5 de Diciembre, Puerto Vallarta, Jalisco, 48350',ref2Phone:'322 150 6996',ref2Email:'smiramontesm@yahoo.com',
  showFidei:true,fidei1Name:'Claudia Rebeca Castillo Soto',fidei1Porcentaje:'100',
  profile:'bancario',
  showDualNat:true,otherNationality:'American',
  sourceOfFunds:'Ahorros',
  showIntermediary:true,isIntermediary:'No',intermediaryDetail:'',
  showBeneficialOwner:true,boName:'Claudia Rebeca Castillo Soto',boRelationship:'Cónyuge',boNationality:'Mexicana',boIdType:'INE',boIdNumber:'1974076048196',boCurp:'CASX800101MDFXXX00',boRfc:'',boAddress:'Brasil 1434, 5 de Diciembre, Puerto Vallarta, Jalisco, 48350',
  showBank:true,bankName:'BBVA México',accountBeneficiary:'Rolando Romero García',accountNumber:'0123456789',clabe:'012345678901234567',aba:'',swift:'BCMRMXMMPYV',bankAddress:'Av. Francisco Medina Ascencio, Puerto Vallarta, Jalisco',accountCurrency:'MXN',correspondentBank:'',correspondentAba:'',
  showProperty:true,condoName:'Los Veneros',unitNumber:'204',propertyAddressMX:'Carretera Punta de Mita km 5, Higuera Blanca, Bahía de Banderas, Nayarit',predialAccount:'12-345-678',cadastralKey:'I-12-34-567-890',folioReal:'123456',
  antecedentDeedNumber:'17779',antecedentNotaryNumber:'29',antecedentNotaryCity:'Bucerías, Nayarit',antecedentDate:'15/03/2019',measuresAndBoundaries:'AL NORTE en 12.50 metros con área común; AL SUR en 12.50 metros con vacío a jardín; AL ORIENTE en 9.80 metros con unidad 203; AL PONIENTE en 9.80 metros con fachada principal.',
  showClosing:true,priceUSD:'350000',priceMXN:'6300000',trustBank:'Banorte',trustContractNumber:'2110850-1',notaryNumber:'29',escrowCompany:'Stewart Title Latin America',
}

const S={
  page:{minHeight:'100vh',display:'flex',flexDirection:'column',background:C.bg},
  header:{background:'rgba(8,15,26,0.98)',borderBottom:`1px solid ${C.border}`,padding:'14px 24px',display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:100},
  main:{flex:1,padding:'32px 20px',maxWidth:760,width:'100%',margin:'0 auto'},
  card:{background:C.bgCard,border:`1px solid ${C.border}`,borderRadius:8,padding:'20px 24px',marginBottom:16},
  secHdr:{background:C.section,borderRadius:6,padding:'10px 16px',marginBottom:16,marginTop:8,fontSize:11,fontWeight:'bold',letterSpacing:'0.12em',color:C.goldBright},
  label:{display:'block',fontSize:11,fontWeight:'bold',color:C.muted,letterSpacing:'0.06em',marginBottom:5,textTransform:'uppercase'},
  input:{width:'100%',background:C.bgInput,border:'1px solid rgba(201,168,76,0.15)',borderRadius:4,padding:'9px 12px',fontSize:13,color:C.cream,outline:'none',boxSizing:'border-box',fontFamily:'Arial,sans-serif'},
  textarea:{width:'100%',background:C.bgInput,border:'1px solid rgba(201,168,76,0.15)',borderRadius:4,padding:'9px 12px',fontSize:13,color:C.cream,outline:'none',boxSizing:'border-box',fontFamily:'Arial,sans-serif',resize:'vertical',minHeight:64},
  select:{width:'100%',background:C.bgInput,border:'1px solid rgba(201,168,76,0.15)',borderRadius:4,padding:'9px 12px',fontSize:13,color:C.cream,outline:'none',boxSizing:'border-box',fontFamily:'Arial,sans-serif',appearance:'none',cursor:'pointer'},
  grid2:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14},
  btnPrimary:{padding:'11px 28px',background:'linear-gradient(135deg,rgba(201,168,76,0.3),rgba(201,168,76,0.15))',border:'1px solid rgba(201,168,76,0.6)',borderRadius:5,color:C.gold,fontSize:13,fontWeight:'bold',letterSpacing:'0.06em',cursor:'pointer',fontFamily:'Arial,sans-serif'},
  btnSec:{padding:'10px 20px',background:'transparent',border:`1px solid ${C.border}`,borderRadius:5,color:C.muted,fontSize:12,cursor:'pointer',fontFamily:'Arial,sans-serif'},
  footer:{borderTop:`1px solid ${C.border}`,padding:'14px 24px',textAlign:'center',fontSize:11,color:C.dim,background:'rgba(8,15,26,0.9)'},
}

function Field({label,fkey,value,onChange,type='text',placeholder='',options,required}){
  const onFocus=e=>{e.target.style.borderColor=C.borderFocus}
  const onBlur=e=>{e.target.style.borderColor='rgba(201,168,76,0.15)'}
  const lbl=<label style={S.label}>{label}{required&&<span style={{color:C.gold}}> *</span>}</label>
  if(type==='select') return(
    <div>{lbl}<div style={{position:'relative'}}>
      <select style={S.select} value={value||''} onChange={e=>onChange(fkey,e.target.value)}>
        {options.map(o=><option key={o.v} value={o.v}>{o.l||'—'}</option>)}
      </select>
      <span style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',color:C.gold,pointerEvents:'none',fontSize:10}}>▼</span>
    </div></div>
  )
  if(type==='textarea') return(
    <div>{lbl}<textarea style={S.textarea} placeholder={placeholder} value={value||''} rows={3}
      onChange={e=>onChange(fkey,e.target.value)} onFocus={onFocus} onBlur={onBlur}/></div>
  )
  return(
    <div>{lbl}<input style={S.input} type={type==='date-text'?'text':type} placeholder={placeholder}
      value={value||''} onChange={e=>onChange(fkey,e.target.value)} onFocus={onFocus} onBlur={onBlur}/></div>
  )
}
function Row2({children}){return <div style={{...S.grid2,marginBottom:14}}>{children}</div>}
function Row1({children}){return <div style={{marginBottom:14}}>{children}</div>}
function SecHdr({label,bg}){return <div style={{...S.secHdr,marginBottom:16,marginTop:8,...(bg?{background:bg}:{})}}>{label}</div>}
function SubLabel({children}){return <div style={{fontSize:10,color:C.dim,letterSpacing:'0.1em',textTransform:'uppercase',margin:'12px 0 10px'}}>{children}</div>}
function ToggleSecHdr({label,show,onToggle,color}){
  const col=color||C.gold
  return(
    <div style={{display:'flex',alignItems:'center',gap:12,margin:'8px 0 0'}}>
      <div style={{...S.secHdr,margin:0,flex:1,...(color?{background:'#2C1B4E'}:{})}}>{label}</div>
      <button onClick={onToggle} style={{padding:'5px 14px',fontSize:11,fontWeight:'bold',cursor:'pointer',borderRadius:4,
        border:`1px solid ${show?col.replace(')',',0.6)').replace('rgb','rgba'):'rgba(201,168,76,0.25)'}`,
        background:show?'rgba(180,120,255,0.12)':'transparent',
        color:show?(color||C.gold):C.muted,fontFamily:'Arial,sans-serif',whiteSpace:'nowrap',transition:'all 0.15s'}}>
        {show?'▲':'▼'}
      </button>
    </div>
  )
}

// ─── SELECT OPTION HELPERS ─────────────────────────────────────────
function opt(v,l){return{v,l}}
function optBlank(){return opt('','')}

// Ficha para el perito valuador — se manda por WhatsApp, no en Word/PDF.
// SOLO la descripción física del inmueble. EXCLUYE deliberadamente los datos
// de Registro Público (Folio Real) y Catastro/Predial: al perito no le tocan.
function generarTextoPerito(data = {}){
  const g = k => (data[k] == null ? '' : String(data[k]).trim())
  const condo = g('condoName')
  const unidad = g('unitNumber')
  const ubic = g('propertyAddressMX')
  let medidas = g('measuresAndBoundaries')
  // Purga: quitar renglones de Folio Real / Predial / Catastro que a veces
  // vienen pegados al texto de medidas — NO van en el mensaje del perito.
  if(medidas){
    medidas = medidas
      .split(/\r?\n/)
      .filter(l => !/^\s*(FR|Folio\s*Real|PREDIAL|Clave\s*Catastral)\s*:/i.test(l))
      .join('\n')
      .trim()
  }
  const lineas = []
  lineas.push(['*Inmueble:*', condo, unidad ? `Unidad ${unidad}` : ''].filter(Boolean).join(' '))
  if(ubic) lineas.push(`*Ubicación:* ${ubic}`)
  if(medidas) lineas.push('', medidas)
  return lineas.join('\n').trim()
}

export default function GeneralesGen(){
  const [data,setData]=useState({})
  const [lang,setLang]=useState('es')
  const [generating,setGenerating]=useState(false)
  const [error,setError]=useState('')
  const [saved,setSaved]=useState(false)
  const [copiedPerito,setCopiedPerito]=useState(false)

  const set=(k,v)=>{setData(p=>({...p,[k]:v}));setSaved(false)}
  const f=key=>data[key]||''
  const T=k=>t(k,lang)

  // Derived flags
  const nat=data.nationality||''
  const isMexican=nat==='Mexicana'
  const isUS=nat==='American'
  const isCanadian=nat==='Canadian'
  const isForeign=!!nat&&!isMexican
  const isMarried=data.maritalStatus==='Married'||data.maritalStatus==='CommonLaw'
  const isEmployed=data.occupation==='Employed'
  const isRetired=data.occupation==='Retired'||data.occupation==='Unemployed'
  const legalStatus=data.legalStatus||''
  const isResident=legalStatus==='RT'||legalStatus==='RP'
  const showRef1=!!data.showRef1
  const showRef2=!!data.showRef2
  const showAddressAbroad=!!data.showAddressAbroad
  const showMigra=!!data.showMigra
  const showFidei=!!data.showFidei
  const showDualNat=!!data.showDualNat
  const showIntermediary=!!data.showIntermediary
  const showBeneficialOwner=!!data.showBeneficialOwner
  const showBank=!!data.showBank
  const showProperty=!!data.showProperty
  const showClosing=!!data.showClosing
  // Output profile — doble salida. 'notarial' es alias histórico de 'externo'
  // (los JSON viejos lo traen así y deben seguir rindiendo igual).
  const profile=data.profile||'notarial'
  const isExterno=profile==='notarial'||profile==='externo'
  const isCanonico=profile==='canonico'
  // El clúster financiero/KYC lo pinta el bancario de siempre y el canónico.
  const isBancario=profile==='bancario'||isCanonico
  const fideiSum=[1,2,3,4].reduce((s,n)=>s+(parseFloat(data['fidei'+n+'Porcentaje'])||0),0)
  const isWorking=(data.actividadPrincipal||'').includes('Working')||(data.actividadPrincipal||'')==='Trabajar'

  const filled=Object.keys(data).filter(k=>!k.startsWith('_')&&data[k]&&String(data[k]).trim()).length

  // Doble salida: el perfil se pasa explícito por botón, sin depender del
  // selector de arriba — así "Ficha Externa" siempre sale externa, aunque el
  // formulario esté puesto en canónico (y al revés).
  const handleGenerate=async(profileOverride)=>{
    if(!f('firstName')&&!f('lastName')){setError(T('errorRequired'));return}
    const perfil=profileOverride||profile
    setError('');setGenerating(perfil)
    try{
      const payload={...data,lang,profile:perfil,fullName:[f('firstName'),f('lastName')].filter(Boolean).join(' '),homePhone:f('homePhone')||f('cellPhone')}
      const res=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
      if(!res.ok)throw new Error()
      const blob=await res.blob()
      const url=URL.createObjectURL(blob)
      const a=document.createElement('a')
      const apellido=(f('lastName')||'CLIENTE').replace(/[^A-Z0-9]/gi,'_').toUpperCase().slice(0,20)
      const prefijo=perfil==='canonico'?'CANONICO_CIERRE':'GENERALES'
      a.href=url;a.download=`${prefijo}_${apellido}.docx`;a.click()
      URL.revokeObjectURL(url)
    }catch{setError(T('errorGenerate'))}
    setGenerating('')
  }
  const handleSave=()=>{
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a')
    a.href=url;a.download=`generales_${(f('lastName')||'cliente').toLowerCase()}.json`;a.click()
    URL.revokeObjectURL(url);setSaved(true)
  }
  const handleLoad=()=>{
    const input=document.createElement('input');input.type='file';input.accept='.json,.docx'
    // "Not generated by GeneralesGen" — inline trilingual (no i18n.js dependency)
    const notOurs=lang==='en'?'This file was not generated by GeneralesGen.'
      :lang==='fr'?'Ce fichier n’a pas été généré par GeneralesGen.'
      :'Este archivo no fue generado por GeneralesGen.'
    input.onchange=e=>{
      const file=e.target.files[0];if(!file)return
      const isDocx=(file.name||'').toLowerCase().endsWith('.docx')
      const reader=new FileReader()
      if(isDocx){
        // DOCX: extract embedded JSON from docProps/custom.xml (generalesgen_data).
        reader.onload=async ev=>{
          try{
            const zip=await JSZip.loadAsync(ev.target.result)
            const cx=zip.file('docProps/custom.xml')
            if(!cx)throw new Error('no-custom-props')
            const xml=await cx.async('string')
            const m=xml.match(/name="generalesgen_data"[^>]*>\s*<vt:lpwstr>([\s\S]*?)<\/vt:lpwstr>/)
            if(!m)throw new Error('no-generalesgen-data')
            // XML-unescape (&amp; last to avoid double-decoding), then JSON.parse.
            const raw=m[1]
              .replace(/&lt;/g,'<').replace(/&gt;/g,'>')
              .replace(/&quot;/g,'"').replace(/&apos;/g,"'")
              .replace(/&amp;/g,'&')
            setData(JSON.parse(raw));setSaved(true);setError('')
          }catch{setError(notOurs)}
        }
        reader.readAsArrayBuffer(file)
      }else{
        // JSON: existing behavior unchanged.
        reader.onload=ev=>{try{setData(JSON.parse(ev.target.result));setSaved(true);setError('')}catch{setError(T('errorJSON'))}}
        reader.readAsText(file)
      }
    }
    input.click()
  }

  return(
    <div style={S.page}>

      {/* HEADER */}
      <header style={S.header}>
        <div>
          <div style={{fontSize:20,fontWeight:'bold',letterSpacing:'0.05em',background:`linear-gradient(90deg,${C.gold},${C.goldBright},${C.gold})`,WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>GeneralesGen</div>
          <div style={{fontSize:10,color:C.dim,letterSpacing:'0.1em',textTransform:'uppercase'}}>Expat Advisor MX — {T('appSubtitle')}</div>
        </div>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          {/* LANGUAGE TOGGLE */}
          <div style={{display:'flex',gap:2,border:`1px solid ${C.border}`,borderRadius:5,overflow:'hidden'}}>
            {LANGS.map(l=>(
              <button key={l.code} onClick={()=>setLang(l.code)} style={{
                padding:'6px 10px',fontSize:11,fontWeight:'bold',cursor:'pointer',border:'none',fontFamily:'Arial,sans-serif',
                background:lang===l.code?'rgba(201,168,76,0.2)':'transparent',
                color:lang===l.code?C.gold:C.muted,transition:'all 0.15s',
              }}>{l.flag} {l.label}</button>
            ))}
          </div>
          <button style={S.btnSec} onClick={handleLoad}>{T('btnLoad')}</button>
          <button style={S.btnSec} onClick={handleSave}>{saved?T('btnSaved'):T('btnSave')}</button>
          <button style={{...S.btnSec,color:'rgba(231,76,60,0.6)',borderColor:'rgba(231,76,60,0.3)'}} onClick={()=>{if(confirm(T('clearConfirm'))){setData({});setSaved(false);setError('')}}}>{T('btnClear')}</button>
          <button style={{...S.btnSec,color:C.gold,borderColor:'rgba(201,168,76,0.5)',background:'rgba(201,168,76,0.08)'}} onClick={()=>{setData(DEMO_DATA);setSaved(false);setError('')}}>{T('btnDemo')}</button>
        </div>
      </header>

      {/* PROGRESS */}
      <div style={{background:'rgba(14,27,46,0.8)',borderBottom:`1px solid ${C.border}`,padding:'12px 24px'}}>
        <div style={{maxWidth:760,margin:'0 auto',display:'flex',alignItems:'center',gap:14}}>
          <div style={{flex:1,height:4,background:'rgba(201,168,76,0.1)',borderRadius:2,overflow:'hidden'}}>
            <div style={{height:'100%',width:`${Math.min(100,Math.round(filled/20*100))}%`,background:`linear-gradient(90deg,${C.gold},${C.goldBright})`,borderRadius:2,transition:'width 0.3s'}}/>
          </div>
          <div style={{fontSize:11,color:C.muted,whiteSpace:'nowrap'}}>{filled} {T('progressLabel')}</div>
        </div>
      </div>

      {/* FORM */}
      <main style={S.main}>
        <div style={{marginBottom:16}}>
          <h2 style={{fontSize:20,color:C.gold,margin:'0 0 6px',fontFamily:'Georgia,serif'}}>{T('appSubtitle')}</h2>
          <p style={{fontSize:12,color:C.muted,margin:0}}>{T('formSubtitle')}</p>
        </div>

        {/* OUTPUT PROFILE — preset of sections to render */}
        <div style={{marginBottom:20,display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
          <span style={{fontSize:11,fontWeight:'bold',color:C.muted,letterSpacing:'0.08em',textTransform:'uppercase'}}>{T('profileLabel')}</span>
          <div style={{display:'flex',gap:2,border:`1px solid ${C.border}`,borderRadius:5,overflow:'hidden'}}>
            {[['notarial',T('profileExterno')],['bancario',T('profileBancario')],['canonico',T('profileCanonico')]].map(([v,l])=>(
              <button key={v} onClick={()=>set('profile',v)} style={{
                padding:'7px 16px',fontSize:11,fontWeight:'bold',cursor:'pointer',border:'none',fontFamily:'Arial,sans-serif',
                background:profile===v?'rgba(201,168,76,0.2)':'transparent',
                color:profile===v?C.gold:C.muted,transition:'all 0.15s'}}>{l}</button>
            ))}
          </div>
        </div>

        <div style={S.card}>

          {/* ── 1. PERSONAL */}
          <SecHdr label={T('sec1')}/>
          <Row2>
            <Field fkey="firstName" label={T('firstName')} placeholder={T('phFirstName')} value={f('firstName')} onChange={set} required/>
            <Field fkey="lastName"  label={T('lastName')}  placeholder={T('phLastName')}  value={f('lastName')}  onChange={set} required/>
          </Row2>
          <Row2>
            <Field fkey="dob" label={T('dob')} placeholder={T('phDob')} value={f('dob')} onChange={set} type="date-text"/>
            <Field fkey="pob" label={T('pob')} placeholder={T('phPob')} value={f('pob')} onChange={set}/>
          </Row2>
          <Row2>
            <Field fkey="nationality" label={T('nationality')} type="select"
              options={[optBlank(),opt('Mexicana',T('optNatMex')),opt('American',T('optNatUS')),opt('Canadian',T('optNatCA')),opt('Other',T('optNatOther'))]}
              value={f('nationality')} onChange={set}/>
            <Field fkey="maritalStatus" label={T('maritalStatus')} type="select"
              options={[optBlank(),opt('Single',T('optSingle')),opt('Married',T('optMarried')),opt('Divorced',T('optDivorced')),opt('Widowed',T('optWidowed')),opt('CommonLaw',T('optCommonLaw'))]}
              value={f('maritalStatus')} onChange={set}/>
          </Row2>
          {isMarried&&(
            <Row1>
              <Field fkey="maritalRegime" label={T('maritalRegime')} type="select"
                options={[optBlank(),opt('SepProp',T('optSepProp')),opt('CommProp',T('optCommProp'))]}
                value={f('maritalRegime')} onChange={set}/>
            </Row1>
          )}
          {isMarried&&(
            <Row1>
              <Field fkey="spouseName" label={T('spouseName')} placeholder={T('phSpouseName')} value={f('spouseName')} onChange={set}/>
            </Row1>
          )}
          <Row1>
            <Field fkey="sexo" label={T('sexo')} type="select"
              options={[optBlank(),opt('M',T('optMale')),opt('F',T('optFemale'))]}
              value={f('sexo')} onChange={set}/>
          </Row1>
          <button type="button"
            style={{...S.btnSec,marginBottom:8,color:C.gold,borderColor:'rgba(201,168,76,0.4)'}}
            onClick={()=>set('showDualNat',!showDualNat)}>
            {showDualNat?'− ':'+ '}{T('btnAddDualNat')}
          </button>
          {showDualNat&&(
            <Row1>
              <Field fkey="otherNationality" label={T('otherNationality')} type="select"
                options={[optBlank(),opt('Mexicana',T('optNatMex')),opt('American',T('optNatUS')),opt('Canadian',T('optNatCA')),opt('Other',T('optNatOther'))]}
                value={f('otherNationality')} onChange={set}/>
            </Row1>
          )}

          {/* ── 2. ID */}
          <SecHdr label={T('sec2')}/>
          <Row2>
            <Field fkey="idType" label={T('idType')} type="select"
              options={isMexican
                ?[optBlank(),opt('INE',T('optIDIne')),opt('Passport',T('optIDPassport')),opt('License',T('optIDLicense'))]
                :[opt('Passport',T('optIDPassport')),opt('INE',T('optIDIne')),opt('Resident',T('optIDResident')),opt('License',T('optIDLicense'))]}
              value={f('idType')||(isMexican?'':'Passport')} onChange={set}/>
            <Field fkey="idNumber" label={T('idNumber')} placeholder={T('phIdNumber')} value={f('idNumber')} onChange={set}/>
          </Row2>
          <Row2>
            <Field fkey="idIssued" label={T('idIssued')} placeholder="YYYY" value={f('idIssued')} onChange={set}/>
            <Field fkey="idExpiry" label={T('idExpiry')} placeholder="YYYY" value={f('idExpiry')} onChange={set}/>
          </Row2>
          <Row1>
            <Field fkey="idIssuingAuth" label={T('idIssuingAuth')} placeholder={T('phIdAuth')} value={f('idIssuingAuth')} onChange={set}/>
          </Row1>
          {isForeign&&(
            <Row2>
              <Field fkey="legalStatus" label={T('legalStatus')} type="select"
                options={[optBlank(),opt('Tourist',T('optTourist')),opt('RT',T('optRT')),opt('RP',T('optRP'))]}
                value={f('legalStatus')} onChange={set}/>
              {isResident&&(
                <Field fkey="migraDocNumber" label={T('migraDocNumber')} placeholder={T('phMigraDoc')} value={f('migraDocNumber')} onChange={set}/>
              )}
            </Row2>
          )}

          {/* ── 3. TAX */}
          <SecHdr label={T('sec3')}/>
          {isMexican?(
            <Row2>
              <Field fkey="curp" label="CURP" placeholder="ROGR660427HJCMRL00" value={f('curp')} onChange={set}/>
              <Field fkey="rfc"  label="RFC"  placeholder="ROGR660427SK8"       value={f('rfc')}  onChange={set}/>
            </Row2>
          ):isResident?(
            <>
              <Row2>
                <Field fkey="curp" label={T('curpINM')} placeholder="XXXX000000XXXXXX00" value={f('curp')} onChange={set}/>
                <Field fkey="rfc"  label={T('rfcOptional')} placeholder="XXXX000000XXX" value={f('rfc')} onChange={set}/>
              </Row2>
              {isUS&&<Row1><Field fkey="ssn" label={T('ssnUS')} placeholder="XXX-XX-XXXX" value={f('ssn')} onChange={set}/></Row1>}
              {isCanadian&&<Row1><Field fkey="ssn" label={T('sinCA')} placeholder="NNN NNN NNN" value={f('ssn')} onChange={set}/></Row1>}
              {!isUS&&!isCanadian&&<Row1><Field fkey="ssn" label={T('taxOtherOpt')} placeholder="" value={f('ssn')} onChange={set}/></Row1>}
            </>
          ):isForeign?(
            <>
              {isUS&&<Row1><Field fkey="ssn" label={T('ssnUS')} placeholder="XXX-XX-XXXX" value={f('ssn')} onChange={set}/></Row1>}
              {isCanadian&&<Row1><Field fkey="ssn" label={T('sinCA')} placeholder="NNN NNN NNN" value={f('ssn')} onChange={set}/></Row1>}
              {!isUS&&!isCanadian&&(
                <div style={{padding:'8px 12px',background:'rgba(201,168,76,0.06)',border:'1px solid rgba(201,168,76,0.2)',borderRadius:4,fontSize:11,color:'rgba(201,168,76,0.7)',marginBottom:8}}>
                  {T('taxHint')}
                </div>
              )}
            </>
          ):null}

          {/* ── 4. CONTACT */}
          <SecHdr label={T('sec4')}/>
          <Row1><Field fkey="email" label={T('email')} placeholder="cliente@ejemplo.com" value={f('email')} onChange={set} type="email"/></Row1>
          <Row2>
            <Field fkey="cellPhone" label={T('cellPhone')} placeholder="+52 322 000 0000" value={f('cellPhone')} onChange={set} type="tel"/>
            <Field fkey="homePhone" label={T('homePhone')} placeholder="+1 555 000 0000" value={f('homePhone')} onChange={set} type="tel"/>
          </Row2>

          {/* ── 5. ADDRESS */}
          <SecHdr label={T('sec5')}/>
          <Row1><Field fkey="addressMX" label={T('addressMX')} placeholder={T('phAddressMX')} value={f('addressMX')} onChange={set} type="textarea"/></Row1>
          {!isForeign&&(
            <button type="button"
              style={{...S.btnSec,marginTop:8,color:C.gold,borderColor:'rgba(201,168,76,0.4)'}}
              onClick={()=>set('showAddressAbroad',!showAddressAbroad)}>
              {showAddressAbroad?'− ':'+ '}{lang==='en'?'Add address abroad':lang==='fr'?'Ajouter une adresse à l\u2019étranger':'Agregar domicilio en el extranjero'}
            </button>
          )}
          {(isForeign||showAddressAbroad)&&<Row1><Field fkey="addressAbroad" label={T('addressAbroad')} placeholder={T('phAddressAbroad')} value={f('addressAbroad')} onChange={set} type="textarea"/></Row1>}

          {/* ── 6. OCCUPATION / PROFESSION (personal — both profiles) */}
          <SecHdr label={T('sec6')}/>
          <Row2>
            <Field fkey="occupation" label={T('employmentStatus')} type="select"
              options={[optBlank(),opt('Employed',T('optEmployed')),opt('Retired',T('optRetired')),opt('Unemployed',T('optUnemployed'))]}
              value={f('occupation')} onChange={set}/>
            {isEmployed&&<Field fkey="occupationDetail" label={T('occupationDetail')} placeholder={T('phOccupation')} value={f('occupationDetail')} onChange={set}/>}
          </Row2>

          {/* ── FINANCIAL / KYC CLUSTER — only in the "Bancario" output profile */}
          {isBancario&&(<>
          {/* ── 11. ORIGEN DE RECURSOS / KYC */}
          <SecHdr label={T('sec11')}/>
          <Row1>
            <Field fkey="sourceOfFunds" label={T('sourceOfFunds')} placeholder="Ahorros" value={f('sourceOfFunds')} onChange={set}/>
          </Row1>
          <button type="button"
            style={{...S.btnSec,marginBottom:8,color:C.gold,borderColor:'rgba(201,168,76,0.4)'}}
            onClick={()=>set('showIntermediary',!showIntermediary)}>
            {showIntermediary?'− ':'+ '}{T('isIntermediary')}
          </button>
          {showIntermediary&&(
            <Row2>
              <Field fkey="isIntermediary" label={T('isIntermediary')} type="select"
                options={[optBlank(),opt('Si',T('optSiYes')),opt('No',T('optNoNo'))]}
                value={f('isIntermediary')} onChange={set}/>
              <Field fkey="intermediaryDetail" label={T('intermediaryDetail')} value={f('intermediaryDetail')} onChange={set}/>
            </Row2>
          )}

          {/* ── 12. BENEFICIARIO CONTROLADOR */}
          <ToggleSecHdr label={T('sec12')} show={showBeneficialOwner} onToggle={()=>set('showBeneficialOwner',!showBeneficialOwner)} color="#4A9FD6"/>
          <div style={{marginBottom:16}}/>
          {showBeneficialOwner&&(
            <>
              <Row1><Field fkey="boName" label={T('boName')} value={f('boName')} onChange={set}/></Row1>
              <Row2>
                <Field fkey="boRelationship" label={T('boRelationship')} value={f('boRelationship')} onChange={set}/>
                <Field fkey="boNationality" label={T('boNationality')} type="select"
                  options={[optBlank(),opt('Mexicana',T('optNatMex')),opt('American',T('optNatUS')),opt('Canadian',T('optNatCA')),opt('Other',T('optNatOther'))]}
                  value={f('boNationality')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="boIdType" label={T('boIdType')} type="select"
                  options={[optBlank(),opt('INE',T('optIDIne')),opt('Passport',T('optIDPassport')),opt('License',T('optIDLicense')),opt('Resident',T('optIDResident'))]}
                  value={f('boIdType')} onChange={set}/>
                <Field fkey="boIdNumber" label={T('boIdNumber')} value={f('boIdNumber')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="boCurp" label="CURP" value={f('boCurp')} onChange={set}/>
                <Field fkey="boRfc" label="RFC" value={f('boRfc')} onChange={set}/>
              </Row2>
              <Row1><Field fkey="boAddress" label={T('boAddress')} value={f('boAddress')} onChange={set} type="textarea"/></Row1>
            </>
          )}

          {/* ── 13. DATOS BANCARIOS */}
          <ToggleSecHdr label={T('sec13')} show={showBank} onToggle={()=>set('showBank',!showBank)} color="#4A9FD6"/>
          <div style={{marginBottom:16}}/>
          {showBank&&(
            <>
              <Row2>
                <Field fkey="bankName" label={T('bankName')} value={f('bankName')} onChange={set}/>
                <Field fkey="accountBeneficiary" label={T('accountBeneficiary')} value={f('accountBeneficiary')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="accountNumber" label={T('accountNumber')} value={f('accountNumber')} onChange={set}/>
                <Field fkey="clabe" label={T('clabe')} value={f('clabe')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="aba" label={T('aba')} value={f('aba')} onChange={set}/>
                <Field fkey="swift" label={T('swift')} value={f('swift')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="accountCurrency" label={T('accountCurrency')} placeholder="MXN / USD" value={f('accountCurrency')} onChange={set}/>
                <Field fkey="correspondentBank" label={T('correspondentBank')} value={f('correspondentBank')} onChange={set}/>
              </Row2>
              <Row1><Field fkey="correspondentAba" label={T('correspondentAba')} value={f('correspondentAba')} onChange={set}/></Row1>
              <Row1><Field fkey="bankAddress" label={T('bankAddress')} value={f('bankAddress')} onChange={set} type="textarea"/></Row1>
            </>
          )}

          {/* ── 14. EMPRESA / EMPLEADOR (bancario/escrow — solo si empleado) */}
          {isEmployed&&(
            <>
              <SecHdr label={T('sec14')}/>
              <Row2>
                <Field fkey="positionInCompany" label={T('position')}    placeholder={T('phPosition')}    value={f('positionInCompany')} onChange={set}/>
                <Field fkey="companyName"        label={T('companyName')} placeholder={T('phCompanyName')} value={f('companyName')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="companyType"  label={T('companyType')}  placeholder={T('phCompanyType')} value={f('companyType')} onChange={set}/>
                <Field fkey="companyPhone" label={T('companyPhone')} placeholder="+52 322 000 0000"   value={f('companyPhone')} onChange={set} type="tel"/>
              </Row2>
              <Row1><Field fkey="companyAddress" label={T('companyAddress')} placeholder={T('phCompanyAddr')} value={f('companyAddress')} onChange={set} type="textarea"/></Row1>
            </>
          )}
          </>)}
          {/* ── end financial/KYC cluster */}

          {/* ── 15/16. INMUEBLE + ANTECEDENTES NOTARIALES */}
          <ToggleSecHdr label={T('sec15')} show={showProperty} onToggle={()=>set('showProperty',!showProperty)} color="#5BA88C"/>
          <div style={{marginBottom:16}}/>
          {showProperty&&(
            <>
              <Row2>
                <Field fkey="condoName"  label={T('condoName')}  placeholder={T('phCondoName')}  value={f('condoName')}  onChange={set}/>
                <Field fkey="unitNumber" label={T('unitNumber')} placeholder={T('phUnitNumber')} value={f('unitNumber')} onChange={set}/>
              </Row2>
              <Row1>
                <Field fkey="propertyAddressMX" label={T('propertyAddressMX')} placeholder={T('phPropertyAddr')} value={f('propertyAddressMX')} onChange={set} type="textarea"/>
              </Row1>

              <SubLabel>{T('sec16')}</SubLabel>
              <Row2>
                <Field fkey="predialAccount" label={T('predialAccount')} placeholder={T('phPredial')}   value={f('predialAccount')} onChange={set}/>
                <Field fkey="cadastralKey"   label={T('cadastralKey')}   placeholder={T('phCadastral')} value={f('cadastralKey')}   onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="folioReal"            label={T('folioReal')}            placeholder={T('phFolioReal')}   value={f('folioReal')}            onChange={set}/>
                <Field fkey="antecedentDeedNumber" label={T('antecedentDeedNumber')} placeholder={T('phDeedNumber')}  value={f('antecedentDeedNumber')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="antecedentNotaryNumber" label={T('antecedentNotaryNumber')} placeholder={T('phNotaryNumber')} value={f('antecedentNotaryNumber')} onChange={set}/>
                <Field fkey="antecedentNotaryCity"   label={T('antecedentNotaryCity')}   placeholder={T('phNotaryCity')}   value={f('antecedentNotaryCity')}   onChange={set}/>
              </Row2>
              <Row1>
                <Field fkey="antecedentDate" label={T('antecedentDate')} placeholder={T('phDob')} value={f('antecedentDate')} onChange={set} type="date-text"/>
              </Row1>
              <Row1>
                <Field fkey="measuresAndBoundaries" label={T('measuresAndBoundaries')} placeholder={T('phMeasures')} value={f('measuresAndBoundaries')} onChange={set} type="textarea"/>
                <div style={{fontSize:10,color:C.dim,marginTop:4}}>⚠ {T('notaMeasures')}</div>
                <button type="button"
                  style={{...S.btnSec,marginTop:8,
                    color:copiedPerito?'#5BA88C':C.gold,
                    borderColor:copiedPerito?'rgba(91,168,140,0.6)':'rgba(201,168,76,0.4)',
                    background:copiedPerito?'rgba(91,168,140,0.10)':'transparent'}}
                  onClick={async()=>{
                    try{
                      await navigator.clipboard.writeText(generarTextoPerito(data))
                      setCopiedPerito(true)
                      setTimeout(()=>setCopiedPerito(false),2000)
                    }catch{ setError(T('errorGenerate')) }
                  }}>
                  {copiedPerito?T('copiedPerito'):T('btnCopyPerito')}
                </button>
              </Row1>
            </>
          )}

          {/* ── 17. DATOS DE CIERRE */}
          <ToggleSecHdr label={T('sec17')} show={showClosing} onToggle={()=>set('showClosing',!showClosing)} color="#5BA88C"/>
          <div style={{marginBottom:16}}/>
          {showClosing&&(
            <>
              <Row2>
                <div>
                  <Field fkey="priceUSD" label={T('priceUSD')} placeholder={T('phPriceUSD')} value={f('priceUSD')} onChange={set}/>
                  {f('priceUSD')&&<div style={{fontSize:10,color:C.goldBright,marginTop:4,fontStyle:'italic'}}>{bloqueMonto(f('priceUSD'),'USD')}</div>}
                </div>
                <div>
                  <Field fkey="priceMXN" label={T('priceMXN')} placeholder={T('phPriceMXN')} value={f('priceMXN')} onChange={set}/>
                  {f('priceMXN')&&<div style={{fontSize:10,color:C.goldBright,marginTop:4,fontStyle:'italic'}}>{bloqueMonto(f('priceMXN'),'MXN')}</div>}
                </div>
              </Row2>
              <Row2>
                <Field fkey="trustBank" label={T('trustBank')} type="select"
                  options={[optBlank(),opt('Banorte','Banorte'),opt('BanBajio','BanBajío'),opt('Scotiabank','Scotiabank'),opt('Monex','Monex'),opt('Other',T('optOtherBank'))]}
                  value={f('trustBank')} onChange={set}/>
                <div>
                  <Field fkey="trustContractNumber" label={T('trustContractNumber')} placeholder={T('phTrustContract')} value={f('trustContractNumber')} onChange={set}/>
                  {f('trustContractNumber')&&<div style={{fontSize:10,color:C.goldBright,marginTop:4,fontStyle:'italic'}}>{deletreoNotarial(f('trustContractNumber'))}</div>}
                </div>
              </Row2>
              <Row2>
                <Field fkey="notaryNumber"  label={T('notaryNumber')}  placeholder={T('phNotaryNumber')} value={f('notaryNumber')}  onChange={set}/>
                <Field fkey="escrowCompany" label={T('escrowCompany')} placeholder={T('phEscrow')}       value={f('escrowCompany')} onChange={set}/>
              </Row2>
            </>
          )}

          {/* ── 10. FIDEICOMISARIOS SUSTITUTOS */}
          <ToggleSecHdr label={T('sec10')} show={showFidei} onToggle={()=>set('showFidei',!showFidei)} color="#5BA88C"/>
          <div style={{marginBottom:16}}/>
          {showFidei&&(
            <>
              {[1,2,3,4].map(n=>{
                // Sustituto 1 siempre visible; 2/3/4 solo si el anterior tiene nombre.
                const prevHasName = n===1 || !!(data['fidei'+(n-1)+'Name']&&String(data['fidei'+(n-1)+'Name']).trim())
                if(!prevHasName) return null
                return (
                  <div key={n} style={{marginBottom:10,paddingBottom:10,borderBottom:n<4?'1px solid rgba(91,168,140,0.15)':'none'}}>
                    <SubLabel>{T('fideiSub')} {n}</SubLabel>
                    <Row2>
                      <Field fkey={'fidei'+n+'Name'} label={T('fideiName')} placeholder={T('phFideiName')} value={f('fidei'+n+'Name')} onChange={set}/>
                      <Field fkey={'fidei'+n+'Porcentaje'} label={T('fideiPorcentaje')} placeholder="0" type="number" value={f('fidei'+n+'Porcentaje')} onChange={set}/>
                    </Row2>
                  </div>
                )
              })}
              {/* Indicador de suma de porcentajes (informativo) */}
              {fideiSum>0&&(
                <div style={{display:'flex',alignItems:'center',gap:8,marginTop:4,fontSize:12,fontWeight:'bold',
                  color:fideiSum===100?'#5BA88C':'#E8C96A'}}>
                  <span>{fideiSum===100?T('fideiSumOk'):`${T('fideiSumLabel')}: ${fideiSum}%`}</span>
                </div>
              )}
            </>
          )}

          {/* ── 7. REF 1 */}
          <ToggleSecHdr label={T('sec7')} show={showRef1} onToggle={()=>set('showRef1',!showRef1)}/>
          <div style={{marginBottom:16}}/>
          {showRef1&&(
            <>
              <Row2>
                <Field fkey="ref1Name"  label={T('refName')}  placeholder={T('phRefName')}    value={f('ref1Name')}  onChange={set}/>
                <Field fkey="ref1Phone" label={T('refPhone')} placeholder="+52 322 000 0000"  value={f('ref1Phone')} onChange={set} type="tel"/>
              </Row2>
              <Row2>
                <Field fkey="ref1Email"   label={T('email')}      placeholder="email@ejemplo.com" value={f('ref1Email')}   onChange={set} type="email"/>
                <Field fkey="ref1Address" label={T('refAddress')} placeholder={T('phRefAddress')} value={f('ref1Address')} onChange={set}/>
              </Row2>
            </>
          )}

          {/* ── 8. REF 2 */}
          <ToggleSecHdr label={T('sec8')} show={showRef2} onToggle={()=>set('showRef2',!showRef2)}/>
          <div style={{marginBottom:16}}/>
          {showRef2&&(
            <>
              <Row2>
                <Field fkey="ref2Name"  label={T('refName')}  placeholder={T('phRefName')}    value={f('ref2Name')}  onChange={set}/>
                <Field fkey="ref2Phone" label={T('refPhone')} placeholder="+52 322 000 0000"  value={f('ref2Phone')} onChange={set} type="tel"/>
              </Row2>
              <Row2>
                <Field fkey="ref2Email"   label={T('email')}      placeholder="email@ejemplo.com" value={f('ref2Email')}   onChange={set} type="email"/>
                <Field fkey="ref2Address" label={T('refAddress')} placeholder={T('phRefAddress')} value={f('ref2Address')} onChange={set}/>
              </Row2>
            </>
          )}

          {/* ── 9. FORMATO BÁSICO — solo extranjeros */}
          {isForeign&&(
            <>
              <ToggleSecHdr label={T('sec9')} show={showMigra} onToggle={()=>set('showMigra',!showMigra)} color="#C084FC"/>
              <div style={{marginBottom:16}}/>
            </>
          )}
          {isForeign&&showMigra&&(
            <>
              <SubLabel>{T('subPersonal')}</SubLabel>
              <Row2>
                <Field fkey="numHijos" label={T('numHijos')} placeholder="0" value={f('numHijos')} onChange={set}/>
                <Field fkey="idiomaMaterno" label={T('idiomaMaterno')} placeholder={T('phIdioma')} value={f('idiomaMaterno')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="hablaEspanol" label={T('hablaEspanol')} type="select"
                  options={[optBlank(),opt('Si',T('optSiYes')),opt('No',T('optNoNo')),opt('Basico',T('optBasico'))]}
                  value={f('hablaEspanol')} onChange={set}/>
                <Field fkey="religion" label={T('religion')} placeholder={T('phReligion')} value={f('religion')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="raza" label={T('raza')} type="select"
                  options={[optBlank(),opt('Blanca',T('optBlanca')),opt('Amarilla',T('optAmarilla')),opt('Negra',T('optNegra')),opt('Nativa',T('optNativa')),opt('Mestiza',T('optMestiza'))]}
                  value={f('raza')} onChange={set}/>
                <Field fkey="escolaridad" label={T('escolaridad')} type="select"
                  options={[optBlank(),opt('None',T('optEduNone')),opt('Prim',T('optEduPrim')),opt('Sec',T('optEduSec')),opt('Prep',T('optEduPrep')),opt('Lic',T('optEduLic')),opt('Mae',T('optEduMae')),opt('Doc',T('optEduDoc')),opt('Pos',T('optEduPos'))]}
                  value={f('escolaridad')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="areaConocimiento" label={T('areaConocimiento')} placeholder={T('phArea')} value={f('areaConocimiento')} onChange={set}/>
              </Row2>

              <SubLabel>{T('subFiliacion')}</SubLabel>

              {/* ESTATURA */}
              <div style={{marginBottom:14}}>
                <label style={S.label}>{T('labelEstatura')}</label>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr',gap:8,alignItems:'end'}}>
                  <div>
                    <label style={{...S.label,fontSize:10,color:C.dim}}>{T('labelFeet')}</label>
                    <input style={S.input} type="number" min="3" max="8" placeholder="5"
                      value={data.heightFt||''}
                      onChange={e=>{const ft=e.target.value;set('heightFt',ft);const m=feetInchesToMeters(ft,data.heightIn||0);if(m)set('estatura',m)}}/>
                  </div>
                  <div>
                    <label style={{...S.label,fontSize:10,color:C.dim}}>{T('labelInches')}</label>
                    <input style={S.input} type="number" min="0" max="11" placeholder="10"
                      value={data.heightIn||''}
                      onChange={e=>{const inches=e.target.value;set('heightIn',inches);const m=feetInchesToMeters(data.heightFt||0,inches);if(m)set('estatura',m)}}/>
                  </div>
                  <div>
                    <label style={{...S.label,fontSize:10,color:C.goldBright}}>{T('labelMetros')}</label>
                    <input style={{...S.input,borderColor:'rgba(201,168,76,0.4)',color:C.gold}} type="text" placeholder="1.78"
                      value={f('estatura')} onChange={e=>set('estatura',e.target.value)}/>
                  </div>
                  <Field fkey="complexion" label={T('complexion')} type="select"
                    options={[optBlank(),opt('Delgada',T('optDelgada')),opt('Mediana',T('optMediana')),opt('Robusta',T('optRobusta'))]}
                    value={f('complexion')} onChange={set}/>
                </div>
              </div>

              {/* PESO */}
              <div style={{marginBottom:14}}>
                <label style={S.label}>{T('labelPeso')}</label>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr',gap:8,alignItems:'end'}}>
                  <div>
                    <label style={{...S.label,fontSize:10,color:C.dim}}>{T('labelLbs')}</label>
                    <input style={S.input} type="number" min="50" max="600" placeholder="175"
                      value={data.weightLbs||''}
                      onChange={e=>{const lbs=e.target.value;set('weightLbs',lbs);const kg=lbsToKg(lbs);if(kg)set('peso',kg)}}/>
                  </div>
                  <div>
                    <label style={{...S.label,fontSize:10,color:C.goldBright}}>{T('labelKg')}</label>
                    <input style={{...S.input,borderColor:'rgba(201,168,76,0.4)',color:C.gold}} type="text" placeholder="79.4"
                      value={f('peso')} onChange={e=>set('peso',e.target.value)}/>
                  </div>
                  <div style={{gridColumn:'span 2'}}>
                    <Field fkey="senas" label={T('senas')} placeholder={T('phSenas')} value={f('senas')} onChange={set}/>
                  </div>
                </div>
              </div>

              <SubLabel>{T('subResidencia')}</SubLabel>
              <Row2>
                <Field fkey="paisResidenciaAnterior" label={T('paisAnterior')} placeholder={T('phPaisAnterior')} value={f('paisResidenciaAnterior')} onChange={set}/>
                <Field fkey="tipoPoblacion" label={T('tipoPoblacion')} type="select"
                  options={[optBlank(),opt('Ciudad',T('optCiudad')),opt('Suburbio',T('optSuburbio')),opt('Pueblo',T('optPueblo')),opt('Aldea',T('optAldea')),opt('Caserio',T('optCaserio'))]}
                  value={f('tipoPoblacion')} onChange={set}/>
              </Row2>
              <Row2>
                <Field fkey="nombrePoblacion" label={T('nombrePoblacion')} placeholder={T('phNombrePob')} value={f('nombrePoblacion')} onChange={set}/>
                <Field fkey="estadoProvincia"  label={T('estadoProvincia')} placeholder={T('phEstadoProv')} value={f('estadoProvincia')} onChange={set}/>
              </Row2>

              <SubLabel>{T('subLaboral')}</SubLabel>
              <Row2>
                <Field fkey="actividadPrincipal" label={T('actividadPrincipal')} type="select"
                  options={[optBlank(),opt('Working',T('optTrabajar')),opt('Studying',T('optEstudiar')),opt('Hogar',T('optHogar')),opt('Retired',T('optJubilado')),opt('Minister',T('optMinistro')),opt('Investor',T('optRentista')),opt('Unemployed',T('optDesempleado'))]}
                  value={f('actividadPrincipal')} onChange={set}/>
                <Field fkey="ingresoMensualUSD" label={T('ingresoUSD')} placeholder={T('phIngreso')} value={f('ingresoMensualUSD')} onChange={set}/>
              </Row2>
              {isWorking&&(
                <>
                  <Row2>
                    <Field fkey="sectorTrabajo" label={T('sectorTrabajo')} type="select"
                      options={[optBlank(),opt('Agro','Agropecuario / Agriculture'),opt('Mining','Minería / Mining'),opt('Constr','Construcción / Construction'),opt('Manuf','Manufactura / Manufacturing'),opt('Commerce','Comercio / Commerce'),opt('Transport','Transportes / Transportation'),opt('Edu','Servicios educativos / Education'),opt('Health','Salud / Health'),opt('Tech','Tecnología / Technology'),opt('Gov','Gobierno / Government'),opt('Other','Otro / Other')]}
                      value={f('sectorTrabajo')} onChange={set}/>
                    <Field fkey="situacionTrabajo" label={T('situacionTrabajo')} type="select"
                      options={[optBlank(),opt('Employee','Empleado / Employee'),opt('Patron','Patrón / Employer'),opt('Independent','Independiente / Self-employed'),opt('DayLabor','Jornalero / Day laborer'),opt('Other','Otro / Other')]}
                      value={f('situacionTrabajo')} onChange={set}/>
                  </Row2>
                  <Row1>
                    <Field fkey="ocupacionTrabajo" label={T('ocupacionTrabajo')} type="select"
                      options={[optBlank(),opt('Prof','Profesionista / Professional'),opt('Exec','Directivo / Executive'),opt('Admin','Administrativo / Administrative'),opt('Sales','Comerciante / Sales'),opt('Services','Servicios / Services'),opt('Agro','Agropecuario / Agricultural'),opt('Industrial','Industrial'),opt('Other','Otro / Other')]}
                      value={f('ocupacionTrabajo')} onChange={set}/>
                  </Row1>
                </>
              )}

              <SubLabel>{T('subMexico')}</SubLabel>
              <Row2>
                <Field fkey="anosExpMexico"       label={T('anosExp')}        placeholder="0"  value={f('anosExpMexico')}       onChange={set}/>
                <Field fkey="periodoContratacion"  label={T('periodoContrat')} placeholder="12" value={f('periodoContratacion')}  onChange={set}/>
              </Row2>
            </>
          )}

        </div>

        {error&&<div style={{background:'rgba(231,76,60,0.1)',border:'1px solid rgba(231,76,60,0.3)',borderRadius:6,padding:'10px 16px',marginBottom:16,fontSize:13,color:'#E74C3C'}}>⚠ {error}</div>}

        {/* DOBLE SALIDA — un botón por documento, cada uno con su perfil fijo */}
        <div style={{display:'flex',gap:12,justifyContent:'flex-end',paddingTop:8,flexWrap:'wrap'}}>
          <button style={S.btnSec} onClick={handleSave}>{T('btnSaveJSON')}</button>
          <button style={{...S.btnSec,color:C.cream,borderColor:'rgba(245,240,232,0.35)',opacity:generating?0.6:1}}
            onClick={()=>handleGenerate('externo')} disabled={!!generating}>
            {generating==='externo'?T('btnGenerating'):T('btnDownloadExterno')}
          </button>
          <button style={{...S.btnPrimary,opacity:generating?0.6:1}}
            onClick={()=>handleGenerate('canonico')} disabled={!!generating}>
            {generating==='canonico'?T('btnGenerating'):T('btnDownloadCanonico')}
          </button>
        </div>
        <div style={{marginTop:10,fontSize:11,color:C.dim,lineHeight:1.6,textAlign:'right'}}>{T('dobleSalidaNota')}</div>

        <div style={{marginTop:24,padding:'12px 16px',background:'rgba(27,58,92,0.3)',borderLeft:`3px solid ${C.gold}`,borderRadius:4,fontSize:11,color:C.dim,lineHeight:1.6}}>
          <strong style={{color:C.muted}}>i18n:</strong> {T('footerNote')}
        </div>
      </main>

      <footer style={S.footer}>GeneralesGen v1.3  |  Expat Advisor MX  |  La Colmena 2026</footer>
    </div>
  )
}
