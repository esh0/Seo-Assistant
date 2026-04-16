export type ProductImageUserContextOptions = {
  generateProductDescription?: boolean;
  referenceProductDescriptions?: string[];
  generateProductTitle?: boolean;
};

/**
 * Wsp\u00f3lny tekst u\u017cytkownika dla agenta zdj\u0119\u0107 (OpenAI / Anthropic / Google).
 */
export function buildProductImageUserText(
  pageUrl: string | undefined,
  imageCount: number,
  additionalDescription?: string,
  extractedProductText?: string,
  options?: ProductImageUserContextOptions
): string {
  let t = "";
  if (pageUrl) {
    t += `Adres strony produktu: ${pageUrl}\n\n`;
  } else {
    t += `Adres strony produktu: nie podano \u2014 u\u017cytkownik przes\u0142a\u0142 wy\u0142\u0105cznie zdj\u0119cia.\n\n`;
  }

  const extra = additionalDescription?.trim();
  if (extra) {
    t +=
      "Opis dodatkowy od u\u017cytkownika (wa\u017cny kontekst SEO/marketingowy \u2014 uwzgl\u0119dnij przy ALTach i nazwach plik\u00f3w; " +
      "przy braku adresu URL strony to g\u0142\u00f3wne \u017ar\u00f3d\u0142o informacji o produkcie poza obrazami):\n";
    t += `${extra}\n\n`;
  }

  const productText = extractedProductText?.trim();
  if (productText) {
    t +=
      "Wyci\u0105gni\u0119ta tre\u015b\u0107 strony produktu (u\u017cyj do identyfikacji producenta, modelu, cech \u2014 " +
      "przepisuj nazwy w\u0142asne dok\u0142adnie, litera po literze, bez zmian):\n";
    t += `${productText}\n\n`;
  }

  t += `Liczba przes\u0142anych zdj\u0119\u0107: ${imageCount}. Indeksy 1..${imageCount} odpowiadaj\u0105 kolejno\u015bci obraz\u00f3w w tej wiadomo\u015bci (pierwsze zdj\u0119cie = indeks 1).\n\n`;

  if (options?.generateProductDescription) {
    t += "GENEROWANIE OPISU PRODUKTU: W\u0141\u0104CZONE\n\n";
    t +=
      "Musisz zwr\u00f3ci\u0107 w JSON tak\u017ce pole proposedProductDescription \u2014 zgodnie z dodatkowymi zasadami w prompcie systemowym.\n\n";
    const refs = (options.referenceProductDescriptions ?? [])
      .map((s) => s.trim())
      .filter(Boolean);
    if (refs.length > 0) {
      t +=
        "Poni\u017cej przyk\u0142adowe opisy podobnych produkt\u00f3w (wz\u00f3r stylu i uk\u0142adu \u2014 nie kopiuj tre\u015bci dos\u0142ownie):\n\n";
      refs.forEach((block, i) => {
        t += `--- Przyk\u0142ad ${i + 1} ---\n${block}\n\n`;
      });
    }
  }

  if (options?.generateProductTitle) {
    t += "GENEROWANIE TYTU\u0141U PRODUKTU: W\u0141\u0104CZONE\n\n";
    t +=
      "Musisz zwr\u00f3ci\u0107 w JSON tak\u017ce pole proposedProductTitles (tablica 3\u20135 obiekt\u00f3w) \u2014 zgodnie z dodatkowymi zasadami w prompcie systemowym.\n\n";
  }

  t +=
    "Odpowiedz WY\u0141\u0104CZNIE poprawnym JSON (bez markdown), zgodnie ze struktur\u0105 opisan\u0105 w prompcie systemowym.";
  return t;
}
