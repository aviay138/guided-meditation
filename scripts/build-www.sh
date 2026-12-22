#!/usr/bin/env bash
# מעתיק את קבצי האתר אל www כדי ש-Capacitor יארוז אותם באפליקציה (כולל הקולות, כך שהכול עובד בלי אינטרנט)
set -e
cd "$(dirname "$0")/.."
rm -rf www && mkdir www
cp index.html style.css brush.css brush.js config.js meditations.js meditations-more.js meditations-en.js audio.js render.js mp3-worker.js store.js share.js app.js i18n.js manifest.webmanifest icon-*.png og.jpg privacy.html www/ 2>/dev/null || true
cp -R art fonts sounds voice vendor www/
echo "www מוכן: $(du -sh www | cut -f1)"
