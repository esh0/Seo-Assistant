# Plan działania SEO — damidomo.pl i luminadeco.pl
**Data:** 2026-04-15  
**Platformy:** PrestaShop (Smarty templates)

Zadania posortowane według priorytetu i szybkości wdrożenia. Zacznij od góry.

---

## PRIORYTET 1 — Krytyczne błędy (napraw w tym tygodniu)

### 1.1 Napraw `priceValidUntil` — luminadeco.pl
**Problem:** Data ważności ceny ustawiona na następny dzień (`2026-04-16`). Google widzi "wygasające" kafelki i ich nie wyświetla.  
**Gdzie:** Panel admina PrestaShop → moduł SEO / szablon produktu  
**Zmiana:** Ustaw `priceValidUntil` na `[rok]-12-31`, np. `2026-12-31`.  
**Efekt:** Natychmiastowe odblokowanie potencjalnych rich results (gdy będą spełnione pozostałe warunki).

---

### 1.2 Zbieraj opinie — oba sklepy
**Problem:** Brak `AggregateRating` = Google praktycznie nie pokazuje kafelków produktowych.  
**Działania:**
- Wyślij email do ostatnich 100-200 klientów z prośbą o opinię (możesz użyć darmowego modułu PrestaShop: `Customer Reviews` lub `Trustpilot integration`)
- Aktywuj zbieranie opinii przez Ceneo (luminadeco już linkuje do Ceneo — podłącz import opinii do sklepu)
- Ustaw automatyczny email z prośbą o opinię 7 dni po dostarczeniu zamówienia

**Cel minimalny:** 5-10 opinii na najlepiej sprzedających się produktach — to wystarczy do pokazania `AggregateRating`.

---

## PRIORYTET 2 — Tytuły produktów (wdrożenie: 2-4 tygodnie)

### 2.1 Rozbuduj tytuły produktów o przeznaczenie i parametry techniczne

**Schemat docelowy:**
```
[Styl] lampa wisząca [kolor/materiał] [MODEL] do [pomieszczenie], [gwint]
```

**Tabela transformacji — przykłady z Waszych sklepów:**

| Obecny tytuł | Poprawiony tytuł |
|---|---|
| Lampa wisząca loft mosiężna ATLANTA W1 | Lampa wisząca loft mosiężna ATLANTA W1 do salonu i jadalni, E27 |
| Lampa wisząca nowoczesna złota białe kule MARSIADA 25 | Lampa wisząca nowoczesna złota białe kule MARSIADA 25 do salonu, 3-punktowa, E27 |
| Lampa wisząca sufitowa żyrandol nowoczesna złoto FINO 4 LED | Żyrandol nowoczesny złoty 4-punktowy FINO LED do salonu i jadalni |
| Lampa wisząca nowoczesna czarna BOLT W4 | Lampa wisząca nowoczesna czarna 4-punktowa BOLT W4 do salonu, E27 |
| Nowoczesna lampa wisząca czarna tuba LINEO W1 | Nowoczesna lampa wisząca czarna tuba LINEO W1 do przedpokoju i kuchni, GU10 |
| Lampa wisząca loft mosiężna BROOKLYN W1 | Lampa wisząca loft mosiężna BROOKLYN W1 do salonu, E27 |
| Kinkiet lampa ścienna loft czarna RUBI W2 | Kinkiet loft czarny RUBI W2 do salonu i sypialni, E14 |

**Reguły:**
- Zawsze dodaj `do [pomieszczenie]` — minimum jedno, optymalnie dwa (`do salonu i jadalni`)
- Dodaj gwint (`E27`, `E14`, `GU10`, `G9`) gdy jest znany — znajdziesz go w parametrach produktu
- Dla lamp wielopunktowych dodaj `[liczba]-punktowa` lub `[liczba] kule`
- Dla lamp z wymiarem: dodaj `Ø[X]cm` lub `[X]cm`
- Dla lamp LED z określoną mocą: dodaj `[X]W` lub `LED` (wzorzec multilampy.pl)
- Nie przekraczaj 130 znaków łącznie

**Gdzie edytować w PrestaShop:** Katalog → Produkty → pole "Nazwa"

---

### 2.2 Tytuły według kategorii produktu

**Lampy wiszące kule:**
```
Lampa wisząca [styl] [kolor] [liczba] kule [MODEL] do [pomieszczenie], [gwint]
```
Przykład: `Lampa wisząca nowoczesna złota 3 kule FREDICA 15 do salonu i sypialni, E27`

**Żyrandole wielopunktowe:**
```
Żyrandol [styl] [kolor] [liczba]-punktowy [MODEL] do salonu, LED
```
Przykład: `Żyrandol nowoczesny złoty 8-punktowy FINO LED do salonu i jadalni`

**Kinkiety:**
```
Kinkiet [styl] [kolor] [MODEL] do [pomieszczenie/zastosowanie], [gwint]
```
Przykład: `Kinkiet loft czarny RUBI W2 do salonu i sypialni, E14`

