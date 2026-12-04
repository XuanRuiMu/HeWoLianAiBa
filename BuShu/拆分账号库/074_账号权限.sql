CREATE TABLE IF NOT EXISTS "账号权限" (
  "用户ID" UUID NOT NULL REFERENCES "用户"("ID") ON DELETE CASCADE,
  "产品" VARCHAR(16) NOT NULL,
  "角色" VARCHAR(16) NOT NULL,
  "授予人ID" UUID REFERENCES "用户"("ID") ON DELETE SET NULL,
  "授予时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "账号权限_pkey" PRIMARY KEY ("用户ID", "产品"),
  CONSTRAINT "账号权限_产品合法" CHECK ("产品" IN ('管理中心', '恋爱吧', 'GTA6')),
  CONSTRAINT "账号权限_角色合法" CHECK ("角色" IN ('chao_guan', 'yun_ying', 'shen_he_yuan'))
);

COMMENT ON TABLE "账号权限" IS '统一号池按项目授权：一行 = 某账号在某产品里的角色；三站管理身份的唯一真源，用户.管理员/运营/审核员 三旗标自 074 起仅作历史留痕';
COMMENT ON COLUMN "账号权限"."产品" IS '产品：管理中心/恋爱吧/GTA6；产品各自解释角色能力，能力位矩阵在各自服务端';
COMMENT ON COLUMN "账号权限"."角色" IS '角色：chao_guan 超管 / yun_ying 运营 / shen_he_yuan 审核员';

INSERT INTO "账号权限" ("用户ID", "产品", "角色")
SELECT u."ID", p."产品",
       CASE
         WHEN u."管理员" IS TRUE THEN 'chao_guan'
         WHEN u."运营" IS TRUE THEN 'yun_ying'
         ELSE 'shen_he_yuan'
       END
  FROM "用户" u
  CROSS JOIN (VALUES ('管理中心'), ('恋爱吧'), ('GTA6')) AS p("产品")
 WHERE u."管理员" IS TRUE OR u."运营" IS TRUE OR u."审核员" IS TRUE
    ON CONFLICT ("用户ID", "产品") DO NOTHING;
