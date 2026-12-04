# Исходники Risk Panel 0.15.0

Сборка и проверка (из папки source, после `npm install`):
node build.mjs && node test/build-host.mjs && node test/e2e.mjs && node test/e2e1.mjs && node --test test/*.test.mjs && node tools/audit.mjs

Публикация: dist/index.html и help/ копируются в корень репозитория вместе с version.json. Здесь лежат только исходники; папку help (картинки) делает tools/help-shots.mjs, она уже есть в корне репозитория.
