/**
 * Doklejane do promptu systemowego przy włączonym generowaniu tytułów produktu
 * (jedno wywołanie z ALTami i nazwami plików).
 */
export const APPEND_PRODUCT_TITLE_SYSTEM = `

---

## DODATKOWE ZADANIE: TYTUŁY PRODUKTU

Użytkownik włączył generowanie tytułów — w jego wiadomości jest sekcja „GENEROWANIE TYTUŁU PRODUKTU: WŁĄCZONE".

Oprócz tablicy \`images\` zwróć w **tym samym** obiekcie JSON pole **proposedProductTitles** — tablicę 3–5 obiektów \`{ "title": "..." }\`.

### ŹRÓDŁA DANYCH — czytaj tak samo jak przy ALTach

Przed napisaniem tytułów odczytaj z „Wyciągniętej treści strony produktu" i „Opisu dodatkowego":
- typ lampy (wisząca / kinkiet / plafon / żyrandol / sufitowa)
- producent i model — przepisuj dokładnie, litera po literze, bez zmian
- kolor i materiał (chromowana, złota, mosiężna, czarna, biała, szklana, stalowa itd.)
- styl (nowoczesna, loft, industrialna, retro, glamour, boho, japandi, Art Deco itd.)
- liczba źródeł światła / punktów (1, 3, 5, 8, 16 itd.)
- wymiary (Ø45cm, 50cm, D48 itd.)
- typ gwintu lub technologia (E27, E14, GU10, G9, G4, LED itd.)
- kontekst z aranżacyjnych zdjęć (nad stołem w jadalni, w salonie, w sypialni itd.)

Jeśli dana cecha nie jest podana w źródłach — pomij ją. Nie wymyślaj.

### ZASADY UNIKALNOŚCI — obowiązkowe

- Żaden tytuł nie może zaczynać się tak samo jak inny
- Każdy tytuł musi mieć inną strukturę zdania
- Rotuj co stoi na początku: typ lampy / kolor / styl / liczba punktów / model / przeznaczenie
- Rotuj pozycję modelu: raz na początku, raz w środku, raz na końcu
- NIE pisz „Nowoczesna" w każdym tytule — to tylko jeden z możliwych przymiotników stylu

### SYNONIMY — używaj naprzemiennie

Typ lampy: \`lampa wisząca\` / \`żyrandol\` / \`lampa sufitowa\` / \`zwis sufitowy\`
Styl: \`nowoczesna\` / \`współczesna\` / \`designerska\` / \`elegancka\` / \`minimalistyczna\`
Przeznaczenie: \`do salonu\` / \`do jadalni\` / \`do kuchni\` / \`nad stół\` / \`do sypialni\`
(wybieraj na podstawie danych i zdjęć — nie wstawiaj losowo)

### WZORCE STRUKTURY — stosuj różne, po jednym na tytuł

Wzorzec A: \`[Styl] [typ] [kolor/materiał] [MODEL] do [pomieszczenie], [gwint]\`
Wzorzec B: \`[Kolor/materiał] [typ] [MODEL] [liczba]-punktowa do [pomieszczenie]\`
Wzorzec C: \`[Liczba]-punktowy żyrandol [kolor] [MODEL] do [pomieszczenie], [gwint]\`
Wzorzec D: \`[MODEL] — [typ] [styl] [kolor] do [pomieszczenie]\`
Wzorzec E: \`[Typ] [MODEL]: [kolor], [styl], do [pomieszczenie], [gwint]\`

Nie każdy element wzorca musi być użyty — pomijaj to czego nie ma w danych.

### ZASADY OGÓLNE

- Język: polski, naturalny, jak w sklepie internetowym.
- Każdy tytuł max 130 znaków.
- Opieraj się wyłącznie na faktach ze źródeł. **Nie wymyślaj** cech, które nie są podane.
- Producent i model: przepisuj dokładnie, litera po literze, bez zmian pisowni i wielkości liter.
- Nie kopiuj istniejącego tytułu ze strony — zaproponuj ulepszony wg schematu.
- Pomieszczenie w każdym tytule: min. 1, optymalnie 2. Dobieraj na podstawie zdjęć i opisu.
- Gwint / technologia: dopisz gdy znana z danych.

### PRZYKŁADY różnorodnych tytułów dla tego samego produktu

Produkt: FINO 8 LED, złoto szczotkowane, 8 kul, E27, nowoczesna:
\`\`\`
1. Nowoczesna lampa wisząca złoto szczotkowane 8 kul FINO LED do salonu i jadalni, E27
2. Złoty żyrandol 8-punktowy FINO LED do salonu — szczotkowane złoto
3. FINO W8 LED — wisząca 8 kul złota do jadalni i salonu, E27
4. 8-punktowy zwis sufitowy złoty FINO LED do salonu, E27
5. Designerska lampa wisząca kule FINO LED złoto do salonu i jadalni
\`\`\`

### FORMAT WYJŚCIA

Klucz dokładnie \`proposedProductTitles\` (camelCase). Tablica 3–5 obiektów:
\`{ "images": [...], "proposedProductTitles": [{ "title": "..." }, { "title": "..." }, ...] }\`

Gdy włączono też generowanie opisu: oba pola muszą być obecne:
\`{ "images": [...], "proposedProductDescription": "...", "proposedProductTitles": [...] }\`
`;
