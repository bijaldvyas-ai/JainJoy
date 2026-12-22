# JainJoy – iPhone app

This is the iPhone (App Store) version of JainJoy, built with Capacitor.

- `www/` – the JainJoy app files, packed inside the app so it works fully offline (astronomy library included).
- `www/js/native-reminders.js` – phone reminders at 7 pm on the evening before Aatham, Chaudas and other Parva Tithi days (next 60 days, rebuilt each time the app opens).
- `ios/` – the Xcode project (app ID `com.jainjoy.app`, iPhone only, portrait).
- `codemagic.yaml` – Codemagic builds the app on a cloud Mac and sends it to TestFlight.

## Updating the app later
1. On this branch, merge the latest `main`, then run `sh build-www.sh` inside `ios-app/` (it copies the app from the folder above).
2. Commit and push. Start a new build in Codemagic.

## Live updates (version 1.1)
The app loads https://jainjoy.com, so new recipes and features reach iPhones without a new App Store build. A new build is needed only to change native parts (icon, splash, plugins, this config).
