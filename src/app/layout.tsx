import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Matchbox Lite",
    template: "%s | Matchbox Lite",
  },
  description: "ระบบจัดการผลการเรียนสำหรับโรงเรียนบ้านยี่มุ่ย",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
