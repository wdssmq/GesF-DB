export interface Stmt {
    bind(...values: unknown[]): Stmt
    run(): Promise<unknown>
    all(): Promise<{ results: Record<string, unknown>[] }>
}
export interface D1 { prepare(sql: string): Stmt }
export interface KV {
    get(key: string, type: 'json'): Promise<unknown>
    put(key: string, value: string): Promise<void>
}
export interface Env { DB: D1; STATE: KV; DB_TOKEN: string }
