import "./globals.css";

const title = "Transformer Lab｜拆开一台语言预测机";
const description = "用动画和互动实验，从词元、向量、注意力、预训练一路理解 Transformer、大模型与后训练对齐。";
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://transformer-lab-cn.finnnershopper.chatgpt.site";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    images: [{ url: "/og.png", width: 1680, height: 945, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
