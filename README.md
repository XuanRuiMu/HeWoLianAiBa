# 和我恋爱吧 · HeWoLianAiBa

> 全栈 AI 恋爱模拟游戏 —— 和一个有记忆、有性格、会成长的角色恋爱。实时聊天、好感度系统、AI 军师支招、3D 角色互动、语音通话，全栈 TypeScript 构建。

[![Stars](https://img.shields.io/github/stars/XuanRuiMu/HeWoLianAiBa?style=flat&logo=github)](https://github.com/XuanRuiMu/HeWoLianAiBa/stargazers)
[![Forks](https://img.shields.io/github/forks/XuanRuiMu/HeWoLianAiBa?style=flat&logo=github)](https://github.com/XuanRuiMu/HeWoLianAiBa/forks)
[![License: MIT](https://img.shields.io/github/license/XuanRuiMu/HeWoLianAiBa)](LICENSE)
[![Last Commit](https://img.shields.io/github/last-commit/XuanRuiMu/HeWoLianAiBa)](https://github.com/XuanRuiMu/HeWoLianAiBa/commits/main)
[![Issues](https://img.shields.io/github/issues/XuanRuiMu/HeWoLianAiBa)](https://github.com/XuanRuiMu/HeWoLianAiBa/issues)
[![Repo Size](https://img.shields.io/github/repo-size/XuanRuiMu/HeWoLianAiBa)](https://github.com/XuanRuiMu/HeWoLianAiBa)
[![CI](https://img.shields.io/github/actions/workflow/status/XuanRuiMu/HeWoLianAiBa/ci.yml?label=CI)](https://github.com/XuanRuiMu/HeWoLianAiBa/actions)
[![Stack](https://img.shields.io/badge/stack-Vue3%20%2B%20Express5%20%2B%20PostgreSQL%20%2B%20Redis-blue)](https://github.com/XuanRuiMu/HeWoLianAiBa)

> 🌐 简体中文 ｜ [English](README_EN.md)

---

## 这是什么？

**和我恋爱吧** 是一款跑在浏览器里的 AI 恋爱模拟游戏：

- 与一个 **有长期记忆、有角色性格、会随好感度变化** 的 AI 角色恋爱；
- **实时聊天**（Socket.IO），随时秒回；
- 聊得越好 **好感度** 越高，角色对你的态度与剧情随之改变；
- 可以把你 AI 角色的烦恼抛给 **AI 军师**，让它给你支招；
- 支持 **3D 角色形象** 与 **语音** 互动、**语音 / 视频通话**、**截图留念**、**挑战 / 战绩** 玩法；
- 支持 **真人好友与群聊**（真人 + AI 混合群）、**通知中心**、**黑名单 / 加好友验证 / 可被搜索**、**个人信息页与对象信息页**；
- 附带**专属管理后台**（[恋爱吧管理中心](https://github.com/XuanRuiMu/LianAiBaGuanLiZhongXin)），账号 / 聊天 / 封禁 / 审计 / 统计一屏管理。

---

## 核心玩法

| 玩法 | 说明 |
| --- | --- |
| 💬 AI 实时聊天 | Socket.IO 实时消息，多模态输入（文字 / 语音 / 图片 / 文件）|
| 💝 好感度系统 | 对话驱动好感度变化，影响角色态度与剧情走向 |
| 👤 角色设定 | 可生成专属 AI 角色（用户人设 / 角色档案 / 记忆系统）|
| 🧠 AI 军师 | 恋爱难题抛给军师，AI 给建议（策略配置可调）|
| 🎭 3D 角色互动 | Three.js 角色形象，动作 / 姿态互动 |
| 🗣️ 语音能力 | TTS 播放角色语音、ASR 语音输入、AI 语音理解 |
| 📞 语音 / 视频通话 | 实时通话（WebRTC / Socket.IO 信令）|
| 🏆 挑战与战绩 | 挑战任务体系、积分榜、过往战绩回看 |
| 👥 群聊 | 真人 + AI 混合群：建群 / 加群方式 / 群号搜索 / 问题验证 / 邀请链接 / 面对面建群，@成员 / @全体 / @AI，置顶公告与确认，群昵称与角色标，管理员撤回，转让群主 / 退群 / 解散 |
| 🤝 好友与社交 | 黑名单（拉黑 = 解除好友 + 拒收 + 搜不到）、加好友验证（直接添加 / 验证消息 / 问题验证）、可被搜索独立开关、举报 |
| 🔔 通知中心 | 重要类默认开 / 消息类默认关、三态（跟随默认 / 强制开 / 强制关）、站内通知 + 类型跳转、反馈结果通知、好友消息未读角标、过往战绩页未读小红点与一键清理 |
| 🪪 资料页与签名 | 个人信息页 / 对象信息页（AI 与真人统一）、AI 资料页与 AI 签名（创建时按人设生成、用户不可改、公开 / 隐藏）|
| 🎴 仪式感结局卡 | 结算只展示胜负 / 对象类型 / 对象性格 / 趣味文字 |
| 🌗 主题与背景 | 深色「暮色星恋」/ 浅色「奶油粉蓝」设计令牌与全局原语（Animate UI Vue）；日夜主页背景三层（占位降级层 + 3D 草地换肤 + 氛围罩）|
| 📸 截图留念 | 记录你们的美好瞬间 |
| 🛡️ 安全合规 | 内容审核、安全词库、行为验证、危机干预、协议留痕、数据保存期限 |

---

## 本轮更新（2026-12 重构）

- **视觉与交互**：统一蓝粉恋爱设计语言（深色暮色星恋 / 浅色奶油粉蓝）与设计令牌；引入 Animate UI Vue 全局原语（勾选框 0.5s 过渡动画、4 级按钮、开关、对话框等）；过渡页逻辑重做；修复草地背景过渡期间的镜头模糊；聊天多段文本选中后点击背景取消选中；默认日夜主页背景三层重构（占位 / 降级层、3D 草地换肤、氛围罩）；结局弹窗重做为仪式感结局卡。
- **社交**：群聊（对标 QQ，真人 + AI 混合群）；黑名单（拉黑 = 解除好友 + 拒收 + 搜不到）；加好友验证（直接添加 / 验证消息 / 问题验证自动通过）；可被搜索独立开关与公开编号搜索；个人信息页 / 对象信息页；AI 资料页与 AI 签名（创建角色时按人设生成，用户不可修改，支持公开 / 隐藏）；举报。
- **通知**：通知系统重构（重要 / 需行动类默认开，消息类默认关；三态「跟随默认 / 强制开 / 强制关」；站内通知中心 + 类型跳转；反馈结果通知；AI 主动关怀并入正常聊天消息；正在对话的 AI 消息不进通知；好友消息 socket 实时推送 + 未读角标）；过往战绩页左上角未读小红点（显示条数）+ 一键清理所有未读消息。
- **聊天 AI 流程**：后台调用不对冲、交互调用对冲（约 7000ms 窗口 / 2 候选）、合并单跳灰度 20%、四联件关键词闸、好感度评判每 3 轮批量、安全审核与回复生成并行、只用免费池。
- **仓库清理**：删除一次性脚本与过时文件（R13），保留迁移器、表情包工具链、运维记录等仍在使用的脚本（见下方「脚本说明」）。

---

## 技术栈

| 层 | 技术 |
| --- | --- |
| **前端**（`QianDuan/`）| Vue 3 + Vite + TypeScript + Pinia + Vue Router + Socket.IO Client + Three.js + PWA + Animate UI Vue / motion-v / reka-ui |
| **后端**（`HouDuan/`）| Node.js + Express 5 + TypeScript + PostgreSQL + Redis + Socket.IO + OpenTelemetry + pino 日志 |
| **AI** | DeepSeek 等 LLM 接入（`AI引擎.ts`）+ Prompt 构建器 + 情感分析 + 对话摘要 + 关键事件提取 |
| **多模态** | TTS / ASR / 图像生成 / 视频理解（阿里云等供应商接入）|
| **部署** | Docker Compose + nginx + Let's Encrypt（`BuShu/`）|
| **工程规范** | husky + gitleaks（密钥扫描）+ CI + Vitest |

---

## 快速开始

### 本地开发

```bash
# 1. 安装依赖
npm install                      # 根目录（husky）
npm --prefix QianDuan install
npm --prefix HouDuan install

# 2. 配置环境变量（根 .env 供 docker compose；QianDuan/HouDuan 各有 .env.example）
cp .env.example .env
cp QianDuan/.env.example QianDuan/.env
cp HouDuan/.env.example HouDuan/.env

# 3. 初始化数据库
psql -f ShuJuKu/000_baseline.sql        # 基础表
psql -f ShuJuKu/001_haoyou_yu_shezhi.sql # 好友 / 设置
# 增量迁移（HouDuan/QianYi/migrations/）
node -r dotenv/config HouDuan/scripts/run_migration.js

# 4. 启动
npm --prefix HouDuan run dev     # 后端（端口 3000）
npm --prefix QianDuan run dev    # 前端（Vite 开发服务器）
```

> Windows：直接运行仓库根目录的 `start.ps1`。

### Docker

```bash
docker compose up -d             # HouDuan + QianDuan + postgres + redis + nginx
```

> 见 [BuShu/备份与恢复.md](BuShu/备份与恢复.md) 与 [BuShu/nginx.conf](BuShu/nginx.conf)。

---

## 数据库设计

Schema 覆盖完整业务域（`ShuJuKu/` 基线 + `HouDuan/QianYi/migrations/` 增量）：

```text
用户 · 用户编号 · 角色 · 消息 · 好感度 · 好感度变化历史 · 记忆 · 对话摘要 · 用户人设 · 游戏档案 · 游戏结局
好友申请 · 好友申请验证 · 好友消息 · 用户设置 · 社交隐私设置 · 黑名单 · 举报记录 · 通知 · 通知偏好
群 · 群成员 · 群消息 · 群公告 · 群公告确认 · 群加入申请 · 群黑名单 · 群AI设置 · 群AI调用计数 · 群面对面口令
AI资料卡 · 反馈 · 评估 · 媒体文件 · 通话记录 · 挑战积分 · 战绩 · 封禁记录 · 审计日志 · 关键事件 · 协议留痕 · 夺舍日志 · schema_migrations
```

> 面向模型的调用集中在 `通用模型调用.ts`、`AI引擎.ts` 等，便于切换供应商。

---

## 项目结构

```text
HeWoLianAiBa/
├── QianDuan/                 # Vue 3 前端
│   ├── src/
│   │   ├── views/            # 聊天 · 登录 · 好友聊天 · 好友列表 · 群聊会话 · 群资料页 · 通知页面 ·
│   │   │                     # 个人信息页 · 对象信息页 · 挑战主页 · 挑战积分榜 · 军师记录 · 过往战绩 ·
│   │   │                     # 账号与安全 · 声音设置 · 气泡设置 · 添加微信 · 资料设置向导 …
│   │   ├── components/       # 结算层（仪式感结局卡）· 背景氛围罩 · 表单原语（勾选框 / 开关 / 输入框）·
│   │   │                     # 按钮 · 聊天组件 · 好友组件 · 资料设置 · 军师指导 · 头像裁剪 · 挑战提示 …
│   │   ├── styles/           # 设计令牌（深色暮色星恋 / 浅色奶油粉蓝）· 动画令牌 · 全局样式
│   │   ├── layouts/          # 认证布局（登录 / 注册）
│   │   └── … (stores / router / api / config / utils)
│   └── scripts/              # 图标生成 · 图片资源同步与产物 · 协议校验 · 聊天图片布局验收
├── HouDuan/                  # Express 5 后端
│   ├── src/
│   │   ├── routes/           # 认证 · 消息 · 角色 · 角色详情 · 好友 · 群聊 · 好感度 · 通知 · 资料 ·
│   │   │                     # 战绩 · 挑战 · 媒体 · 用户设置 · 管理员 …
│   │   ├── services/         # AI 引擎 · AI 回复调度器 · Director / Writer · 合并生成 · 好感度评判 ·
│   │   │                     # 记忆 · 摘要 · 情感 · 军师 · 群聊 · 通知 · 公开编号 · 头像生成 · TTS / ASR ·
│   │   │                     # 通话 · 媒体 · 审核 · 审计 · 战绩 · 挑战 …
│   │   ├── socket/           # 实时：聊天 · 群聊 · 通话 · 认证 · 通知 · 夺舍 · 日志推送
│   │   ├── middleware/       # 认证 · 管理员 · 限流 · 安全 · 输入校验 · IP 封禁 · 日志追踪
│   │   └── config/           # AI · 好感度 · 角色 · 军师 · 挑战 · 多模态 · TTS · 通话 · 气泡主题 · 胜利失败 …
│   ├── QianYi/migrations/    # 增量迁移（001–085）
│   └── scripts/              # 迁移器 · 表情包工具链 · 清理注销墓碑 · 模拟通关轮次 · 静态资源复制
├── ShuJuKu/                  # 数据库基线（baseline + 增量）
├── BuShu/                    # nginx / letsencrypt / 备份 / 运维记录 / 账号库拆分
├── docs/                     # 项目文档（协议 / 架构）
├── .github/workflows/ci.yml  # CI
└── docker-compose.yml
```

---

## 脚本说明（R13 清理后保留）

- `HouDuan/scripts/`：`run_migration.js` / `run_migration.ts` / `迁移器.ts`（数据库迁移）、`复制静态资源.js`（构建产物复制）、`模拟通关轮次.ts`（本地通关模拟）、`清理注销墓碑.js`（注销数据清理）、表情包工具链（`抽检表情标注.ts`、`灌系统表情库.ts`、`重判表情关系门槛.ts`、`回填表情向量.ts`、`tsconfig.表情工具.json`）。
- `QianDuan/scripts/`：`generate-pwa-icons.mjs`（PWA 图标）、`同步图片资源.js` / `图片产物.mjs` / `图片真源解析.mjs`（图片资源同步与优化）、`校验协议.mjs`（协议校验）、`验收聊天图片布局.mjs`（聊天图片布局验收）。
- `BuShu/`：`运维记录/`（运维记录）、`部署账号分流.sh`、`拆分账号库/`、`备份数据库.sh`、`备份与恢复.md`、nginx / systemd 配置。

---

## 测试

```bash
npm --prefix QianDuan test          # 前端 Vitest 单元 + 组件测试
npm --prefix HouDuan test           # 后端 Vitest 单元 / 集成测试
```

---

## 相关项目

- 🛠️ [恋爱吧管理中心](https://github.com/XuanRuiMu/LianAiBaGuanLiZhongXin) — 专属管理后台（账号 / 聊天 / 审核 / 封禁 / 审计 / 统计）

---

## License

[MIT](LICENSE) — 开源展示仓库。**用 ❤️ 制作 —— 认真谈一场 AI 恋爱。**
