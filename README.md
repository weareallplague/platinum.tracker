# 🏆 Platracker — tracker trofeów PS5

Prywatna aplikacja (PWA) do śledzenia drogi do platyny: lista trofeów z poradnikami, checklisty kroków, ogólny postęp, synchronizacja między iPhone'em i iPadem.

## Uruchomienie (jednorazowo)

### 1. GitHub Pages (hosting aplikacji)
1. Wejdź w repozytorium → **Settings → Pages**.
2. *Source*: **Deploy from a branch**, *Branch*: `main`, folder `/ (root)` → **Save**.
3. Po ~1 minucie aplikacja będzie pod adresem `https://<twoj-login>.github.io/<nazwa-repo>/`.

### 2. Instalacja na iPhonie / iPadzie
1. Otwórz ten adres w **Safari**.
2. Przycisk **Udostępnij** → **Do ekranu początkowego** → **Dodaj**.
3. Uruchamiaj z ikony — działa pełnoekranowo, jak natywna aplikacja, także offline.

### 3. Synchronizacja przez Google (żeby iPhone i iPad widziały to samo)
1. Utwórz nowy **Arkusz Google** (np. „Platyna — postęp”).
2. W arkuszu: **Rozszerzenia → Apps Script**.
3. Usuń zawartość pliku `Kod.gs`/`Code.gs` i wklej całość z [`apps-script/Code.gs`](apps-script/Code.gs).
4. W linijce `const TOKEN = '...'` wpisz własny, długi, losowy token (np. 30+ znaków) → **Zapisz**.
5. **Wdróż → Nowe wdrożenie** → typ **Aplikacja internetowa**:
   - *Wykonuj jako*: **Ja**
   - *Kto ma dostęp*: **Każdy**
   - **Wdróż** → zaakceptuj uprawnienia (Google ostrzeże, że aplikacja nie jest zweryfikowana — to Twój własny skrypt: *Zaawansowane → Przejdź do…*).
6. Skopiuj **URL aplikacji internetowej** (kończy się na `/exec`).
7. W aplikacji Platracker: ⚙️ **Ustawienia** → wklej URL i token → **Zapisz i synchronizuj**. Zrób to na każdym urządzeniu.

> Token chroni Twój postęp — bez niego nikt nie odczyta ani nie zmieni danych, nawet znając URL.
> Zmiana kodu skryptu wymaga **nowej wersji wdrożenia** (Wdróż → Zarządzaj wdrożeniami → edytuj → Nowa wersja).

## Jak to działa
- Postęp zapisuje się natychmiast lokalnie (działa offline), a w tle synchronizuje z arkuszem.
- Przy konflikcie wygrywa nowsza zmiana — osobno dla każdego trofeum i każdego kroku.
- Kopię zapasową możesz w każdej chwili wyeksportować w Ustawieniach.

## Dodawanie gier
Każda gra to plik `data/games/<id>.json` + wpis w `data/games.json`. Gry dodaje Claude na życzenie.

Format trofeum (skrót):
```json
{
  "id": "top-fun", "name": "Najlepsza zabawa", "nameEn": "Top Fun",
  "grade": "bronze", "cat": "activity", "hidden": false, "missable": false, "verify": false,
  "icon": "https://…/ikona.png",
  "desc": "Opis…",
  "need": 5,
  "guide": ["akapit", {"h": "nagłówek"}, {"tip": "wskazówka"}, {"warn": "ostrzeżenie"}],
  "steps": [
    {"id": "a", "t": "Krok", "d": "szczegóły", "g": "grupa"},
    {"id": "b", "t": "Licznik", "n": 250},
    {"id": "c", "t": "Wymaganie wstępne", "x": true},
    {"id": "d", "t": "Opcjonalne (nie liczy się do postępu)", "o": true}
  ],
  "doneBy": ["b"]
}
```
- `grade`: `platinum` / `gold` / `silver` / `bronze`
- `cat`: `story`, `side`, `activity`, `collect`, `crime`, `misc`
- `need`: ile kroków (nie-wymagań) wystarczy do trofeum (np. 5 z 8 skarbców)
- `n`: krok z licznikiem (+/−, dotknij liczby, by wpisać wartość)
- `doneBy`: trofeum zalicza się, gdy te kroki są zrobione
- Gra: `cover` (np. `covers/<id>.jpg`) i `icon` przy trofeach (np. `icons/<id>/N.png`) są opcjonalne — bez nich aplikacja rysuje własne grafiki. Ikony rang PSN leżą w `icons/grades/`.
