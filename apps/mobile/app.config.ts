import type { ConfigContext, ExpoConfig } from "expo/config";

const INK = "#0f1216";
const GRAPHITE = "#111316";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Worn",
  slug: "worn",
  scheme: "worn",
  owner: "REPLACE_WITH_EXPO_OWNER",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  backgroundColor: "#ffffff",
  ios: {
    bundleIdentifier: "app.worn.ios",
    supportsTablet: true,
    infoPlist: {
      NSCameraUsageDescription: "Worn uses the camera to photograph pieces in your closet.",
      NSPhotoLibraryUsageDescription: "Worn uses your photo library to add pictures of pieces in your closet.",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: "app.worn.android",
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      monochromeImage: "./assets/adaptive-icon-monochrome.png",
      backgroundColor: INK,
    },
    predictiveBackGestureEnabled: true,
  },
  web: {
    favicon: "./assets/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-sqlite",
    "expo-secure-store",
    "expo-font",
    "expo-image",
    [
      "expo-image-picker",
      {
        photosPermission: "Worn uses your photo library to add pictures of pieces in your closet.",
        cameraPermission: "Worn uses the camera to photograph pieces in your closet.",
        microphonePermission: false,
      },
    ],
    [
      "expo-notifications",
      {
        icon: "./assets/notification-icon.png",
        color: "#7d1d2c",
      },
    ],
    [
      "expo-splash-screen",
      {
        image: "./assets/splash-icon.png",
        imageWidth: 112,
        resizeMode: "contain",
        backgroundColor: "#ffffff",
        dark: {
          image: "./assets/splash-icon.png",
          backgroundColor: GRAPHITE,
        },
      },
    ],
    "expo-localization",
    "expo-sharing",
    "expo-web-browser",
    "expo-background-task",
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "https://api.worn.app",
    revenueCat: {
      ios: process.env.EXPO_PUBLIC_RC_IOS ?? "REPLACE_WITH_RC_IOS_KEY",
      android: process.env.EXPO_PUBLIC_RC_ANDROID ?? "REPLACE_WITH_RC_ANDROID_KEY",
    },
    eas: {
      projectId: "REPLACE_WITH_EAS_PROJECT_ID",
    },
  },
});
