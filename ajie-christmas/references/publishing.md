# 自建 Cloudflare Pages + KV

日常制作请用 [已上线的制作页](https://ajietech6-noel.pages.dev/)。以下仅供需要独立运营的维护者使用。

1. 在 ajie-christmas 目录下运行 `python scripts/create.py dist --pages`。生成的 dist 含制作页 index.html、收件页 gift.html、通用封面 noel.jpg、_worker.js、_routes.json 和 _headers。自建站点请将 scripts/create.py 中的 og:image 地址换为自己的 HTTPS 封面地址。先核实四首录音的发布权限。不要上传整个工程目录。
2. 登录自己的 Cloudflare 账户，准备 Pages 项目和独立 KV 命名空间。将 wrangler.example.jsonc 复制为 wrangler.jsonc，换成实际项目名和命名空间 ID。绑定名保持 GIFTS。不要提交本机配置或令牌。
3. 运行 `node scripts/test-expiry.mjs`。确认目标账户和项目后，用 Wrangler 在该目录执行 `npx wrangler pages deploy dist --project-name 你的项目名 --branch main`。使用该项目返回的正式 HTTPS 地址。自建版的页面和 /api/cards 使用同一域名。普通本机版默认连接阿杰的线上服务。
4. 上传测试照片和短音频，生成链接，用独立浏览器和手机微信打开完整链接，核对照片、祝福、曲目和播放。另测内置音乐、微信转发封面、长按保存贺卡、识别二维码和拆信播放。确认返回的 expires 约为创建后 2592000 秒，KV 的 expiration 向上取整到秒。测试用模拟时钟检查到期前后，不能代替真实网络验证。

## 维护

只有 /api/* 走 Pages Functions。POST /api/cards 写入加密内容，GET /api/cards/{id} 在到期时返回 410。读取端保留已有链接兼容。不要记录完整链接或片段。刚创建的链接跨地区读取可能需稍等。请检查 KV 用量和平台限额，免费额度用尽时新操作可能失败。

[Pages 绑定](https://developers.cloudflare.com/pages/functions/bindings/) · [KV 过期参数](https://developers.cloudflare.com/kv/api/write-key-value-pairs/) · [免费额度](https://developers.cloudflare.com/kv/platform/pricing/)
