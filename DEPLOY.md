# 幻灵宝典 · 部署清单

> 站点：VitePress 2.0-alpha.20 · 构建命令 `pnpm build` · 输出目录 `docs/.vitepress/dist`

## 一、部署站点本体

### Netlify 主入口

[幻灵宝典](https://hl99.netlify.app/) 使用 Netlify 的 `hl99` 项目，站点根路径为 `/`。当前通过 CLI 手动发布，推送到 GitHub 后需单独更新 Netlify。登录后先核对团队、项目名称与正式地址。

1. 在仓库根目录执行 `WIKI_BASE=/ DEPLOY_URL=https://hl99.netlify.app/ pnpm verify`。确认站点地图和页面规范地址使用新域名。
2. 核对 `docs/.vitepress/dist` 中的 `_headers`。仅带内容指纹的 `/assets/*` 长期缓存，HTML 和 `hashmap.json` 保持重新验证。不要把固定名称的文件放到 `docs/public/assets/`。
3. 确认发布目标后执行 `netlify deploy --site hl99 --prod --no-build --dir docs/.vitepress/dist`。只上传构建输出。发布后用未登录的浏览器访问首页和内页，确认暗色样式、首页角色图、搜索与宠物弹窗正常。
4. 在浏览器网络面板中确认带指纹的 CSS 和 JS 返回 `Cache-Control: public,max-age=31536000,immutable`。首页不应在输入关键词前加载检索索引。若直连慢，分别记录 HTML 首字节、脚本、样式和 OSS 图片耗时。

[旧入口](https://hl25.netlify.app/) 保留原版本，方便已分享的链接和旧浏览器存档继续使用。两个站点独立发布。火任务进度按域名保存在浏览器里，换站时可在旧站火任务的“备份与重置”中复制备份，再到新站导入。

### Vercel

1. 仓库推到 GitHub（本目录 `huanling-wiki` 作为仓库根；若放在 monorepo 子目录，Vercel 项目里把 **Root Directory** 设为 `huanling-wiki`）
2. 在 Vercel 导入仓库，选择 Node.js 24.x。仓库根目录的 `vercel.json` 指定了依赖安装、构建、输出目录以及无扩展名链接的映射。升级 `package.json` 的 pnpm 版本时同步更新两条命令。
3. 环境变量（Project → Settings → Environment Variables）：

   | 变量 | 说明 |
   |---|---|
   | `TWIKOO_ENV_ID` | Twikoo 服务端地址（见下），如 `https://hl-twikoo-xxx.vercel.app` |
   | `TWIKOO_CLIENT_VERSION` | 评论前端版本，与所部署的 Twikoo 后端保持一致。默认沿用 1.6.44 |
   | `DEPLOY_URL` | 正式站完整地址，用于生成 sitemap、规范网址和分享网址。默认使用 Vercel 提供的 `VERCEL_PROJECT_PRODUCTION_URL`，两者均为空时省略这三项 |

4. 部署后绑定自定义域名（Settings → Domains）

### GitHub Pages 备用入口

[备用站](https://chenychenyu.github.io/hl_doc/) 使用同一仓库的 `main` 分支。Settings → Pages → Source 选择 GitHub Actions。发布流程在 [pages.yml](.github/workflows/pages.yml)，先构建并验证项目路径，再发布静态目录。可在 Actions 中手动重新运行。QQ 通知函数由 Vercel 承载。

本地复现可执行 `WIKI_BASE=/hl_doc/ DEPLOY_URL=https://chenychenyu.github.io/hl_doc/ pnpm verify`，再执行 `WIKI_BASE=/hl_doc/ pnpm preview`。根路径构建直接运行 `pnpm verify`。主题内新加的站内链接或搜索跳转使用 VitePress 的 `withBase` 处理一次，已包含前缀的浏览器地址直接使用。

## 二、评论后端（Twikoo on Vercel，免费）

1. 按 [Twikoo 云函数部署](https://twikoo.js.org/backend.html) 的 Vercel 章节部署后端。保管好数据库账号、连接串和管理密码。
2. 核对后端健康页和版本，把该地址、版本分别填入站点项目的 `TWIKOO_ENV_ID` 和 `TWIKOO_CLIENT_VERSION`，重新部署站点。
3. 到全站留言板或文章讨论打开 Twikoo 管理面板，完成初始化，设置反垃圾和评论字段要求。访客使用 QQ 邮箱可显示 QQ 头像，头像用于展示；QQ 互联登录为独立接入。
4. 在预览部署使用试验留言分别验证全站留言板和一篇文章。确认两处讨论串独立，同一页切换路由写法后仍能取到同一串，换浏览器仍能看到云端留言。

未连接后端时，站点标明本地预览，数据保存在当前浏览器。接通 Twikoo 后读写共享讨论，浏览器里的历史预览留言不会自动公开。文章讨论以静态页面的实际路径保存，目录使用尾斜线，单页使用 `.html`。

## 三、QQ 群通知（按需启用）

Twikoo 负责存储与审核，QQ群只提醒站务人员查看后台。这里有一个独立的 Vercel 函数 `/api/qq-comment-hook`，通过 QQ 开放平台机器人向一个配置好的群发送固定提示。它不向群转发昵称、评论正文、QQ、邮箱或页面路径。原评论仍在 Twikoo 后台按权限查看。

1. 在 [QQ 开放平台](https://q.qq.com/) 创建机器人，由群管理员把它加入指定站务群。检查该机器人能否发群主动消息并从官方群事件取得该机器人对应的 `group_openid`（普通 QQ 群号不适用）。受群权限和平台频控约束。 [群聊消息接口](https://bot.q.qq.com/wiki/develop/api-v2/autogen/api/v2_groups_group_openid_messages.post.html)
2. 在站点项目后台配置随机生成的 `HL_QQ_HOOK_TOKEN`（至少 32 字符，留在服务端），并先设置 `HL_QQ_NOTIFY_MODE=preview`。Twikoo 管理面板的 `PUSHOO_CHANNEL` 填完整 HTTPS 地址，例如 `https://你的站点/api/qq-comment-hook`；`PUSHOO_TOKEN` 填相同私密令牌。选用支持 URL 作为推送渠道的 Twikoo/pushoo 版本，用 Twikoo 的测试通知验证返回 `preview`。该阶段没有对 QQ 发送请求。 [Twikoo Webhook 配置](https://twikoo.js.org/pushoo.html#webhook)
3. 站点服务端补齐 `HL_QQ_APP_ID`、`HL_QQ_APP_SECRET`、`HL_QQ_GROUP_OPENID`。经群管理员确认后切到 `HL_QQ_NOTIFY_MODE=live`，重新部署，再用非管理员试验留言核对收到固定提醒。凭证不要写入源码、前端变量、URL 或评论。 [官方凭证说明](https://bot.q.qq.com/wiki/develop/api-v2/dev-prepare/access-token.html)

Vercel 项目的根目录应能看到仓库根下的 `api/`，Vercel 从这里部署函数。仅部署 `docs/.vitepress/dist` 到纯静态托管时，需另行部署这个 webhook。 [Vercel Node.js 函数](https://vercel.com/docs/functions/runtimes/node-js)

群通知是尽力而为的提醒，入库和审核状态仍以 Twikoo 为准。函数在同一个运行实例内合并约 30 秒内的触发，平台本身也按群和机器人限频。群被禁言、权限关闭或接口失败时，仍可到 Twikoo 查看评论。需要保留邮件提醒时，可在支持的 Twikoo 版本中把 `SC_MAIL_NOTIFY` 设为 `true`。`pnpm dev` 用于预览页面。函数测试使用 Vercel 预览环境，或运行 `node --test tests/qq-comment-hook.test.mjs` 模拟调用。

## 四、图片 OSS（生产环境必做）

生产环境图片走阿里云 OSS（bucket `cheny-chenyu`，成都区域）：

```bash
OSS_AK_ID=.. OSS_AK_SECRET=.. node scripts/upload-oss.mjs --source assets/hl/pets --target hl/pets
# charts / gallery / manxing / misc / skins 同理，先 --dry-run 预览
```

本地 `assets/hl/` 的图片只在 dev/preview 生效；未上传前生产环境为占位提示，不留死图。

## 五、部署前检查

- [ ] `pnpm build` 通过
- [ ] 已为正式部署配置 `DEPLOY_URL`，并核对 sitemap 中的域名
- [ ] 共享留言与文章讨论在预览部署均可读写，Twikoo 前后端版本一致
- [ ] 如启用 QQ 通知，已验证群主动消息权限与固定提示，并核对失败时仍可在 Twikoo 后台查到评论
- [ ] 运行 `python3 scripts/check-built-site.py --check-oss` 核验发布页面和分页图鉴用到的 OSS 原图
- [ ] 关于页联系方式已换成真实邮箱
