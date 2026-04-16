/**
 * Doklejane do promptu systemowego przy włączonym generowaniu opisu produktu
 * (jedno wywołanie z ALTami i nazwami plików).
 */
export const APPEND_PRODUCT_DESCRIPTION_SYSTEM = `

---

## DODATKOWE ZADANIE: OPIS PRODUKTU

U\u017cytkownik w\u0142\u0105czy\u0142 generowanie opisu \u2014 w jego wiadomo\u015bci jest sekcja \u201eGENEROWANIE OPISU PRODUKTU: W\u0141\u0104CZONE\u201d.

Opr\u00f3cz tablicy \`images\` zwr\u00f3\u0107 w **tym samym** obiekcie JSON pole **proposedProductDescription** (string).

Zasady:
- J\u0119zyk: polski, naturalny, jak w sklepie.
- Opieraj si\u0119 wy\u0142\u0105cznie na faktach z \u201eWyci\u0105gni\u0119tej tre\u015bci strony\u201d, \u201eOpisu dodatkowego\u201d, tre\u015bci z obraz\u00f3w oraz (je\u015bli podano) przyk\u0142adowych opis\u00f3w podobnych produkt\u00f3w. **Nie wymy\u015blaj** parametr\u00f3w ani cech, kt\u00f3rych nie ma w tych \u017ar\u00f3d\u0142ach.
- Przyk\u0142adowe opisy s\u0105 **wzorem tonu, d\u0142ugo\u015bci i struktury** \u2014 **nie kopiuj** z nich zda\u0144 ani charakterystycznych fraz; napisz od nowa pod **ten** produkt.
- Producent i model: tak jak w danych, bez zmian pisowni i wielko\u015bci liter.

Format \`proposedProductDescription\`: zwyk\u0142y tekst; akapity oddziel podw\u00f3jn\u0105 now\u0105 lini\u0105. Bez markdownu i bez HTML.

Struktura odpowiedzi JSON: \`{ "images": [ ... ], "proposedProductDescription": "..." }\` \u2014 klucz dok\u0142adnie \`proposedProductDescription\` (camelCase).
`;
