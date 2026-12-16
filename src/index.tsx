import { Hono } from 'hono'
import { View } from './view/index.tsx'
import { sources } from './routes/sources.ts'
import { entries } from './routes/entries.ts'
import { metrics } from './routes/metrics.ts'
import { state } from './routes/state.ts'
import type { Env } from './types.ts'

const app = new Hono<{ Bindings: Env }>()

app.use('*', async (c, next) => {
    c.header('Access-Control-Allow-Origin', '*')
    if (c.req.method === 'GET') return next()
    if (!c.env.DB_TOKEN) return c.json({ ok: false, msg: 'server token not configured' }, 500)
    if (c.req.header('Authorization') !== `Bearer ${c.env.DB_TOKEN}`) {
        return c.json({ ok: false, msg: 'unauthorized' }, 401)
    }
    return next()
})

app.onError((err, c) => c.json({ ok: false, msg: err.message }, 500))
app.notFound((c) => c.json({ ok: false, msg: 'not found' }, 404))

app.get('/view', async (c) => {
    const sources = (await c.env.DB.prepare('SELECT * FROM sources ORDER BY id').all()).results
    const entries = (await c.env.DB.prepare('SELECT source_id, title, link, summary, published FROM entries ORDER BY published DESC LIMIT 100').all()).results
    const caches: Array<{ sourceId: string; cache: Record<string, unknown> }> = []
    for (const source of sources) {
        const cache = await c.env.STATE.get(`${String(source.id)}-cache`, 'json')
        if (cache && typeof cache === 'object') caches.push({ sourceId: String(source.id), cache: cache as Record<string, unknown> })
    }
    return c.html(<View sources={sources} entries={entries} caches={caches} />)
})

const v1 = new Hono<{ Bindings: Env }>()
v1.route('/', sources)
v1.route('/', entries)
v1.route('/', metrics)
v1.route('/', state)
app.route('/v1', v1)

export default app
