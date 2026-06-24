import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/homepage → { sections: [...], publishedAt, draftAt }
// PUT /api/homepage → save { sections, publish?: boolean }

export async function GET() {
  try {
    const configRow = await db.setting.findUnique({ where: { id: 'homepage.sections' } })
    const publishedAtRow = await db.setting.findUnique({ where: { id: 'homepage.publishedAt' } })
    let sections: any[] = []
    if (configRow?.value) {
      try { sections = JSON.parse(configRow.value) } catch { sections = [] }
    }
    return NextResponse.json({
      sections,
      publishedAt: publishedAtRow?.value || null,
      hasConfig: sections.length > 0,
    })
  } catch (e) {
    console.error('[homepage.get]', e)
    return NextResponse.json({ error: 'Failed to load homepage' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { sections, publish } = await req.json()
    if (!Array.isArray(sections)) {
      return NextResponse.json({ error: 'sections must be an array' }, { status: 400 })
    }
    // Strip non-serializable fields (icon components) — keep icon as string name
    const clean = sections.map((s: any) => ({
      id: s.id,
      type: s.type,
      label: s.label,
      icon: typeof s.icon === 'string' ? s.icon : s.icon?.displayName || s.icon?.name || s.type,
      gradient: s.gradient,
      visible: s.visible !== false,
      title: s.title || '',
      subtitle: s.subtitle || '',
      buttonText: s.buttonText || '',
      bgColor: s.bgColor || '',
      imageUrl: s.imageUrl || '',
      productCount: s.productCount || 0,
      items: s.items || [],
    }))

    await db.setting.upsert({
      where: { id: 'homepage.sections' },
      create: { id: 'homepage.sections', value: JSON.stringify(clean) },
      update: { value: JSON.stringify(clean) },
    })

    const now = new Date().toISOString()
    if (publish) {
      await db.setting.upsert({
        where: { id: 'homepage.publishedAt' },
        create: { id: 'homepage.publishedAt', value: now },
        update: { value: now },
      })
      await db.auditLog.create({
        data: { action: 'homepage.publish', module: 'Homepage', user: 'Admin', details: `Published ${clean.length} sections` },
      })
    } else {
      await db.setting.upsert({
        where: { id: 'homepage.draftAt' },
        create: { id: 'homepage.draftAt', value: now },
        update: { value: now },
      })
    }

    return NextResponse.json({
      ok: true,
      published: !!publish,
      publishedAt: publish ? now : null,
      count: clean.length,
    })
  } catch (e) {
    console.error('[homepage.put]', e)
    return NextResponse.json({ error: 'Failed to save homepage' }, { status: 500 })
  }
}
