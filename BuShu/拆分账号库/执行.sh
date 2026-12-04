#!/usr/bin/env bash
set -euo pipefail

jiaoBenMuLu="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

PG_HOST="${PG_HOST:-127.0.0.1}"
PG_PORT="${PG_PORT:-5432}"
PG_SUPERUSER="${PG_SUPERUSER:-postgres}"
yuanKu="${SOURCE_DB:-lianaiba}"
zhangHaoKu="${ACCOUNT_DB:-RanShaoZhiYun}"
xiangMuKu="${PROJECT_DB:-HeWoLianAiBa}"
youXiKu="${GAME_DB:-GTA6}"
zhangHaoKuYongHu="${FDW_DB_USER:-$PG_SUPERUSER}"
zhangHaoKuDiZhi="${FDW_HOST:-$PG_HOST}"
zhangHaoKuDuanKou="${FDW_PORT:-$PG_PORT}"

if [ -z "${PG_FDW_PASSWORD:-}" ]; then
  echo "缺少 PG_FDW_PASSWORD（FDW 连接账号库用的密码），退出" >&2
  exit 1
fi
export PG_FDW_PASSWORD

psqlX() {
  psql -X -h "$PG_HOST" -p "$PG_PORT" -U "$PG_SUPERUSER" -v ON_ERROR_STOP=1 "$@"
}

kuCunZai() {
  psqlX -t -A -d postgres -c "select 1 from pg_database where datname = '$1'" | grep -q 1
}

yingSheCanShu() {
  echo "-v 账号库地址=$zhangHaoKuDiZhi -v 账号库端口=$zhangHaoKuDuanKou -v 账号库名=$zhangHaoKu -v 账号库用户=$zhangHaoKuYongHu"
}

banQian() {
  local muBiaoKu="$1" muBiaoBiao="$2" lieBiao="$3" laiYuanKu="$4" chaXun="$5"
  local tiaoShu
  tiaoShu=$(psqlX -t -A -d "$laiYuanKu" -c "select count(*) from ($chaXun) t")
  echo "  $muBiaoBiao <- $laiYuanKu ${tiaoShu} 行"
  if [ "${tiaoShu:-0}" -gt 0 ]; then
    psqlX -d "$muBiaoKu" -c "TRUNCATE \"$muBiaoBiao\" CASCADE"
    psqlX -d "$laiYuanKu" -c "COPY ($chaXun) TO STDOUT" | psqlX -d "$muBiaoKu" -c "COPY \"$muBiaoBiao\" ($lieBiao) FROM STDIN"
  fi
}

biaoShiBenDiShiBiao() {
  local ku="$1" biao="$2"
  local leiXing
  leiXing=$(psqlX -t -A -d "$ku" -c "select table_type from information_schema.tables where table_schema='public' and table_name='$biao'")
  [ "$leiXing" = "BASE TABLE" ]
}

echo "[1/7] 目标库检查"
if kuCunZai "$xiangMuKu"; then
  echo "  项目库 $xiangMuKu 已存在，跳过改名"
elif kuCunZai "$yuanKu"; then
  echo "  把 $yuanKu 改名为 $xiangMuKu"
  psqlX -d postgres -c "ALTER DATABASE \"$yuanKu\" RENAME TO \"$xiangMuKu\""
else
  echo "  源库 $yuanKu 与项目库 $xiangMuKu 都不存在，退出" >&2
  exit 1
fi
kuCunZai "$zhangHaoKu" || { echo "  新建账号库 $zhangHaoKu"; psqlX -d postgres -c "CREATE DATABASE \"$zhangHaoKu\""; }
kuCunZai "$youXiKu" || { echo "  新建游戏库 $youXiKu"; psqlX -d postgres -c "CREATE DATABASE \"$youXiKu\""; }

echo "[2/7] 账号库建表"
psqlX -d "$zhangHaoKu" -q -f "$jiaoBenMuLu/01_账号库建表.sql"

