import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../src/index.tsx'
import { authHeaders, createEnv, req, body, type Row} from './env.ts'

test('写操作需要鉴权', async () => {
    const { env } = createEnv()
    const res = await worker.fetch(req('/v1/sources', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), env)
    assert.equal(res.status, 401)
})

test('token 未配置时写入直接拒绝，Bearer undefined 不再生效', async () => {
    const { env } = createEnv('')
    const payload = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    const noToken = await worker.fetch(req('/v1/sources', payload), env)
    assert.equal(noToken.status, 500)
    const forged = await worker.fetch(req('/v1/sources', {
        ...payload, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer undefined' },
    }), env)
    assert.equal(forged.status, 500)
})

test('查看页公开访问并转义内容', async () => {
    const { env } = createEnv()
    await worker.fetch(req('/v1/sources', {
        method: 'POST', headers: authHeaders('test-token'),
        body: JSON.stringify({ id: 'x', title: '<script>alert(1)</script>' }),
    }), env)
    await worker.fetch(req('/v1/entries:batch', {
        method: 'POST', headers: authHeaders('test-token'),
        body: JSON.stringify({ sourceId: 'x', entries: [{ entryKey: 'e', title: '条目', link: 'https://x/e' }] }),
    }), env)
    const res = await worker.fetch(req('/view'), env)
    assert.equal(res.status, 200)
    assert.match(res.headers.get('Content-Type') ?? '', /text\/html/)
    const html = await res.text()
    assert.match(html, /GesF-DB 数据查看/)
    assert.match(html, /条目/)
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/)
    assert.match(html, /&lt;script&gt;/)
})

test('注册数据源并读取', async () => {
    const { env } = createEnv()
    const put = await worker.fetch(req('/v1/sources', {
        method: 'POST', headers: authHeaders('test-token'),
        body: JSON.stringify({ id: 'blog-x', title: '博客', category: 'article', format: 'rss' }),
    }), env)
    assert.equal(put.status, 200)
    const res = await worker.fetch(req('/v1/sources'), env)
    const data = await body<{ data: Row[] }>(res)
    assert.equal(data.data.length, 1)
    assert.equal(data.data[0].id, 'blog-x')
})

test('批量写入条目按 link 去重，feed 按发布时间排序并限流', async () => {
    const { env } = createEnv()
    await worker.fetch(req('/v1/entries:batch', {
        method: 'POST', headers: authHeaders('test-token'),
        body: JSON.stringify({ sourceId: 'blog-x', entries: [
            { entryKey: 'a', title: '旧', link: 'https://x/1', published: '2026-01-01' },
            { entryKey: 'b', title: '新', link: 'https://x/2', published: '2026-02-01' },
        ] }),
    }), env)
    await worker.fetch(req('/v1/entries:batch', {
        method: 'POST', headers: authHeaders('test-token'),
        body: JSON.stringify({ sourceId: 'blog-x', entries: [
            { entryKey: 'a', title: '旧-改', link: 'https://x/1', published: '2026-01-01' },
        ] }),
    }), env)
    const res = await worker.fetch(req('/v1/feed/blog-x?limit=5'), env)
    const data = await body<{ data: Array<{ title: string }> }>(res)
    assert.equal(data.data.length, 2)
    assert.equal(data.data[0].title, '新')
    assert.equal(data.data[1].title, '旧-改')
})

test('指标写入与时间范围读取', async () => {
    const { env } = createEnv()
    await worker.fetch(req('/v1/metrics', {
        method: 'POST', headers: authHeaders('test-token'),
        body: JSON.stringify({ sourceId: 'sns-x', metric: 'followers', value: 100, recordedAt: '2026-01-01' }),
    }), env)
    const res = await worker.fetch(req('/v1/metrics/sns-x/followers'), env)
    const data = await body<{ data: Array<{ value: number }> }>(res)
    assert.equal(data.data.length, 1)
    assert.equal(data.data[0].value, 100)
})

test('state 读写往返', async () => {
    const { env } = createEnv()
    await worker.fetch(req('/v1/state/zbp-order', {
        method: 'PUT', headers: authHeaders('test-token'),
        body: JSON.stringify({ value: ['zbp-1', 'zbp-2'] }),
    }), env)
    const res = await worker.fetch(req('/v1/state/zbp-order'), env)
    const data = await body<{ data: string[] }>(res)
    assert.deepEqual(data.data, ['zbp-1', 'zbp-2'])
})

test('查看页展示 KV cache', async () => {
    const { env } = createEnv()
    await worker.fetch(req('/v1/sources', {
        method: 'POST', headers: authHeaders('test-token'),
        body: JSON.stringify({ id: 'cache-x', title: '缓存源' }),
    }), env)
    await worker.fetch(req('/v1/state/cache-x-cache', {
        method: 'PUT', headers: authHeaders('test-token'),
        body: JSON.stringify({ value: { title: 'cache 标题', updated: '2026-12-16T00:00:00Z', entries: [{ id: 'c1', title: '缓存条目', link: 'https://x/c1', published: '2026-12-16T00:00:00Z' }] } }),
    }), env)
    const res = await worker.fetch(req('/view'), env)
    const html = await res.text()
    assert.match(html, /远程 cache/)
    assert.match(html, /cache 标题/)
    assert.match(html, /缓存条目/)
    assert.match(html, /https:\/\/x\/c1/)
})

test('未知路径返回 JSON 404', async () => {
    const { env } = createEnv()
    for (const path of ['/nope', '/v1/nope']) {
        const res = await worker.fetch(req(path), env)
        assert.equal(res.status, 404)
        const data = await body<{ ok: boolean; msg: string }>(res)
        assert.equal(data.ok, false)
        assert.equal(data.msg, 'not found')
    }
})
