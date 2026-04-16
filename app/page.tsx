import Link from "next/link";

export default function Home() {
  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-8 px-4 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Helper PrestaShop</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Zestaw narzędzi wspierających pracę ze sklepem — moduły dodawane stopniowo.
        </p>
      </header>

      <ul className="flex flex-col gap-3">
        <li>
          <Link
            href="/modules/product-photos"
            className="block rounded-xl border border-zinc-200 p-5 transition hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
          >
            <h2 className="text-lg font-medium">Zdjęcia produktowe (SEO)</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Wyszukiwanie obrazów ze strony lub upload, kompresja pod AI, propozycje nazw plików i ALTów.
            </p>
          </Link>
        </li>
      </ul>
    </div>
  );
}