if biaoShiBenDiShiBiao "$xiangMuKu" "用户"; then
  echo "[3/7] 搬迁账号数据"
  zhangHuLie='"ID","手机号","用户名","密码哈希","昵称","性别","图片授权","头像","生日","签名","管理员","测试","创建时间","更新时间","签名可见性","签名白名单","运营","审核员","公开编号","时区"'
  banQian "$zhangHaoKu" "用户" "$zhangHuLie" "$xiangMuKu" "SELECT $zhangHuLie FROM \"用户\""
  banQian "$zhangHaoKu" "账号公开设置" '"用户ID","公开账号","公开手机号","公开邮箱","绑定邮箱","创建时间","更新时间"' "$xiangMuKu" 'SELECT "用户ID","公开账号","公开手机号","公开邮箱","绑定邮箱","创建时间","更新时间" FROM "用户设置"'
  banQian "$zhangHaoKu" "好友申请" '"ID","申请者ID","接收者ID","状态","创建时间","更新时间"' "$xiangMuKu" 'SELECT "ID","申请者ID","接收者ID","状态","创建时间","更新时间" FROM "好友申请"'
  banQian "$zhangHaoKu" "账号封禁" '"用户ID","违规次数","级别","解封时间","最后原因","申诉状态","申诉理由","更新时间"' "$xiangMuKu" 'SELECT "用户ID","违规次数","级别","解封时间","最后原因","申诉状态","申诉理由","更新时间" FROM "账号封禁"'
  banQian "$zhangHaoKu" "协议留痕" '"ID","用户ID","协议版本","同意时间戳","客户端IP","创建时间"' "$xiangMuKu" 'SELECT "ID","用户ID","协议版本","同意时间戳","客户端IP","创建时间" FROM "协议留痕"'

  echo "[4/7] 拆分项目库并建立跨库映射"
  psqlX -d "$xiangMuKu" -q -c "
DO \$\$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='用户' AND column_name='目标性别') THEN
    INSERT INTO \"用户恋爱资料\"(\"用户ID\",\"目标性别\",\"默认性别\",\"性格选择\",\"人设标签\",\"渣男渣女变体\",\"活跃角色ID\")
    SELECT \"ID\",\"目标性别\",\"默认性别\",\"性格选择\",\"人设标签\",\"渣男渣女变体\",\"活跃角色ID\" FROM \"用户\"
    ON CONFLICT DO NOTHING;
  END IF;
END \$\$;"
  # shellcheck disable=SC2046
  psqlX -d "$xiangMuKu" -q $(yingSheCanShu) -f "$jiaoBenMuLu/02_拆分项目库.sql"

  psqlX -d "$zhangHaoKu" -q -c "INSERT INTO \"账号库拆分台账\"(\"版本\",\"源库\") VALUES('001','$xiangMuKu') ON CONFLICT DO NOTHING"
else
  echo "  项目库 \"用户\" 已是外部表，数据此前已迁出：跳过搬迁与改造，只补台账"
  psqlX -d "$zhangHaoKu" -q -c "INSERT INTO \"账号库拆分台账\"(\"版本\",\"源库\") VALUES('001','$xiangMuKu') ON CONFLICT DO NOTHING"
fi

echo "[5/7] 建游戏库并建立跨库映射"
# shellcheck disable=SC2046
psqlX -d "$youXiKu" -q $(yingSheCanShu) -f "$jiaoBenMuLu/03_建游戏库.sql"

echo "[6/7] 回填游戏库镜像并建立项目库到游戏库的镜像映射"
psqlX -d "$youXiKu" -c 'INSERT INTO "用户编号"("ID") SELECT "ID" FROM "用户" ON CONFLICT DO NOTHING'
psqlX -d "$xiangMuKu" -q -c "
CREATE EXTENSION IF NOT EXISTS postgres_fdw;
DROP SERVER IF EXISTS \"游戏库服务器\" CASCADE;
CREATE SERVER \"游戏库服务器\" FOREIGN DATA WRAPPER postgres_fdw
  OPTIONS (host '$zhangHaoKuDiZhi', port '$zhangHaoKuDuanKou', dbname '$youXiKu', fetch_size '200');
CREATE USER MAPPING FOR PUBLIC SERVER \"游戏库服务器\"
  OPTIONS (user '$zhangHaoKuYongHu', password '$PG_FDW_PASSWORD');
DROP FOREIGN TABLE IF EXISTS \"游戏用户编号\";
CREATE FOREIGN TABLE \"游戏用户编号\" (\"ID\" uuid NOT NULL) SERVER \"游戏库服务器\" OPTIONS (table_name '用户编号');"

echo "[7/7] 对账"
psqlX -d "$zhangHaoKu" -c 'SELECT (SELECT count(*) FROM "用户") AS 账号用户, (SELECT count(*) FROM "账号公开设置") AS 公开设置, (SELECT count(*) FROM "好友申请") AS 好友申请'
psqlX -d "$xiangMuKu" -c 'SELECT (SELECT count(*) FROM "用户编号") AS 用户编号镜像, (SELECT count(*) FROM "用户恋爱资料") AS 恋爱资料'
psqlX -d "$youXiKu" -c 'SELECT (SELECT count(*) FROM "用户编号") AS 用户编号镜像'

echo "完成"
