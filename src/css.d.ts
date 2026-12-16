/** 允许以默认导入方式把 .css 作为字符串引入（Wrangler Text 规则）。 */
declare module '*.css' {
    const content: string
    export default content
}
