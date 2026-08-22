import { NextResponse } from 'next/server'
import { Packer } from 'docx'
import { buildDocument } from '../../lib/builder.js'

// docx depends on Node APIs; pin the route to the Node.js runtime (not Edge).
export const runtime = 'nodejs'

// La ruta solo hace de ruta: el armado del .docx vive en app/lib/builder.js
// para que los scripts headless lo importen sin pasar por Next.

export async function POST(request) {
  try {
    const data = await request.json()
    const lang = data.lang || 'es'
    const doc = buildDocument(data, lang)
    const buffer = await Packer.toBuffer(doc)

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': 'attachment; filename="GENERALES.docx"',
      },
    })
  } catch (err) {
    console.error('GeneralesGen error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