**Lampy loft/industrialne:**
```
Lampa wisząca loft [materiał] [MODEL] do salonu i jadalni, [gwint]
```
Przykład: `Lampa wisząca loft mosiężna industrialna SANTINI W7 do salonu, E27`

**Plafony/lampy sufitowe:**
```
[Styl] plafon sufitowy [kolor] [MODEL] do [pomieszczenie], [gwint/moc LED]
```
Przykład: `Nowoczesny plafon sufitowy biały ORBO D30 do sypialni i przedpokoju, LED`

---

## PRIORYTET 3 — Schema markup JSON-LD (wdrożenie: 1-2 tygodnie)

### 3.1 Zamień Microdata na JSON-LD

**Opcja A — bez programisty (zalecana):**  
Zainstaluj moduł PrestaShop z Addons Marketplace:
- `SEO Expert` (ok. 60-100 EUR) — generuje JSON-LD automatycznie dla wszystkich produktów
- `Structured Data & Rich Snippets` by Presto-Changeo
- Po instalacji: sprawdź każdą kartę produktu przez [Google Rich Results Test](https://search.google.com/test/rich-results)

**Opcja B — z programistą (pełna kontrola):**  
Dodaj do pliku szablonu produktu (`product.tpl`) w sekcji `<head>`:

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "{$product.name|escape:'html':'UTF-8'}",
  "image": ["{$product.cover.large.url}"],
  "description": "{$product.description_short|strip_tags|escape:'html':'UTF-8'}",
  "sku": "{$product.reference}",
  "gtin": "{$product.ean13}",
  "brand": {
    "@type": "Brand",
    "name": "{$product.manufacturer_name}"
  },
  "offers": {
    "@type": "Offer",
    "url": "{$product.url}",
    "priceCurrency": "PLN",
    "price": "{$product.price_amount}",
    "availability": "https://schema.org/{if $product.availability == 'available'}InStock{else}OutOfStock{/if}",
    "priceValidUntil": "{$smarty.now|date_format:'%Y'}-12-31"
  }
  {if $product.reviews_count > 0}
  ,"aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "{$product.average_reviews}",
    "reviewCount": "{$product.reviews_count}"
  }
  {/if}
}
</script>
```

**Kluczowe elementy schematu:**
- `image` — bezwzględnie wymagane do kafelka z obrazkiem
- `gtin` — luminadeco już ma EAN w bazie ✅, sprawdź damidomo
- `priceValidUntil` — ustaw na koniec roku, nie na jutro
- `aggregateRating` — pojawi się automatycznie gdy zbierzesz opinie

### 3.2 Dodaj BreadcrumbList

Dodaj do każdej strony (kategoria i produkt):

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Sklep",
      "item": "https://damidomo.pl/"
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": "{$category.name}",
      "item": "{$category.url}"
    },
    {
      "@type": "ListItem",
      "position": 3,
      "name": "{$product.name}",
      "item": "{$product.url}"
    }
  ]
}
</script>
```

### 3.3 Walidacja po wdrożeniu

