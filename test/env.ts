export type Row = Record<string, unknown>

export function createEnv(token = 'test-token') {
    const sources: Row[] = []
    const entries: Row[] = []
    const metrics: Row[] = []
    const kv = new Map<string, unknown>()

    function prepare(sql: string) {
        const s = sql.replace(/\s+/g, ' ').trim()
        let values: unknown[] = []
        const stmt = {
            bind(...v: unknown[]) { values = v; return stmt },
            async run() {
                if (s.startsWith('INSERT INTO sources')) {
                    const [id, title, homepage, category, format, config, updated_at] = values
                    const row = { id, title, homepage, category, format, config, updated_at }
                    const i = sources.findIndex(x => x.id === id)
                    if (i >= 0) sources[i] = row; else sources.push(row)
                } else if (s.startsWith('INSERT INTO entries')) {
                    const [source_id, entry_key, title, link, summary, published, created_at] = values
                    const row = { source_id, entry_key, title, link, summary, published, created_at }
                    const i = entries.findIndex(x => x.source_id === source_id && x.link === link)
                    if (i >= 0) entries[i] = { ...entries[i], ...row }; else entries.push(row)
                } else if (s.startsWith('INSERT INTO metrics')) {
                    const [source_id, metric, value, recorded_at] = values
                    const row = { source_id, metric, value, recorded_at }
                    const i = metrics.findIndex(x => x.source_id === source_id && x.metric === metric && x.recorded_at === recorded_at)
                    if (i >= 0) metrics[i] = row; else metrics.push(row)
                }
                return {}
            },
            async all() {
                if (s.includes('FROM sources')) {
                    if (s.includes('ORDER BY id')) return { results: [...sources].sort((a, b) => String(a.id).localeCompare(String(b.id))) }
                    return { results: [...sources] }
                }
                if (s.includes('FROM entries') && s.includes('source_id=?')) {
                    const [source_id, limit] = values
                    const rows = entries.filter(x => x.source_id === source_id)
                        .sort((a, b) => String(b.published).localeCompare(String(a.published)))
                        .slice(0, Number(limit))
                        .map(({ entry_key, title, link, summary, published }) => ({ entry_key, title, link, summary, published }))
                    return { results: rows }
                }
                if (s.includes('FROM entries')) {
                    const match = s.match(/LIMIT (\d+)/)
                    const limit = match ? Number(match[1]) : entries.length
                    const rows = [...entries].sort((a, b) => String(b.published).localeCompare(String(a.published)))
                        .slice(0, limit)
                        .map(({ source_id, title, link, summary, published }) => ({ source_id, title, link, summary, published }))
                    return { results: rows }
                }
                if (s.includes('FROM metrics') && s.includes('source_id=?')) {
                    const [source_id, metric] = values
                    const rows = metrics.filter(x => x.source_id === source_id && x.metric === metric)
                        .sort((a, b) => String(b.recorded_at).localeCompare(String(a.recorded_at)))
                        .map(({ value, recorded_at }) => ({ value, recorded_at }))
                    return { results: rows }
                }
                return { results: [] }
            },
        }
        return stmt
    }

    const env = {
        DB: { prepare },
        STATE: {
            async get(key: string) { return kv.has(key) ? kv.get(key) : null },
            async put(key: string, value: string) { kv.set(key, JSON.parse(value)) },
        },
        DB_TOKEN: token,
    }
    return { env: env as never, sources, entries, metrics, token }
}

export const req = (path: string, init?: RequestInit) => new Request(`http://localhost${path}`, init)
export const authHeaders = (token: string) => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` })

export async function body<T>(res: Response): Promise<T> {
    return await res.json() as T
}
