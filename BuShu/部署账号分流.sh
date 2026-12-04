#!/usr/bin/env bash
# 账号分流部署清单（只读）：只校验前置条件并打印按顺序要执行的命令，自己不改库、不重启服务、不写文件。
# 用法：bash BuShu/部署账号分流.sh
# 全部路径与库名可用环境变量覆写，脚本内不写死任何口令；口令只从 .env 读，从不回显。

set -euo pipefail

JIAO_BEN_MU_LU="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
XIANG_MU_GEN="${XIANG_MU_GEN:-$(cd "$JIAO_BEN_MU_LU/.." && pwd)}"
GONG_ZUO_QU="$(dirname "$XIANG_MU_GEN")"
GTA6_CANG_KU="${GTA6_REPO:-$GONG_ZUO_QU/GTA6内测版}"
GUAN_LI_CANG_KU="${GUAN_LI_REPO:-$GONG_ZUO_QU/恋爱吧管理中心}"
GTA6_MU_LU="${GTA6_MU_LU:-/opt/lianaiba-gta6/GTA6}"
GUAN_LI_MU_LU="${GUAN_LI_MU_LU:-/opt/lianaiba-guanli}"
NGINX_PEI_ZHI="${NGINX_PEI_ZHI:-/etc/nginx/conf.d/lianaiba.conf}"
ZHANG_HAO_KU="${ACCOUNT_DB:-RanShaoZhiYun}"
XIANG_MU_KU="${PROJECT_DB:-HeWoLianAiBa}"
YOU_XI_KU="${GAME_DB:-GTA6}"

SHI_BAI=0
错误() { echo "错误：$*" >&2; SHI_BAI=$((SHI_BAI + 1)); }

取键() {
  local wenJian="$1" jian="$2"
  [[ -f "$wenJian" ]] || return 0
  grep -m1 -E "^[[:space:]]*${jian}=" "$wenJian" | sed -E "s/^[[:space:]]*${jian}=//" | sed -E "s/^[\"']//; s/[\"']$//" | tr -d '\r'
}

存在() {
  if [[ -e "$1" ]]; then echo "  通过：$2"; else 错误 "$2（缺 $1）"; fi
}

echo "一、仓库文件"
存在 "$XIANG_MU_GEN/HouDuan/QianYi/migrations/069_账号数据分流.sql" "链内迁移 069 已落盘"
存在 "$XIANG_MU_GEN/BuShu/拆分账号库/01_账号库建表.sql" "账号库建表脚本已落盘"
存在 "$XIANG_MU_GEN/BuShu/拆分账号库/02_拆分项目库.sql" "项目库拆分脚本已落盘"
存在 "$XIANG_MU_GEN/BuShu/拆分账号库/03_建游戏库.sql" "游戏库建库脚本已落盘"
存在 "$XIANG_MU_GEN/BuShu/拆分账号库/执行.sh" "链外放行脚本已落盘"
存在 "$XIANG_MU_GEN/BuShu/nginx-GTA6片段.conf" "nginx 片段已落盘"
存在 "$XIANG_MU_GEN/BuShu/lianaiba-gta6.service" "systemd 单元已落盘"
存在 "$GUAN_LI_CANG_KU/infra/scripts/backup.sh" "三库备份脚本已落盘"

if ! bash -n "$XIANG_MU_GEN/BuShu/拆分账号库/执行.sh"; then
  错误 "BuShu/拆分账号库/执行.sh 语法检查未通过"
fi
if ! bash -n "$GUAN_LI_CANG_KU/infra/scripts/backup.sh"; then
  错误 "$GUAN_LI_CANG_KU/infra/scripts/backup.sh 语法检查未通过"
fi

echo "二、凭据（只验形态，不回显）"
ZHU_ENV="$XIANG_MU_GEN/.env"
GTA6_ENV="$GTA6_MU_LU/.env"
[[ -f "$GTA6_ENV" ]] || GTA6_ENV="$GTA6_CANG_KU/.env"

for jian in DATABASE_URL POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB JWT_SECRET; do
  if [[ -z "$(取键 "$ZHU_ENV" "$jian")" ]]; then 错误 "和我恋爱吧/.env 缺 $jian"; fi
done

LIAO_BA_MI_YAO="$(取键 "$ZHU_ENV" JWT_SECRET)"
GTA6_MI_YAO="$(取键 "$GTA6_ENV" GTA6_JWT_SECRET)"
if [[ -z "$LIAO_BA_MI_YAO" ]]; then
  错误 "恋爱吧 JWT_SECRET 读不到，JWT 同源无法校验"
