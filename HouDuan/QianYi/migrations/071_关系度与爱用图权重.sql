-- 071 表情包「度」状态与「爱用图」权重表
--
-- 背景：表情包的发送判定从「命中意图就无条件发」改成三层闸，第一层看关系与场合、
-- 第二层看情绪强度、第三层才在允许集里抽签；「度」由关系阶段、四维（信任/亲密/趣味/关怀）
-- 和近期行为信号共同算出，且带记忆——冷场之后要能慢慢回升，不能一轮重置。
-- 「她爱用那几张」也不再拿角色 ID 做固定哈希种子，改成按人设从图库播种一小撮，
-- 之后每发一次图在权重上累加，再用时间折半衰减，避免收敛成一张图刷到死。
--
-- 本迁移只建两张业务表，外加一张 069 约定的本地镜像表，不碰任何既有列：
--   0) 用户编号：只含 ID 的项目库镜像表（069 已建则跳过，ID 已存在则不重复插入）；
--   1) 表情包关系度状态：每个（用户, 角色）一行，存冷场值；
--   2) 表情包爱用图权重：每个（用户, 角色, 短名）一行，存偏好权重与连续发送次数。
--
-- 外键指向：账号分流之后 "用户" 在项目库里是外部表（FOREIGN TABLE），PostgreSQL 不允许外部表
-- 被外键引用，直接 REFERENCES "用户" 会让本迁移在已分流的库上整份失败。按 069 的约定，
-- 两张表的用户外键一律指向只含 ID 的本地镜像表 "用户编号"("ID")；"用户编号" 不存在时本迁移
-- 先按 069 的定义建好并回填（两处都是 IF NOT EXISTS + ON CONFLICT，谁先跑都不冲突）。
-- 老库上若两张表早已按 "用户" 建过，末尾的收敛块会把它们的外键改指 "用户编号"，重复执行不动。
--
-- 编号说明：本迁移曾用 069A，但迁移器按文件名下划线前的整段作版本号，069A 既过不了
-- /^\d{3}_.+\.sql$/ 的命名校验，字典序又把 069A 排在 069_ 之前，文件序与编号序相反；
-- 它尚未进台账、线上没跑过，故重编号为 071（070 已被主动关怀排期表占用），排在最后。
--
-- 幂等：CREATE TABLE IF NOT EXISTS + CREATE INDEX IF NOT EXISTS + 幂等回填，重复执行不报错。
-- 数据安全：只建表建索引，回填仅向 "用户编号" 插入缺失 ID，无 UPDATE/DELETE/TRUNCATE。

BEGIN;

CREATE TABLE IF NOT EXISTS "用户编号" (
    "ID" uuid NOT NULL,
    CONSTRAINT "用户编号_pkey" PRIMARY KEY ("ID")
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "用户编号") THEN
    INSERT INTO "用户编号" ("ID")
    SELECT "ID" FROM "用户"
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "表情包关系度状态" (
    "用户ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "角色ID" UUID NOT NULL REFERENCES "角色"("ID") ON DELETE CASCADE,
    "冷场值" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("冷场值" >= 0 AND "冷场值" <= 1),
    "更新时刻" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "表情包关系度状态_pkey" PRIMARY KEY ("用户ID", "角色ID")
);

COMMENT ON TABLE "表情包关系度状态" IS '表情包「度」的记忆位：只存冷场值，随时间折半衰减、冷场时上升，避免一轮重置';

CREATE TABLE IF NOT EXISTS "表情包爱用图权重" (
    "用户ID" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
    "角色ID" UUID NOT NULL REFERENCES "角色"("ID") ON DELETE CASCADE,
    "短名" VARCHAR(30) NOT NULL,
    "权重" DOUBLE PRECISION NOT NULL DEFAULT 1 CHECK ("权重" > 0),
    "连续次数" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("连续次数" >= 0),
    "最后发送时刻" TIMESTAMPTZ,
    "更新时刻" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "表情包爱用图权重_pkey" PRIMARY KEY ("用户ID", "角色ID", "短名")
);

COMMENT ON TABLE "表情包爱用图权重" IS '每个角色自己长出来的爱用图权重：按人设播种子，每发一次累加，连续发同一张时抑制，随时间折半衰减';

CREATE INDEX IF NOT EXISTS "idx_表情包爱用图权重_用户角色权重"
    ON "表情包爱用图权重" ("用户ID", "角色ID", "权重" DESC);

DO $$
DECLARE
  行 record;
  新定义 text;
BEGIN
  FOR 行 IN
    SELECT c.conrelid::regclass AS 子表, c.conname AS 约束名, pg_get_constraintdef(c.oid) AS 定义
      FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.confrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      JOIN pg_class s ON s.oid = c.conrelid
      JOIN pg_namespace sn ON sn.oid = s.relnamespace
     WHERE c.contype = 'f'
       AND t.relname = '用户'
       AND n.nspname = 'public'
       AND sn.nspname = 'public'
       AND s.relname IN ('表情包关系度状态', '表情包爱用图权重')
  LOOP
    新定义 := regexp_replace(行.定义, 'REFERENCES\s+"用户"\s*\(\s*"ID"\s*\)', 'REFERENCES "用户编号"("ID")');
    IF 新定义 = 行.定义 THEN
      RAISE EXCEPTION '071 外键定义未匹配：% %', 行.子表, 行.约束名;
    END IF;
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', 行.子表, 行.约束名);
    EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s', 行.子表, 行.约束名, 新定义);
  END LOOP;
END $$;

COMMIT;
