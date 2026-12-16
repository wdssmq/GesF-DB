/** 测试环境把 .css 作为文本加载，与 Wrangler 的 Text 规则保持一致。 */
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

registerHooks({
    load(url, context, nextLoad) {
        if (url.endsWith('.css')) {
            const source = readFileSync(fileURLToPath(url), 'utf8')
            return { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(source)};` }
        }
        return nextLoad(url, context)
    },
})
