**Codibly IT Academy** 

2026 





<!-- Start of picture text -->
codibly | spyrosott<br><!-- End of picture text -->



# Zadanie rekrutacyjne 

## Wstęp 

Przeczytaj dokładnie całe zadanie przed przystąpieniem do pracy. Zadbaj o czytelność rozwiązania. Wyobraź sobie, że projekt po Tobie przejmie inny programista. 

Aby zadanie zostało zaliczone, musisz zrealizować część frontendową, backendową i bazodanową oraz wdrożyć aplikację. Technologie, architekturę i szczegóły implementacji wybierasz sam w ramach wymagań technicznych. Oceniamy też Twoje decyzje, więc krótko opisz w README, dlaczego podjąłeś te, które uznajesz za istotne. 

**Możesz dodać coś od siebie.** Pomysły wykraczające poza wymagania, które poprawiają użyteczność, wygląd lub jakość aplikacji, są punktowane. Kreatywność się liczy. Na końcu znajdziesz przykłady, ale nie musisz się do nich ograniczać. 

## Wymagania techniczne 

- **Frontend:** TypeScript i framework React, Angular lub Vue. Frontend powinien być osobną aplikacją. 

- **Backend:** Node.js, Spring Boot lub .NET. Backend powinien być osobną aplikacją. 

- **Baza danych:** relacyjna, hostowana w chmurze (np. Neon lub Supabase, oba mają plany darmowe). 

- **Repozytorium:** dwa repozytoria (BE i FE) albo jedno monorepo z wyraźnie rozdzielonymi aplikacjami. 

## Opis 

Stwórz aplikację webową dla użytkownika samochodu elektrycznego, która pozwala: 

1. sprawdzić, jak "zielony" jest miks energetyczny Wielkiej Brytanii w najbliższych dniach, 



2. znaleźć najlepszy moment na ładowanie auta, 

3. zarezerwować wybraną ładowarkę na wybrany termin i zarządzać rezerwacjami. 

Codibly S.A. ul. Zabłocie 43a www.codibly.com 30-701 Kraków, Poland 

1 

**Codibly IT Academy** 2026 





<!-- Start of picture text -->
codibly | Spyrosott<br><!-- End of picture text -->



Dane o miksie energetycznym pochodzą z publicznego API: <u>https://carbonintensity.github.io/api-definitions/?shell#get-generation-from-to</u> 

Dane są dostępne w interwałach półgodzinnych. Należy to uwzględnić w obliczeniach. Przykładowo, dla 3 godzin potrzebnych jest 6 interwałów. Za czystą energię uznajemy: **biomass, nuclear, hydro, wind, solar** . Udział czystej energii to suma udziałów tych źródeł w całym miksie. 

## Backend 

Aplikacja musi udostępniać funkcje opisane poniżej. Kształt API (ścieżki, formaty, kody odpowiedzi) projektujesz samodzielnie. 

## 1. Miks energetyczny 

- Dla każdego z trzech dni (dziś, jutro, pojutrze) zwraca średni udział każdego źródła energii oraz łączny udział czystej energii. 

## 2. Najlepsze okno ładowania 

- Użytkownik podaje czas ładowania w pełnych godzinach, od **1 do 6** . 

- Aplikacja wskazuje najczystszy termin ładowania na podstawie danych prognozowanych dla **dwóch kolejnych dni** . 

- Okno może zaczynać się jednego dnia i kończyć następnego. 

- W wyniku podaj datę i godzinę rozpoczęcia, datę i godzinę zakończenia oraz średni udział czystej energii w tym oknie. 

## 3. Rezerwacje ładowarki 

- System powinien obsługiwać więcej niż jedną ładowarkę. Przygotuj przykładowe dane (minimum 3 ładowarki, np. z nazwą lub oznaczeniem i lokalizacją) i zapisz je w bazie danych, np. skryptem inicjalizującym. Listę ładowarek można pobrać z API. 

- Użytkownik rezerwuje **konkretną ładowarkę** na wybrany termin, może obejrzeć swoje rezerwacje i je anulować. 



Codibly S.A. ul. Zabłocie 43a www.codibly.com 30-701 Kraków, Poland 

2 

**Codibly IT Academy** 

2026 





