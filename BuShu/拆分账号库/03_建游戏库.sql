\set ON_ERROR_STOP on
SET client_encoding = 'UTF8';

BEGIN;

\getenv 账号库密码 PG_FDW_PASSWORD

CREATE TABLE IF NOT EXISTS "用户编号" (
  "ID" uuid NOT NULL,
  CONSTRAINT "用户编号_pkey" PRIMARY KEY ("ID")
);

CREATE TABLE IF NOT EXISTS "GTA6玩家存档" (
  "用户id" uuid NOT NULL,
  "数据" jsonb NOT NULL,
  "更新时间" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "GTA6玩家存档_pkey" PRIMARY KEY ("用户id"),
  CONSTRAINT "GTA6玩家存档_用户id_fkey" FOREIGN KEY ("用户id") REFERENCES "用户编号"("ID") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "GTA6在线状态" (
  "用户id" uuid NOT NULL,
  "在线" boolean NOT NULL DEFAULT false,
  "更新时间" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "GTA6在线状态_pkey" PRIMARY KEY ("用户id"),
  CONSTRAINT "GTA6在线状态_用户id_fkey" FOREIGN KEY ("用户id") REFERENCES "用户编号"("ID") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "GTA6在线状态_在线_更新时间" ON "GTA6在线状态" ("在线", "更新时间");

CREATE TABLE IF NOT EXISTS "GTA6玩家反馈" (
  "编号" text NOT NULL,
  "用户id" uuid NOT NULL,
  "类别" text NOT NULL,
  "正文" text NOT NULL,
  "联系" text,
  "画面" text,
  "客户端时间" double precision NOT NULL,
  "服务器时间" bigint NOT NULL,
  "状态" text NOT NULL,
  CONSTRAINT "GTA6玩家反馈_pkey" PRIMARY KEY ("编号"),
  CONSTRAINT "GTA6玩家反馈_用户id_fkey" FOREIGN KEY ("用户id") REFERENCES "用户编号"("ID") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "GTA6玩家反馈_用户id_服务器时间" ON "GTA6玩家反馈" ("用户id", "服务器时间");

CREATE EXTENSION IF NOT EXISTS postgres_fdw;

DROP SERVER IF EXISTS "账号库服务器" CASCADE;

CREATE SERVER "账号库服务器" FOREIGN DATA WRAPPER postgres_fdw
  OPTIONS (host :'账号库地址', port :'账号库端口', dbname :'账号库名', fetch_size '200');

CREATE USER MAPPING FOR PUBLIC SERVER "账号库服务器"
  OPTIONS (user :'账号库用户', password :'账号库密码');

IMPORT FOREIGN SCHEMA public
  LIMIT TO ("用户","好友申请","账号封禁","账号权限")
  FROM SERVER "账号库服务器" INTO public
  OPTIONS (import_default 'true');

COMMIT;
