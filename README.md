# GesF-DB

GesF 体系的独立数据服务：用 Cloudflare Workers + D1 + KV 承载 feed 条目与时序指标，作为静态 `data/feed` 之外的补充。

## 使用 Wrangler CLI 开发

> wrangler 安装和登录见下方链接：
>
> wdssmq/fadian-cf：[https://github.com/wdssmq/fadian-cf#readme](https://github.com/wdssmq/fadian-cf#readme "wdssmq/fadian-cf")

## 初始配置

### 克隆项目并安装依赖

```
git clone https://github.com/wdssmq/GesF-DB.git
cd GesF-DB
pnpm install
```

### 初始化 D1 表结构

```
# 本地
pnpm db:init

# 线上（首次部署前）
wrangler d1 execute gesf-db --remote --file=init/schema.sql
```

### 设置 Secrets 变量

写接口需要 `DB_TOKEN`，本地在 `.dev.vars` 中设置，线上用 secret 注入：

```
DB_TOKEN = xxx
```

```
wrangler secret put DB_TOKEN
wrangler secret list
```

### 运行 / 发布

```
pnpm dev       # 本地调试
pnpm deploy    # 发布
```

接口见 `src/routes/`，表结构见 `init/schema.sql`。

## 许可

MIT，详见 [LICENSE](LICENSE)。

## 投喂支持

爱发电：[https://afdian.com/a/wdssmq](https://afdian.com/a/wdssmq "沉冰浮水正在创作和 z-blog 相关或无关的各种有用或没用的代码 | 爱发电")

哔哩哔哩：[https://space.bilibili.com/44744006](https://space.bilibili.com/44744006 "沉冰浮水的个人空间\_哔哩哔哩\_bilibili")「投币或充电」「[大会员卡券领取 - bilibili](https://account.bilibili.com/account/big/myPackage "大会员卡券领取 - bilibili")」

RSS 订阅：[https://feed.wdssmq.com](https://feed.wdssmq.com "沉冰浮水博客的 RSS 订阅地址") 「[「言说」RSS 是一种态度！！](https://www.wdssmq.com/post/20201231613.html "「言说」RSS 是一种态度！！")」

在更多平台关注我：[https://www.wdssmq.com/guestbook.html#其他出没站点和信息](https://www.wdssmq.com/guestbook.html#%E5%85%B6%E4%BB%96%E5%87%BA%E6%B2%A1%E5%9C%B0%E7%82%B9%E5%92%8C%E4%BF%A1%E6%81%AF "在更多平台关注我")

更多「小代码」：[https://cn.bing.com/search?q=小代码+沉冰浮水](https://cn.bing.com/search?q=%E5%B0%8F%E4%BB%A3%E7%A0%81+%E6%B2%89%E5%86%B0%E6%B5%AE%E6%B0%B4 "小代码 沉冰浮水 - 必应搜索")

<!-- ##################################### -->
