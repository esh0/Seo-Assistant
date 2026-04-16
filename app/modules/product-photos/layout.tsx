import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Zdjęcia produktowe (SEO)",
  description: "ALT i nazwy plików pod PrestaShop",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
