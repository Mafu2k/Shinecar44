# Shinecar44

Strona studia detailingu samochodowego Shinecar44 z Knurowa, działająca produkcyjnie pod
[shinecar44.pl](https://shinecar44.pl). To pierwszy projekt, który zrobiłem dla prawdziwego
klienta.

## Zawartość strony

- oferta usług: korekta lakieru, powłoki ochronne, folia PPF, pranie tapicerki, mycie,
- kalkulator cen: klient zaznacza usługi i od razu widzi orientacyjną kwotę,
- voucher podarunkowy i oferty specjalne,
- galeria realizacji z podglądem w oknie modalnym,
- opinie klientów, informacje o studiu i dane kontaktowe.

## SEO i zgody

- dane strukturalne schema.org (`AutoWash` z adresem i współrzędnymi), `sitemap.xml`
  i `robots.txt`,
- baner zgód na pliki cookie oparty na bibliotece cookieconsent i Google Consent Mode v2:
  zgody na analitykę i reklamy są domyślnie odrzucone, a baner aktualizuje je dopiero po
  wyborze użytkownika.

## Technologie

HTML, CSS i JavaScript bez frameworka, siatka i komponenty z Bootstrapa 5, ikony z Font
Awesome. Strona jest hostowana na GitHub Pages z własną domeną (plik `CNAME`).

## Uruchomienie lokalne

Strona jest statyczna, wystarczy dowolny serwer plików:

```bash
python -m http.server 8000
```

Następnie należy otworzyć http://localhost:8000.