elif [[ "$(printf '%s' "$LIAO_BA_MI_YAO" | wc -c)" -ne 64 ]]; then
  错误 "恋爱吧 JWT_SECRET 不是 64 字符原文（当前 $(printf '%s' "$LIAO_BA_MI_YAO" | wc -c) 字符）"
  错误 "服务器现值是 76 字符百分号编码，必须先解码成 64 字符原文；直接换成原文会让已登录会话失效（线上用户重新登录一次）"
elif [[ "$LIAO_BA_MI_YAO" == *%* ]]; then
  错误 "恋爱吧 JWT_SECRET 里还有 % ，说明仍是百分号编码值，必须换成 64 字符原文"
fi
if [[ -n "$GTA6_MI_YAO" && -n "$LIAO_BA_MI_YAO" ]]; then
  if [[ "$(printf '%s' "$GTA6_MI_YAO" | sha256sum | cut -d' ' -f1)" != "$(printf '%s' "$LIAO_BA_MI_YAO" | sha256sum | cut -d' ' -f1)" ]]; then
    错误 "GTA6_JWT_SECRET 与恋爱吧 JWT_SECRET 不是同一原文值，两边令牌互不通过"
  else
    echo "  通过：两边 JWT 密钥同一原文值（64 字符）"
  fi
fi
if [[ -z "${PG_FDW_PASSWORD:-}" ]]; then
  echo "  待手工提供：PG_FDW_PASSWORD 只通过环境变量交给第 4 步，别写进命令行参数或脚本"
fi

echo "三、GTA6 运行时与拓扑"
for mingLing in node npm psql nginx systemctl; do
  if command -v "$mingLing" >/dev/null 2>&1; then echo "  通过：$mingLing 可用"; else 错误 "服务器缺 $mingLing"; fi
done
GTA6_DU_BEN=""
if [[ -f "$GTA6_CANG_KU/package.json" ]] && command -v node >/dev/null 2>&1; then
  GTA6_DU_BEN="$(node -e "const p=require('$GTA6_CANG_KU/package.json');process.stdout.write(p.scripts.start||'')" 2>/dev/null)"
fi
if [[ -z "$GTA6_DU_BEN" ]]; then
  错误 "读不到 $GTA6_CANG_KU/package.json 的 start 脚本，无法确认 systemd 的 ExecStart 对得上"
elif [[ "$GTA6_DU_BEN" == *"server/网络/世界服务.ts"* ]]; then
  echo "  通过：GTA6 package.json 的 start 走 tsx 直跑 世界服务.ts，systemd 的 ExecStart 对得上"
else
  错误 "GTA6 package.json 的 start 脚本与 systemd 的 ExecStart 不一致（当前：$GTA6_DU_BEN）"
fi
if [[ -d "$GTA6_MU_LU" ]]; then
  echo "  通过：GTA6 目录已存在 $GTA6_MU_LU"
else
  echo "  待建：$GTA6_MU_LU（第 5 步创建）"
fi

echo "四、nginx 与库名"
if [[ -f "$NGINX_PEI_ZHI" ]]; then
  if grep -q 'GTA6' "$NGINX_PEI_ZHI"; then
    echo "  注意：$NGINX_PEI_ZHI 里已有 GTA6 字样，先 diff 再合并，别插第二份"
  else
    echo "  通过：$NGINX_PEI_ZHI 尚无 GTA6 片段，可直接插入"
  fi
else
  echo "  待确认：读不到 $NGINX_PEI_ZHI（不在服务器上跑属正常）"
fi
echo "  库名口径：账号库 \"$ZHANG_HAO_KU\" / 项目库 \"$XIANG_MU_KU\" / 游戏库 \"$YOU_XI_KU\"，建库一律带引号，未引号会折成小写"

if (( SHI_BAI > 0 )); then
  echo "前置校验未通过：$SHI_BAI 项，按上面的错误修完再执行" >&2
  exit 1
fi

cat <<'JIHUA'

五、按顺序执行（每条都要看返回码，失败即停，别跳步）

[1/9] 停恋爱吧服务（只停写入，别动 3000 之外的东西）
  systemctl stop lianaiba

[2/9] 备份当前这一个库（此刻只有一个库，三个库要到第 4 步才存在）
  cd /opt/lianaiba && bash BuShu/备份数据库.sh
  这一步备份的是拆分前的全部数据，包含账号表与项目表，是本次唯一的回滚底牌，务必确认产物非空
  三个库的完整备份放到第 4 步之后再做，见 [4.5/9]

