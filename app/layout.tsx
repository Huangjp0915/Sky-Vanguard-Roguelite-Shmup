import type {Metadata} from 'next';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: '天穹先锋 - Sky Vanguard',
  description: '一款Roguelite风格的射击游戏，包含装备系统、多种战机和史诗级Boss战',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
