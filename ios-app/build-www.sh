#!/bin/sh
# Copies the JainJoy web app into www/ for the iPhone app, so it works fully offline.
set -e
SRC=${1:-..}
rm -rf www && mkdir www
cp -r "$SRC"/index.html "$SRC"/manifest.webmanifest "$SRC"/site-theme.css "$SRC"/css "$SRC"/js \
      "$SRC"/icon-192.png "$SRC"/icon-512.png "$SRC"/apple-touch-icon.png "$SRC"/og-image.jpg \
      "$SRC"/Science-of-Jain-Food.pdf "$SRC"/about "$SRC"/privacy "$SRC"/science "$SRC"/booklet "$SRC"/welcome www/
mkdir -p www/feedback && cp "$SRC"/feedback/index.html "$SRC"/feedback/og-feedback.jpg www/feedback/
# astronomy library inside the app instead of from the internet
mkdir -p www/js/vendor && cp node_modules/astronomy-engine/astronomy.browser.min.js www/js/vendor/
sed -i 's#https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js#js/vendor/astronomy.browser.min.js#' www/index.html
# phone reminders, loaded before the app
cp native/native-reminders.js www/js/native-reminders.js
sed -i 's#<script src="js/data/ingredients.js#<script src="js/native-reminders.js"></script>\n<script src="js/data/ingredients.js#' www/index.html

# no "Add to Home Screen" invitation inside the installed app
sed -i '/js\/install.js/d' www/index.html
echo "www ready: $(find www -type f | wc -l) files"