[3/9] 跑迁移链（含 069）
  cd /opt/lianaiba/HouDuan && node scripts/run_migration.js QianYi/migrations
  复核：select "版本" from "schema_migrations" order by "版本" desc limit 3;  应能看到 069
  此时账号表还在项目库，069 只建镜像表和用户恋爱资料，不删任何表

[4/9] 链外放行：建账号库、搬数据、删本地账号表、建 FDW 映射（与第 3 步同一 PG 实例）
  read -rs PG_FDW_PASSWORD && export PG_FDW_PASSWORD
  cd /opt/lianaiba && bash BuShu/拆分账号库/执行.sh
  复核：账号库 "用户" 行数 = 项目库 "用户编号" 行数 = 游戏库 "用户编号" 行数

[4.5/9] 拆分后立刻再备一次三库（此时三个库都已存在）
  cd /opt/lianaiba-guanli/infra && ZHU_PEI_ZHI=/opt/lianaiba/.env ./scripts/backup.sh
  （三个仓不在同一个中文工作区里，同源配置靠 ZHU_PEI_ZHI 指到 /opt/lianaiba/.env；
   容器名不是 lianaiba-postgres 时再加 DOCKER_POSTGRES=<容器名>）
  记下备份目录；恢复顺序固定为 账号库 → 项目库 → 游戏库 → 重建 FDW 映射

[5/9] 建 GTA6 目录与 systemd
  install -d -o lianaiba -g lianaiba /opt/lianaiba-gta6
  rsync -a --delete GTA6内测版/ /opt/lianaiba-gta6/GTA6/     （排除 .env 与 dist，.env 单独放）
  cd /opt/lianaiba-gta6/GTA6 && npm ci && npm run build
  cp -r dist/client/. /opt/lianaiba/QianDuan/dist/GTA6/
  install -m 644 BuShu/lianaiba-gta6.service /etc/systemd/system/lianaiba-gta6.service
  systemctl daemon-reload

[6/9] 合并 nginx 片段并校验
  cp /etc/nginx/conf.d/lianaiba.conf /root/lianaiba.conf.$(date +%Y%m%d-%H%M%S).bak
  cat BuShu/nginx-GTA6片段.conf >> /etc/nginx/conf.d/lianaiba.conf   （只插 server { } 内，来源即片段注释）
  nginx -t
  systemctl reload nginx

[7/9] 改三个消费方的库名/前缀后起服务
  管理中心：/etc/lianaiba-guanli/management.env 的 DATABASE_URL 库名改成 HeWoLianAiBa
  恋爱吧：/opt/lianaiba/HouDuan/.env 的 DATABASE_URL 库名改成 HeWoLianAiBa（JWT_SECRET 同步换成 64 字符原文）
  GTA6：/opt/lianaiba-gta6/GTA6/.env 里 GTA6_DATABASE_URL 指 GTA6 库、GTA6_AUTH_ORIGIN=http://127.0.0.1:3000
  systemctl start lianaiba
  systemctl enable --now lianaiba-gta6
  systemctl restart lianaiba-guanli

[8/9] 冒烟
  curl -sI https://<域名>/GTA6/ | head -1                   期望 200
  curl -sI https://<域名>/GTA6/assets/<构建产物里的入口 js> | head -1   期望 200 且是 js，不是恋爱吧 html
  node -e "const w=new WebSocket('wss://<域名>/GTA6/world');w.onopen=()=>{console.log('ws ok');process.exit(0)};w.onerror=e=>{console.log('ws 失败',e.message);process.exit(1)}"
  curl -s -o /dev/null -w '%{http_code}\n' -X POST https://<域名>/api/认证/登录 -H 'content-type: application/json' -d '{}'  期望 4xx 而不是 5xx
  curl -s -o /dev/null -w '%{http_code}\n' https://<域名>/hewolianaiba -I      期望 301

[9/9] 对账（三项都应为 0）
  psql "$DATABASE_URL" -Atc 'SELECT count(*) FROM "用户" u WHERE NOT EXISTS (SELECT 1 FROM "用户编号" n WHERE n."ID"=u."ID");'
  psql "$DATABASE_URL" -Atc 'SELECT count(*) FROM "用户编号" n WHERE NOT EXISTS (SELECT 1 FROM "用户" u WHERE u."ID"=n."ID");'
  psql "$DATABASE_URL" -Atc 'SELECT count(*) FROM "用户编号" n WHERE NOT EXISTS (SELECT 1 FROM "用户恋爱资料" z WHERE z."用户ID"=n."ID");'
JIHUA

echo "清单打印完毕：本脚本没改任何文件、没连任何库、没重启任何服务"
