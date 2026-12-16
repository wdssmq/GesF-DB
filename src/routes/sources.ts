import { Hono } from 'hono'
import type { Env } from '../types.ts'

export const sources = new Hono<{ Bindings: Env }>()

sources.post('/sources', async (c) => {
    const b = await c.req.json() as Record<string, string>
    if (!b.id || !b.title) return c.json({ ok: false, msg: 'id/title required' }, 400)
    await c.env.DB.prepare(
        `INSERT INTO sources (id, title, homepage, category, format, config, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET title=excluded.title, homepage=excluded.homepage,
           category=excluded.category, format=excluded.format, config=excluded.config, updated_at=excluded.updated_at`,
    ).bind(b.id, b.title, b.homepage ?? '', b.category ?? '', b.format ?? '', b.config ?? '', new Date().toISOString()).run()
    return c.json({ ok: true })
})

sources.get('/sources', async (c) => {
    const data = (await c.env.DB.prepare('SELECT * FROM sources').all()).results
    return c.json({ ok: true, data })
})
