SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
\set ON_ERROR_STOP on

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS "用户" (
    "ID" uuid DEFAULT gen_random_uuid() NOT NULL,
    "手机号" character varying(32) NOT NULL,
    "用户名" character varying(50),
    "密码哈希" character varying(255),
    "昵称" character varying(50),
    "性别" character varying(10),
    "图片授权" boolean DEFAULT false,
    "头像" text,
    "生日" character varying(20),
    "签名" text,
    "管理员" boolean DEFAULT false,
    "测试" boolean DEFAULT false,
    "创建时间" timestamp with time zone DEFAULT now(),
    "更新时间" timestamp with time zone DEFAULT now(),
    "签名可见性" character varying(20) DEFAULT 'gong_kai'::character varying NOT NULL,
    "签名白名单" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    "运营" boolean DEFAULT false NOT NULL,
    "审核员" boolean DEFAULT false NOT NULL,
    "公开编号" character varying(18) DEFAULT ('YH'::text || upper(substr(md5((gen_random_uuid())::text), 1, 16))) NOT NULL,
    "时区" character varying(64),
    CONSTRAINT "用户_pkey" PRIMARY KEY ("ID"),
    CONSTRAINT "用户_手机号_key" UNIQUE ("手机号"),
    CONSTRAINT "用户_用户名_key" UNIQUE ("用户名"),
    CONSTRAINT "用户_手机号_格式" CHECK ((("手机号")::text ~ '^\+[0-9]{4,16}$'::text) OR (("手机号")::text ~~ '注销\_%'::text))
);

CREATE TABLE IF NOT EXISTS "账号权限" (
    "用户ID" uuid NOT NULL,
    "产品" character varying(16) NOT NULL,
    "角色" character varying(16) NOT NULL,
    "授予人ID" uuid,
    "授予时间" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "账号权限_pkey" PRIMARY KEY ("用户ID", "产品"),
    CONSTRAINT "账号权限_产品合法" CHECK (((("产品")::text = ANY ((ARRAY['管理中心'::character varying, '恋爱吧'::character varying, 'GTA6'::character varying])::text[])))),
    CONSTRAINT "账号权限_角色合法" CHECK (((("角色")::text = ANY ((ARRAY['chao_guan'::character varying, 'yun_ying'::character varying, 'shen_he_yuan'::character varying])::text[])))),
    CONSTRAINT "账号权限_用户ID_fkey" FOREIGN KEY ("用户ID") REFERENCES "用户"("ID") ON DELETE CASCADE,
    CONSTRAINT "账号权限_授予人ID_fkey" FOREIGN KEY ("授予人ID") REFERENCES "用户"("ID") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "账号公开设置" (
    "用户ID" uuid NOT NULL,
    "公开账号" boolean DEFAULT true NOT NULL,
    "公开手机号" boolean DEFAULT false NOT NULL,
    "公开邮箱" boolean DEFAULT false NOT NULL,
    "绑定邮箱" text DEFAULT ''::text NOT NULL,
    "创建时间" timestamp with time zone DEFAULT now(),
    "更新时间" timestamp with time zone DEFAULT now(),
    CONSTRAINT "账号公开设置_pkey" PRIMARY KEY ("用户ID"),
    CONSTRAINT "账号公开设置_用户ID_fkey" FOREIGN KEY ("用户ID") REFERENCES "用户"("ID") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "好友申请" (
    "ID" uuid DEFAULT gen_random_uuid() NOT NULL,
    "申请者ID" uuid NOT NULL,
    "接收者ID" uuid NOT NULL,
    "状态" character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    "创建时间" timestamp with time zone DEFAULT now(),
    "更新时间" timestamp with time zone DEFAULT now(),
    CONSTRAINT "好友申请_pkey" PRIMARY KEY ("ID"),
    CONSTRAINT "好友申请_双方不同" CHECK (("申请者ID" <> "接收者ID")),
    CONSTRAINT "好友申请_状态合法" CHECK ((("状态")::text = ANY ((ARRAY['pending'::character varying, 'accepted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT "好友申请_双方唯一" UNIQUE ("申请者ID", "接收者ID"),
    CONSTRAINT "好友申请_申请者ID_fkey" FOREIGN KEY ("申请者ID") REFERENCES "用户"("ID") ON DELETE CASCADE,
    CONSTRAINT "好友申请_接收者ID_fkey" FOREIGN KEY ("接收者ID") REFERENCES "用户"("ID") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "idx_好友申请_接收者状态" ON "好友申请" ("接收者ID", "状态");
CREATE INDEX IF NOT EXISTS "idx_好友申请_申请者状态" ON "好友申请" ("申请者ID", "状态");

CREATE TABLE IF NOT EXISTS "账号封禁" (
    "用户ID" uuid NOT NULL,
    "违规次数" integer DEFAULT 0 NOT NULL,
    "级别" character varying(20) DEFAULT 'zheng_chang'::character varying NOT NULL,
    "解封时间" timestamp with time zone,
    "最后原因" text DEFAULT '' NOT NULL,
    "申诉状态" character varying(20) DEFAULT 'wu'::character varying NOT NULL,
    "申诉理由" text DEFAULT '' NOT NULL,
    "更新时间" timestamp with time zone DEFAULT now(),
    CONSTRAINT "账号封禁_pkey" PRIMARY KEY ("用户ID"),
    CONSTRAINT "账号封禁_用户ID_fkey" FOREIGN KEY ("用户ID") REFERENCES "用户"("ID") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "协议留痕" (
    "ID" uuid DEFAULT gen_random_uuid() NOT NULL,
    "用户ID" uuid NOT NULL,
    "协议版本" character varying(50) NOT NULL,
    "同意时间戳" timestamp with time zone DEFAULT now() NOT NULL,
    "客户端IP" character varying(45) NOT NULL,
    "创建时间" timestamp with time zone DEFAULT now(),
    CONSTRAINT "协议留痕_pkey" PRIMARY KEY ("ID"),
    CONSTRAINT "协议留痕_用户ID_fkey" FOREIGN KEY ("用户ID") REFERENCES "用户"("ID") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "账号库拆分台账" (
    "版本" text NOT NULL,
    "源库" text NOT NULL,
    "执行时间" timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT "账号库拆分台账_pkey" PRIMARY KEY ("版本")
);
