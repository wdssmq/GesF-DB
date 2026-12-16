import { Hono } from 'hono'
import type { Env } from '../types.ts'

export const state = new Hono<{ Bindings: Env }>()

state.get('/state/:key', async (c) => {
    return c.json({ ok: true, data: await c.env.STATE.get(c.req.param('key'), 'json') })
})

state.put('/state/:key', async (c) => {
    const b = await c.req.json() as { value: unknown }
    await c.env.STATE.put(c.req.param('key'), JSON.stringify(b.value))
    return c.json({ ok: true })
})
