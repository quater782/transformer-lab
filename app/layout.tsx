import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Transformer Lab｜拆开一台语言预测机",
  description: "用动画和互动实验，从词元、向量、注意力一路理解 Transformer 与大语言模型的底层原理。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
