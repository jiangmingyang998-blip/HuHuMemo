import { PropsWithChildren } from "react";
import { ScrollViewStyleReset } from "expo-router/html";

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="zh-CN">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <title>个人工作台</title>
        <meta
          name="description"
          content="奶黄、奶白、浅粉风格的个人生活、养宠、经济和工作记录 PWA。"
        />
        <meta name="theme-color" content="#FFF8E6" />
        <meta name="background-color" content="#FFF8E6" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="个人工作台" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="format-detection" content="telephone=no" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon.png" />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root {
                height: 100%;
                min-height: 100%;
                background: #FFF8E6;
              }
              body {
                margin: 0;
                overflow: hidden;
                overscroll-behavior: none;
                -webkit-font-smoothing: antialiased;
                text-rendering: optimizeLegibility;
              }
              #root {
                box-sizing: border-box;
                padding-top: env(safe-area-inset-top);
                padding-right: env(safe-area-inset-right);
                padding-bottom: env(safe-area-inset-bottom);
                padding-left: env(safe-area-inset-left);
                display: flex;
              }
              * {
                box-sizing: border-box;
                -webkit-tap-highlight-color: rgba(247, 175, 201, 0.22);
              }
              input, textarea, button {
                font: inherit;
              }
            `
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
