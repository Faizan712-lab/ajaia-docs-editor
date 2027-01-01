import "@fontsource-variable/inter";
import "./globals.css";
export const metadata = {
  title: "Ajaia Docs",
  description: "Write and share documents with your team.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