<!-- Start of picture text -->
codibly | spyrosott<br><!-- End of picture text -->



- Rezerwacja nie może zaczynać się w przeszłości i trwa od 1 do 6 pełnych godzin. Termin wybiera użytkownik — nie musi pokrywać się z najczystszym oknem ładowania. 

- Terminy rezerwacji tej samej ładowarki nie mogą się nakładać. Różne ładowarki mogą być zarezerwowane w tym samym czasie. 

- Rezerwacje są trwale zapisywane w bazie danych. 

Frontend 

Interfejs powinien umożliwiać: 

1. Analizę miksu energetycznego 

   - Pokaż dane dla trzech dni tak, żeby użytkownik mógł szybko zrozumieć, jak wygląda miks i który dzień jest najczystszy. Wybór formy wizualizacji należy do Ciebie. 

2. Znalezienie najlepszego okna ładowania 

   - Użytkownik podaje czas ładowania (1–6 h) i dostaje czytelny wynik z początkiem, końcem i udziałem czystej energii. 

3. Zarządzanie rezerwacjami 

   - Wybór ładowarki i utworzenie rezerwacji. 

   - Podgląd listy rezerwacji z możliwością anulowania. 

   - Widok kalendarza pokazujący zarezerwowane terminy. 

   - Zrozumiałe komunikaty, gdy coś pójdzie nie tak (np. termin wybranej ładowarki jest zajęty). 

## Testy 



Aplikacja powinna być pokryta testami części backendowej i frontendowej. Zdecyduj, co jest najważniejsze do przetestowania, i uzasadnij to w README. 

Codibly S.A. ul. Zabłocie 43a www.codibly.com 30-701 Kraków, Poland 

3 

**Codibly IT Academy** 

2026 





<!-- Start of picture text -->
codibly | spyrosott<br><!-- End of picture text -->



## Dodatki 

Poza wymaganiami możesz zaimplementować własne usprawnienia. Oceniamy ich użyteczność, jakość wykonania i oryginalność. 

Poniżej kilka pomysłów. Możesz wziąć któryś z nich albo wymyślić coś własnego: 

- Tryb jasny i ciemny 

- Layout, który dobrze wygląda na różnych szerokościach ekranu 

- Aplikacja po polsku i po angielsku 

- Eksport rezerwacji do kalendarza albo do CSV 

- Własne wykresy albo zestawienia (np. porównanie dni albo jak zmienia się udział czystej energii) 

## Wdrożenie 

Aplikacja musi być dostępna online. Wybór platformy należy do Ciebie (np. Render, Netlify, Vercel, Fly.io). Bazę hostujesz w chmurze, np. w Neon lub Supabase. 

Czego od ciebie oczekujemy 

1. Link do repozytorium (lub repozytoriów) z kodem. 

2. Dostęp do wdrożonej aplikacji. 

3. README z krótkim opisem uruchomienia lokalnie, najważniejszych decyzji projektowych oraz wymienionymi dodatkami od siebie. 

FAQ 

## **Co, jeśli zewnętrzne API jest niedostępne albo zwraca mniej danych niż w opisie zadania?** 

Chwilowa niedostępność API nie wpływa negatywnie na ocenę. Aplikacja powinna sensownie obsłużyć sytuację, w której API nie zwróci wszystkich oczekiwanych przedziałów (np. niepełny dzień albo brak części slotów). 



## **Czy mogę użyć innych technologii niż te z wymagań?** 

Codibly S.A. ul. Zabłocie 43a www.codibly.com 30-701 Kraków, Poland 

4 

**Codibly IT Academy** 2026 





<!-- Start of picture text -->
codibly | spyrosott<br><!-- End of picture text -->



Nie. 

## **Czy mogę dostać więcej czasu na oddanie?** 

Napisz do osób odpowiedzialnych za rekrutację — one ocenią, czy w Twoim przypadku da się przedłużyć termin. 

## **Czy mogę poprawiać projekt po oddaniu?** 

Możesz dalej pracować nad kodem, ale oceniamy stan repozytorium i wdrożenia z momentu oddania. 

## **Good luck and have fun!** 



Codibly S.A. www.codibly.com 

ul. Zabłocie 43a 30-701 Kraków, Poland 

5 

