import { Hono } from 'hono'
import type { Env } from '../types.ts'

export const metrics = new Hono<{ Bindings: Env }>()

metrics.post('/metrics', async (c) => {
    const b = await c.req.json() as Record<string, string>
    if (!b.sourceId || !b.metric || b.value === undefined) return c.json({ ok: false, msg: 'sourceId/metric/value required' }, 400)
    await c.env.DB.prepare(
        `INSERT INTO metrics (source_id, metric, value, recorded_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(source_id, metric, recorded_at) DO UPDATE SET value=excluded.value`,
    ).bind(b.sourceId, b.metric, b.value, b.recordedAt ?? new Date().toISOString()).run()
    return c.json({ ok: true })
})

metrics.get('/metrics/:sourceId/:metric', async (c) => {
    const r = await c.env.DB.prepare('SELECT value, recorded_at FROM metrics WHERE source_id=? AND metric=? ORDER BY recorded_at DESC')
        .bind(c.req.param('sourceId'), c.req.param('metric')).all()
    return c.json({ ok: true, data: r.results })
})
