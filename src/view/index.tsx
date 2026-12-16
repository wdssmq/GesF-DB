/** 数据查看页：服务端渲染，只读展示数据源、近期条目与远程缓存。 */
import type { Child } from 'hono/jsx'
import style from './style.css'

type Row = Record<string, unknown>
interface CacheRow { sourceId: string; cache: Row }

function text(value: unknown): string {
    return String(value ?? '')
}

function Table({ headers, rows }: { headers: string[]; rows: Child[] }) {
    return <table>
        <thead><tr>{headers.map(h => <th>{h}</th>)}</tr></thead>
        <tbody>{rows}</tbody>
    </table>
}

export function View({ sources, entries, caches }: { sources: Row[]; entries: Row[]; caches: CacheRow[] }) {
    const sourceRows = sources.map(row => <tr>
        <td>{text(row.id)}</td><td>{text(row.title)}</td><td>{text(row.category)}</td>
        <td>{text(row.format)}</td><td>{text(row.updated_at)}</td></tr>)
    const entryRows = entries.map(row => <tr>
        <td>{text(row.source_id)}</td>
        <td><a href={text(row.link)}>{text(row.title)}</a></td>
        <td>{text(row.published)}</td><td>{text(row.summary)}</td></tr>)
    const cacheRows = caches.map(({ sourceId, cache }) => {
        const items = Array.isArray(cache.entries) ? cache.entries as Row[] : []
        return <tr>
            <td>{text(sourceId)}</td><td>{text(cache.title)}</td><td>{text(cache.updated)}</td><td>{items.length}</td>
            <td><details><summary>{items.length} 条</summary><ul>
                {items.map(item => <li><a href={text(item.link)}>{text(item.title)}</a> {text(item.published)}</li>)}
            </ul></details></td>
        </tr>
    })

    return <html lang="zh-CN">
        <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width,initial-scale=1" />
            <title>GesF-DB 数据查看</title>
            <style>{style}</style>
        </head>
        <body>
            <h1>GesF-DB 数据查看</h1>
            <h2>数据源（{sources.length}）</h2>
            <Table headers={['id', 'title', 'category', 'format', 'updated_at']} rows={sourceRows} />
            <h2>最近条目（{entries.length}）</h2>
            <Table headers={['source_id', 'title', 'published', 'summary']} rows={entryRows} />
            <h2>远程 cache（{caches.length}）</h2>
            <Table headers={['source_id', 'title', 'updated', 'entries', '内容']} rows={cacheRows.length ? cacheRows : [<tr><td colspan={5}>无缓存</td></tr>]} />
        </body>
    </html>
}
