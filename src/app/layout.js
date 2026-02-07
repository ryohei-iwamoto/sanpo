import "./globals.css";

export const metadata = {
  title: "さんぽガチャ",
  description: "場所 x ミッション x しばり のランダムガチャで散歩を楽しもう！",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
