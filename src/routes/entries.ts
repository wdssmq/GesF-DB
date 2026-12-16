import { Hono } from 'hono'
import type { Env } from '../types.ts'

export const entries = new Hono<{ Bindings: Env }>()

entries.post('/entries:batch', async (c) => {
    const b = await c.req.json() as { sourceId: string; entries: Record<string, string>[] }
    if (!b.sourceId || !Array.isArray(b.entries)) return c.json({ ok: false, msg: 'sourceId/entries required' }, 400)
    const now = new Date().toISOString()
    for (const item of b.entries) {
        await c.env.DB.prepare(
            `INSERT INTO entries (source_id, entry_key, title, link, summary, published, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(source_id, link) DO UPDATE SET title=excluded.title,
               summary=excluded.summary, published=excluded.published`,
        ).bind(b.sourceId, item.entryKey ?? '', item.title, item.link, item.summary ?? '', item.published ?? now, now).run()
    }
    return c.json({ ok: true, data: { count: b.entries.length } })
})

entries.get('/feed/:sourceId', async (c) => {
    const limit = Number(c.req.query('limit')) || 100
    const r = await c.env.DB.prepare('SELECT entry_key, title, link, summary, published FROM entries WHERE source_id=? ORDER BY published DESC LIMIT ?')
        .bind(c.req.param('sourceId'), limit).all()
    return c.json({ ok: true, data: r.results })
})
