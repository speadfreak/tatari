-- The licensed hero photo pack (public/hero, src/lib/hero-bundle.ts,
-- docs/MEDIA_CREDITS.md) now ships as the default hero mode. A
-- hero_mode='scene' row written BEFORE the pack existed is stale — at that
-- time 'scene' was the only honest option because no licensed media was
-- bundled. Remove it so the new photo default applies; an admin can still
-- choose 'scene' deliberately in Super Admin (that choice persists).
DELETE FROM "PlatformSetting" WHERE "key" = 'hero_mode' AND "value" = 'scene';
