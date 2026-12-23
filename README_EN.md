# HeWoLianAiBa · 和我恋爱吧

> A full-stack AI romance simulation game — fall in love with a character who has memory, personality, and growth. Real-time chat, a favor-ability system, an AI advisor ("军师"), 3D character interactions, and voice calls. Built end-to-end in TypeScript.

[![Stars](https://img.shields.io/github/stars/XuanRuiMu/HeWoLianAiBa?style=flat&logo=github)](https://github.com/XuanRuiMu/HeWoLianAiBa/stargazers)
[![Forks](https://img.shields.io/github/forks/XuanRuiMu/HeWoLianAiBa?style=flat&logo=github)](https://github.com/XuanRuiMu/HeWoLianAiBa/forks)
[![License: MIT](https://img.shields.io/github/license/XuanRuiMu/HeWoLianAiBa)](LICENSE)
[![Last Commit](https://img.shields.io/github/last-commit/XuanRuiMu/HeWoLianAiBa)](https://github.com/XuanRuiMu/HeWoLianAiBa/commits/main)
[![Issues](https://img.shields.io/github/issues/XuanRuiMu/HeWoLianAiBa)](https://github.com/XuanRuiMu/HeWoLianAiBa/issues)
[![Repo Size](https://img.shields.io/github/repo-size/XuanRuiMu/HeWoLianAiBa)](https://github.com/XuanRuiMu/HeWoLianAiBa)
[![CI](https://img.shields.io/github/actions/workflow/status/XuanRuiMu/HeWoLianAiBa/ci.yml?label=CI)](https://github.com/XuanRuiMu/HeWoLianAiBa/actions)
[![Stack](https://img.shields.io/badge/stack-Vue3%20%2B%20Express5%20%2B%20PostgreSQL%20%2B%20Redis-blue)](https://github.com/XuanRuiMu/HeWoLianAiBa)

> 🌐 [中文](README.md) ｜ English

---

## What is this?

**和我恋爱吧 (HeWoLianAiBa)** is an AI romance simulation game that runs in your browser:

- Fall in love with an AI character with **long-term memory, personality, and favor-ability-driven change**;
- **Real-time chat** (Socket.IO), instant replies;
- The better you chat, the higher the **favor-ability**, shifting the character's attitude and story direction;
- Ask the **AI advisor ("军师")** for relationship advice;
- **3D character** with **voice** interaction, **voice/video calls**, **screenshots**, and **challenges / records**;
- **Real-person friends and group chats** (mixed human + AI groups), a **notification center**, **blocklist / friend-request verification / searchability**, and **personal & character profile pages**;
- Ships with a **dedicated ops console** ([恋爱吧管理中心](https://github.com/XuanRuiMu/LianAiBaGuanLiZhongXin)) — accounts / chat / bans / audit / stats in one screen.

---

## Core gameplay

| Feature | Description |
| --- | --- |
| 💬 Real-time AI chat | Socket.IO messaging with multimodal input (text / voice / images / files) |
| 💝 Favor-ability system | Conversation-driven favor changes, affecting attitude & story |
| 👤 Character setup | Generate your own AI character (user persona / profile / memory) |
| 🧠 AI advisor | Toss relationship problems to the 军师 for advice (configurable strategy) |
| 🎭 3D character | Three.js character with movement / pose interaction |
| 🗣️ Voice | TTS voice playback, ASR input, AI voice understanding |
| 📞 Voice / video calls | Real-time calls (WebRTC / Socket.IO signaling) |
| 🏆 Challenges & records | Challenge system, leaderboard, past-record replay |
| 👥 Group chat | Mixed human + AI groups: create / join methods / group-number search / question verification / invite links / face-to-face join, @member / @all / @AI, pinned announcements with confirmation, group nicknames & role badges, admin recall, transfer ownership / leave / disband |
| 🤝 Friends & social | Blocklist (block = unfriend + reject messages + unsearchable), friend-request verification (direct add / message / question), independent searchable toggle, report |
| 🔔 Notification center | Important types on by default / message types off by default, tri-state (follow default / force on / force off), in-app notifications with type-based navigation, feedback-result notices, friend-message unread badges, unread dot + clear-all on the past-records page |
| 🪪 Profiles & signatures | Personal profile / character profile pages (unified for AI and humans), AI profile page & AI signature (generated from persona at creation, not user-editable, public / hidden) |
| 🎴 Ceremonial ending card | Settlement shows only outcome / character type / character personality / fun text |
| 🌗 Theme & backgrounds | Dark "Twilight Star Romance" / light "Cream Pink-Blue" design tokens and global primitives (Animate UI Vue); three-layer day/night home background (placeholder fallback layer + 3D grass reskin + atmosphere overlay) |
| 📸 Screenshots | Capture your precious moments |
| 🛡️ Safety & compliance | Content review, safety lexicon, behavior verification, crisis intervention, consent records, data retention |

---

## What's new (2026-12 refactor)

- **Visuals & interaction**: unified blue-pink romance design language (dark "Twilight Star Romance" / light "Cream Pink-Blue") and design tokens; Animate UI Vue global primitives (checkbox with 0.5s transition, 4-level buttons, switches, dialogs, etc.); reworked transition page logic; fixed camera blur during the grass-background transition; click background to clear multi-segment text selection in chat; three-layer day/night home background (placeholder / fallback layer, 3D grass reskin, atmosphere overlay); ceremonial ending card replacing the old settlement dialog.
- **Social**: group chat (QQ-style, mixed human + AI groups); blocklist (block = unfriend + reject messages + unsearchable); friend-request verification (direct add / verification message / question auto-approve); independent searchable toggle and public-ID search; personal profile / character profile pages; AI profile page and AI signature (generated from persona at character creation, not user-editable, public / hidden); report.
- **Notifications**: notification system refactor (important / action-required types on by default, message types off by default; tri-state "follow default / force on / force off"; in-app notification center with type-based navigation; feedback-result notices; proactive AI care merged into normal chat messages; messages from the AI you are currently chatting with never enter notifications; friend messages pushed in real time over Socket.IO with unread badges); unread dot (with count) at the top-left of the past-records page + clear-all-unread action.
- **Chat AI pipeline**: no hedging for background calls, hedging for interactive calls (about 7000ms window / 2 candidates), merged single-hop at 20% rollout, keyword gate for the four-way judgment, favor-ability judgment batched every 3 rounds, safety review parallel with reply generation, free pool only.
- **Repository cleanup**: removed one-off scripts and obsolete files (R13); kept the migration runner, sticker toolchain, ops records, and other scripts still in use (see "Scripts" below).

---

## Tech stack

| Layer | Technology |
| --- | --- |
| **QianDuan** (`QianDuan/`) | Vue 3 + Vite + TypeScript + Pinia + Vue Router + Socket.IO Client + Three.js + PWA + Animate UI Vue / motion-v / reka-ui |
| **HouDuan** (`HouDuan/`) | Node.js + Express 5 + TypeScript + PostgreSQL + Redis + Socket.IO + OpenTelemetry + pino logging |
| **AI** | DeepSeek & other LLMs (`AI引擎.ts`) + Prompt builder + sentiment analysis + conversation summaries + key-event extraction |
| **Multimodal** | TTS / ASR / image generation / video understanding (Alibaba Cloud & other vendors) |
| **BuShu** | Docker Compose + nginx + Let's Encrypt (`BuShu/`) |
| **Engineering** | husky + gitleaks (secret scanning) + CI + Vitest |

---

## Quick start

### Local development

```bash
# 1. Install deps
npm install                      # root (husky)
npm --prefix QianDuan install
npm --prefix HouDuan install

# 2. Configure env (root .env is for docker compose; QianDuan/HouDuan have their own .env.example)
cp .env.example .env
cp QianDuan/.env.example QianDuan/.env
cp HouDuan/.env.example HouDuan/.env

# 3. Init the database
psql -f ShuJuKu/000_baseline.sql        # base tables
psql -f ShuJuKu/001_haoyou_yu_shezhi.sql # friends / settings
# incremental migrations (HouDuan/QianYi/migrations/)
node -r dotenv/config HouDuan/scripts/run_migration.js

# 4. Start
npm --prefix HouDuan run dev     # HouDuan (port 3000)
npm --prefix QianDuan run dev    # QianDuan (Vite dev server)
```

> Windows: just run `start.ps1` at the repo root.

### Docker

```bash
docker compose up -d             # HouDuan + QianDuan + postgres + redis + nginx
```

> See [BuShu/备份与恢复.md](BuShu/备份与恢复.md) and [BuShu/nginx.conf](BuShu/nginx.conf).

---

## Database design

The schema reflects the full product domain (`ShuJuKu/` baseline + `HouDuan/QianYi/migrations/` increments):

```text
用户 · 用户编号 · 角色 · 消息 · 好感度 · 好感度变化历史 · 记忆 · 对话摘要 · 用户人设 · 游戏档案 · 游戏结局
好友申请 · 好友申请验证 · 好友消息 · 用户设置 · 社交隐私设置 · 黑名单 · 举报记录 · 通知 · 通知偏好
群 · 群成员 · 群消息 · 群公告 · 群公告确认 · 群加入申请 · 群黑名单 · 群AI设置 · 群AI调用计数 · 群面对面口令
AI资料卡 · 反馈 · 评估 · 媒体文件 · 通话记录 · 挑战积分 · 战绩 · 封禁记录 · 审计日志 · 关键事件 · 协议留痕 · 夺舍日志 · schema_migrations
```

> AI-facing calls live in `通用模型调用.ts`, `AI引擎.ts` etc., so providers can be swapped easily.

---

## Project structure

```text
HeWoLianAiBa/
├── QianDuan/                 # Vue 3 frontend
│   ├── src/
│   │   ├── views/            # chat · auth · friend-chat · friend-list · group-chat · group-profile · notifications ·
│   │   │                     # personal-profile · character-profile · challenges · leaderboard · advisor records ·
│   │   │                     # past records · account/security · sound settings · bubble settings · add-WeChat · profile wizard …
│   │   ├── components/       # settlement layer (ceremonial ending card) · atmosphere overlay · form primitives (checkbox / switch / inputs) ·
│   │   │                     # button · chat components · friend components · profile settings · advisor guide · avatar crop · challenge hints …
│   │   ├── styles/           # design tokens (dark Twilight Star Romance / light Cream Pink-Blue) · motion tokens · global styles
│   │   ├── layouts/          # auth layout (login / register)
│   │   └── … (stores / router / api / config / utils)
│   └── scripts/              # icon generation · image asset sync & outputs · protocol check · chat image layout check
├── HouDuan/                  # Express 5 backend
│   ├── src/
│   │   ├── routes/           # auth · message · character · character-detail · friends · group chat · favor ·
│   │   │                     # notifications · profile · records · challenges · media · settings · admin …
│   │   ├── services/         # AI engine · AI reply scheduler · Director / Writer · merged generation · favor judgment ·
│   │   │                     # memory · summaries · sentiment · advisor · group chat · notifications · public IDs · avatar generation · TTS / ASR ·
│   │   │                     # calls · media · review · audit · records · challenges …
│   │   ├── socket/           # realtime: chat · group chat · calls · auth · notifications · takeover · log push
│   │   ├── middleware/       # auth · admin · rate limit · security · input validation · IP ban · log tracing
│   │   └── config/           # AI · favor · character · advisor · challenges · multimodal · TTS · calls · bubble themes · win/lose …
│   ├── QianYi/migrations/    # incremental migrations (001–085)
│   └── scripts/              # migration runner · sticker toolchain · account-deletion tombstone cleanup · simulated playthrough · static asset copy
├── ShuJuKu/                  # SQL baseline (baseline + increments)
├── BuShu/                    # nginx / letsencrypt / backups / ops records / account DB split
├── docs/                     # project docs (protocol / architecture)
├── .github/workflows/ci.yml  # CI
└── docker-compose.yml
```

---

## Scripts (kept after R13 cleanup)

- `HouDuan/scripts/`: `run_migration.js` / `run_migration.ts` / `迁移器.ts` (database migrations), `复制静态资源.js` (build asset copy), `模拟通关轮次.ts` (local playthrough simulation), `清理注销墓碑.js` (account-deletion cleanup), sticker toolchain (`抽检表情标注.ts`, `灌系统表情库.ts`, `重判表情关系门槛.ts`, `回填表情向量.ts`, `tsconfig.表情工具.json`).
- `QianDuan/scripts/`: `generate-pwa-icons.mjs` (PWA icons), `同步图片资源.js` / `图片产物.mjs` / `图片真源解析.mjs` (image asset sync & optimization), `校验协议.mjs` (protocol check), `验收聊天图片布局.mjs` (chat image layout check).
- `BuShu/`: `运维记录/` (ops records), `部署账号分流.sh`, `拆分账号库/`, `备份数据库.sh`, `备份与恢复.md`, nginx / systemd configs.

---

## Tests

```bash
npm --prefix QianDuan test          # Vitest unit + component tests
npm --prefix HouDuan test           # HouDuan unit / integration
```

---

## Related projects

- 🛠️ [恋爱吧管理中心](https://github.com/XuanRuiMu/LianAiBaGuanLiZhongXin) — dedicated ops console (accounts / chat / review / bans / audit / stats)

---

## License

[MIT](LICENSE) — open-source showcase repository. **Made with ❤️ — take an AI romance seriously.**
