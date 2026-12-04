export const metadata = { title: "PROTOTYPE obs-sse" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "transparent", fontFamily: "system-ui, sans-serif" }}>{children}</body>
    </html>
  );
}
