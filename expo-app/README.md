# TaskPulse — React Native + Expo App (with Recent 3 & Recent 5 Android Widgets)

This Expo project wraps your **published Google AI Studio TaskPulse link** and registers **two real Android home-screen widgets** built entirely in **React Native + TypeScript (no Kotlin)**:

- **Recent 3 Tasks** (`4×2` compact home-screen widget)
- **Recent 5 Tasks** (`4×3` full home-screen widget)

Every time you add, edit, complete, or delete a task inside TaskPulse, the web app calls `window.TaskPulseWidgetBridge.syncTasks(...)`, which saves the latest tasks to `AsyncStorage` and refreshes both widgets automatically.

---

## Option A: Install directly from your AI Studio "Publish the app" link (No build needed)

1. Click **Publish the app** in Google AI Studio and copy your published HTTPS URL.
2. Open that URL in **Chrome** on your Android phone.
3. Tap **⋮ → Install app**.
4. You get the offline TaskPulse icon, long-press shortcuts (**Recent 3 Widget** / **Recent 5 Widget**), and **Share → TaskPulse**.

---

## Option B: Build the React Native + Expo Android APK (Real wallpaper widgets — NO Kotlin & NO Android Studio needed)

> **Important:** `react-native-android-widget` uses native Android widget receivers, so it runs in an **Expo EAS Build APK** (it cannot run inside the generic Expo Go app).

### 1. Set your published AI Studio URL
Open `expo-app/src/config.ts` and paste the exact URL from Google AI Studio's **Publish the app** button (or pass `EXPO_PUBLIC_APP_URL` when building).

### 2. Install dependencies
```bash
cd expo-app
npm install
```

### 3. Build an installable APK in the cloud using EAS Build
```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```
When the build finishes, Expo prints a **download link / QR code** for the `.apk`.

### 4. Install on your Android phone
1. Open the EAS download link on your Android phone and install the **TaskPulse** APK.
2. Open **TaskPulse** once so your tasks sync to the widgets.
3. Go to your home screen, **long-press an empty space on your wallpaper → Widgets → TaskPulse**.
4. Drag **Recent 3 Tasks** or **Recent 5 Tasks** onto your home screen.
5. Tap either widget anytime to jump directly into that widget view (`?view=widget&count=3` or `count=5`).
