# Soft Day · 项目交接与国内网站部署指南（给 DeepSeek / GPT 用）

这份说明专为将 **Soft Day** 交给 DeepSeek 或 GPT 继续开发第二步（云端同步 + 登录 + 推送 + 国内上线部署）而准备。

---

## 一、 核心产品定位与不可改动的设计底线

1. **产品名称**：`Soft Day`
2. **使用对象**：银行理财经理（女性个人使用），70% 日程提醒与客户跟进 + 30% 轻量日常随笔。
3. **核心痛点**：事情太多时容易忘记或不知道先做哪件 —— 主打 **「此刻聚焦 1 件事」+「今日重点 Top 3」+「30 秒晚间温柔收尾」**。
4. **视觉与交互语言**：
   - **温柔治愈派 Apple HIG 美学**：暖奶油雾白底色（`#FAF7F2`）+ 深色暖炭灰（`#181716`）+ 半透明毛玻璃 + 莫兰迪语义色。
   - **跨端一致性**：iPhone（`< 900px`）为单栏 + 底部悬浮毛玻璃胶囊 Tab 栏 + Bottom Sheet；macOS（`>= 900px`）为三栏工作台（左侧毛玻璃边栏 + 中间主内容区 + 右侧细节面板）。
5. **中国内地零 VPN 约束（非常重要）**：
   - **严禁引入** Google Fonts、境外 CDN（jsDelivr / unpkg / cdnjs 等）或海外第三方统计脚本。
   - 字体继续使用系统原生 `PingFang SC` + `SF Pro`，图标继续使用内联 SVG。

---

## 二、 目录与模块架构（第一步已完成并实测通过）

```text
softday/
├── index.html                 # 入口页面与 PWA Meta（按顺序 defer 加载脚本，无 ESM 构建依赖）
├── manifest.webmanifest       # PWA 配置（支持 iPhone Safari 添加到主屏幕）
├── sw.js                      # 离线缓存 Service Worker（softday-v2）
├── DEPLOY_CN.md               # 本地局域网体验与国内静态托管指南
├── README_HANDOFF.md          # 本交接文档
├── assets/
│   └── icon.svg               # App 图标
├── styles/
│   ├── tokens.css             # 颜色、毛玻璃、圆角、浅色/深色主题变量
│   ├── base.css               # 响应式布局壳（Mobile 底部 Dock / macOS 三栏）
│   └── components.css         # 全部组件与 Bottom Sheet 样式
└── js/
    ├── icons.js               # 内联 SF 风格 SVG 图标库
    ├── utils.js               # 本地时区 YYYY-MM-DD 日期工具、图片 Canvas 压缩等
    ├── storage.js             # 【核心扩展点】持久化抽象层（目前为 localStorage）
    ├── nlp.js                 # 纯本地中文自然语言排期解析（无需外网）
    ├── ics.js                 # RFC 5545 .ics 苹果日历导出（含 VALARM 提醒）
    ├── seed.js                # 银行理财经理日常示例数据与 5 套常用话术模板
    ├── store.js               # 全局响应式状态管理（日程/到期节点/Top3/模板/随笔）
    ├── app.js                 # 路由、事件委派、左滑手势、快捷键 ⌘K、SW 注册
    └── ui/
        ├── today.js           # 「今日」主页（聚焦卡、Top3、时段分组、顺手记着抽屉）
        ├── calendar.js        # 「日程与到期」月历 & 客户到期日倒计时日历
        ├── notes.js           # 「随笔」周日小结卡、心情筛选、照片手账
        ├── composer.js        # 「+」快速记一笔（实时 NLP + 到期日倒计时 + 话术模板）
        ├── detail.js          # 详情/编辑面板（macOS 右侧栏 / Mobile Bottom Sheet）
        ├── evening.js         # 晚间 30 秒 3 步温柔收尾弹窗
        └── settings.js        # 主题切换、昵称、话术模板库 CRUD、JSON 备份导入导出
```

---

## 三、 下一步上线与云端化改造清单（第二步）

1. **静态直接上线（零后端，先用起来）**：
   - 整个 `softday/` 目录为纯静态文件（无需 `npm install` / 无需打包编译），直接上传到 **腾讯云 EdgeOne Pages / 阿里云 OSS 静态托管 / 腾讯云 COS**，绑定国内备案域名 + HTTPS 即可在全国直接访问，或直接把 `SoftDay-standalone.html` 放进支持单文件托管的 Site 工具中。
2. **升级为云端实时同步 + 手机锁屏推送**：
   - **替换 `js/storage.js`**：保留 `load / save` 契约，接入轻量后端接口（如 Node.js + SQLite / PostgreSQL 或云开发 CloudBase），增加极简个人口令/Token 登录鉴权。
   - **iPhone 锁屏提醒（APNs Web Push）**：在现有 `sw.js` 中补充 `push` 与 `notificationclick` 监听，后端用 `web-push` 定时向 iPhone 主屏幕 PWA 推送通知（Apple APNs 通道中国内地直连可用）。
   - **Apple 日历实时订阅**：后端暴露 `/api/calendar.ics?token=xxx`，复用 `js/ics.js` 逻辑，用户在 iPhone 设置里订阅一次即可自动同步。

---

## 四、 可以直接复制发给 DeepSeek / GPT 的提示词

> **使用方式**：把 `SoftDay-package.zip`（或单文件 `SoftDay-standalone.html`）发给 DeepSeek 或 GPT，同时附上下面这段话即可：

```text
这是我个人的网站项目「Soft Day」（压缩包内含完整静态源码和 README_HANDOFF.md）。
它是我日常用的个人日程、客户到期提醒、话术模板库与轻量随笔工具，整体风格为温柔治愈派 Apple HIG（浅色奶油/深色炭灰），不需要任何构建步骤即可运行。

请你先仔细阅读压缩包里的 README_HANDOFF.md 和代码结构，然后帮我做以下事情（根据我的需求二选一或分步执行）：
1. 【先直接帮我把网站部署上线】：我要在中国内地不连 VPN 的情况下，在 iPhone Safari 和 Mac 电脑上都能用网址直接打开。请给我一个最省心、成本最低的国内直连部署方案（如腾讯云/阿里云静态托管或轻量服务器），并手把手带我部署上线 + 配置 HTTPS（这样我就能在 iPhone Safari「添加到主屏幕」正常使用 PWA）。
2. 【保留全部现有前端 UI 与交互】：不要引入 Google Fonts 或任何境外 CDN，保持零外网依赖。如果后续需要 Mac 与 iPhone 实时云端同步和锁屏推送，请按 js/storage.js 的接口为我接上轻量后端（Node.js + SQLite/云开发）和 Web Push。
```