Sprawdź każdy typ strony:
- [ ] Strona główna → [Rich Results Test](https://search.google.com/test/rich-results)
- [ ] Strona kategorii → Rich Results Test
- [ ] Karta produktu → Rich Results Test
- [ ] Karta produktu z opiniami → Rich Results Test (sprawdź czy AggregateRating się pojawia)

---

## PRIORYTET 4 — Nowe kategorie SEO (wdrożenie: 2-4 tygodnie)

### 4.1 Kategorie stylistyczne — do dodania

Każda z tych kategorii to osobny landing page z własnym URL i opisem. Google indeksuje je jako dedykowane strony dla fraz.

| Kategoria | URL docelowy | Fraza docelowa | Konkurenci |
|---|---|---|---|
| Lampy boho | `/lampy-wiszace-boho/` | "lampa wisząca boho" | ardant ✅, multilampy ✅ |
| Lampy japandi | `/lampy-wiszace-japandi/` | "lampa japandi" | ardant ✅, lampyiswiatlo ✅ |
| Lampy skandynawskie | `/lampy-wiszace-skandynawskie/` | "lampa wisząca skandynawska" | ardant ✅, multilampy ✅ |
| Lampy glamour | `/lampy-wiszace-glamour/` | "lampa glamour złota" | ardant ✅, multilampy ✅ |
| Lampy Hampton | `/lampy-styl-hampton/` | "lampy styl hampton" | ardant ✅, multilampy ✅ |
| Lampy Art Deco | `/lampy-art-deco/` | "lampa art deco" | ardant ✅, lampyiswiatlo ✅ |

**Jak to zrobić w PrestaShop:** Katalog → Kategorie → Nowa kategoria, przypisz produkty z odpowiednim stylem, dodaj opis 150-250 słów z frazą kluczową.

### 4.2 Kategorie po pomieszczeniach — do uzupełnienia

damidomo ma już część, luminadeco nie ma. Uzupełnij:

| Kategoria | damidomo | luminadeco | Priorytet |
|---|:---:|:---:|---|
| Lampy do jadalni | ❌ brak | ❌ brak | 🔴 wysoki |
| Lampy nad stół | ❌ brak | ❌ brak | 🔴 wysoki |
| Lampy do kuchni | ✅ jest | ❌ brak | 🟡 średni |
| Lampy do salonu | ✅ jest | ❌ brak | 🟡 średni |
| Lampy do sypialni | ✅ jest | ❌ brak | 🟡 średni |
| Lampy do łazienki IP44 | ❌ brak | ❌ brak | 🟡 średni |
| Lampy do przedpokoju | ❌ brak | ❌ brak | 🟢 niski |

### 4.3 Opisy kategorii — do napisania

Każda strona kategorii powinna mieć 150-250 słów tekstu. Zawierać:
- Frazę kluczową w pierwszym zdaniu
- Kilka wariantów frazy (np. "lampy wiszące do jadalni", "oświetlenie jadalni", "żyrandol nad stół")
- Wskazówkę zakupową (jaką lampę wybrać do tego pomieszczenia)
- NIE pisać AI-brzmiącego tekstu — Google go wykrywa

### 4.4 Nisza: inteligentne oświetlenie — do rozważenia

**Obserwacja:** lampyiswiatlo.pl jako jedyny duży gracz ma dedykowaną sekcję Smart lighting (WiFi, Zigbee). Jeśli macie produkty z funkcją Smart/WiFi/Bluetooth — warto je zebrać w osobną kategorię.

| Kategoria | URL docelowy | Fraza docelowa |
|---|---|---|
| Inteligentne lampy WiFi | `/lampy-smart-wifi/` | "lampa wisząca wifi" |
| Lampy Zigbee | `/lampy-zigbee/` | "lampa zigbee" |
| Lampy z ściemniaczem | `/lampy-ze-sciemniaczem/` | "lampa wisząca ze ściemniaczem" |

---

## PRIORYTET 5 — Długoterminowe (1-3 miesiące)

### 5.1 Wyczyść URLe kategorii z numerów ID

**Problem:** `/17-lampy-wiszace` → powinno być `/lampy-wiszace`  
**Ryzyko:** wymaga przekierowań 301 — zrób tylko po konsultacji z programistą  
**Kolejność:** najpierw zrób backup, potem zmień URLe, potem dodaj przekierowania 301 ze starych na nowe

### 5.2 Tagi alt zdjęć produktów

Zdjęcia na damidomo.pl mają już rozbudowane opisy alt (widoczne w kodzie), np.:
```
"lampa natynkowa spot TUBA złota FLOR W1 nowoczesna oprawa sufitowa z eleganckim wykończeniem"
```
To dobra praktyka — kontynuuj przy nowych produktach. Wzorzec:
```
[typ] [kolor] [MODEL] [zastosowanie/cecha wyróżniająca]
```

### 5.3 Google Search Console — monitorowanie

- Podłącz oba sklepy do Search Console jeśli jeszcze nie są
- Po wdrożeniu JSON-LD: sprawdź raport "Ulepszenia" → "Produkty"
- Monitoruj błędy walidacji schematu w zakładce "Ulepszone wyniki wyszukiwania"
- Po zebraniu opinii: sprawdź czy kafelki produktowe zaczynają się pojawiać (może minąć 2-4 tygodnie od walidacji)

---

## Podsumowanie — kolejność działań

```
Tydzień 1:
  ✅ Napraw priceValidUntil (luminadeco) — 15 minut pracy
  ✅ Uruchom zbieranie opinii — email do klientów + automat po dostawie

Tydzień 2-3:
  ✅ Zainstaluj moduł JSON-LD lub wdróż szablon
  ✅ Walidacja przez Rich Results Test
  ✅ Zacznij aktualizację tytułów produktów (zacznij od bestselerów)

Tydzień 4-6:
  ✅ Dokończ aktualizację tytułów — wszystkie produkty
  ✅ Dodaj kategorie stylistyczne (boho, japandi, skandynawskie)
  ✅ Uzupełnij brakujące kategorie po pomieszczeniach

Miesiąc 2-3:
  ✅ Napisz opisy kategorii
  ✅ Wyczyść URLe z ID (po konsultacji z programistą)
  ✅ Monitoruj efekty w Search Console
```

---

## Narzędzia do weryfikacji

| Narzędzie | Cel | Link |
|---|---|---|
| Google Rich Results Test | Sprawdź schema markup | https://search.google.com/test/rich-results |
| Schema Markup Validator | Walidacja JSON-LD | https://validator.schema.org |
| Google Search Console | Monitorowanie błędów i efektów | https://search.google.com/search-console |
| PageSpeed Insights | Szybkość ładowania | https://pagespeed.web.dev |
