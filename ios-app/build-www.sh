#!/bin/sh
# The iPhone app opens the live app at https://jainjoy.com (capacitor.config.json server.url), so every
# update to the website reaches iPhones at once. www/ holds only the page shown when there is no internet
# on the very first open (offline.html); after that the service worker keeps JainJoy working offline.
set -e
echo "www ready: $(find www -type f | wc -l) files (offline page only)"
