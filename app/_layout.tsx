import { Stack } from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <Head>
        <title>个人工作台</title>
        <meta name="description" content="个人生活、养宠、经济和工作记录 PWA。" />
        <meta name="theme-color" content="#FFF8E6" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </Head>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
