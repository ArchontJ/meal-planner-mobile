# Meal Planner Mobile – przegląd funkcji i kandydaci na dalszy rozwój

Stan na 2026-11-28. Telefon: wersja 1.2.0 (`app.json`, `versionCode` 14, tag `v1.2.0`, commit `f011522`).
Desktop: 1.3.2 (`git log` w `../MealPlanner New`, commit `00d3620`). Analiza oparta na kodzie w `src/`,
`modules/recipe-reader/`, `scripts/sync-shared.mjs`, dokumentach desktopu (`docs/PLAN.md`,
`docs/FEATURE_IDEAS.md`, `docs/MOBILE_COMPANION_UPDATE.md`, `docs/MOBILE_RECIPE_FROM_PHOTO.md`),
migracjach `supabase/migrations/` (16 plików) i dokumentacji Expo SDK 57.

Ścieżki bez prefiksu dotyczą repo telefonu; ścieżki desktopu mają prefiks `desktop:`
(= `E:\ProgrammingProjects\MealPlanner New`). `npm run check:shared` w dniu analizy: „Shared files are up to date.”

---

## 1. Co jest dziś na telefonie

### 1.1 Nawigacja, logowanie, offline

| Funkcja | Gdzie w kodzie |
|---|---|
| 3 zakładki Plan / Przepisy / Zakupy (Material 3 `BottomNavigation.Bar`), skaner w nagłówku Zakupów | `src/app/(tabs)/_layout.tsx` |
| Chronione trasy: zalogowany widzi aplikację, niezalogowany tylko `sign-in` | `src/app/_layout.tsx` (`Stack.Protected`) |
| Logowanie Google przez `@react-native-google-signin` + `supabase.auth.signInWithIdToken` | `src/lib/auth.ts`, `src/features/auth/SignInScreen.tsx` |
| Cache zapytań zapisywany na telefonie (7 dni, `buster` = wersja aplikacji) | `src/lib/queryClient.ts` (`OFFLINE_MAX_AGE`), `src/app/_layout.tsx` (`PersistQueryClientProvider`) |
| Prefetch na start / powrót sieci / powrót do aplikacji (co ≥ 10 min): 2 tygodnie planu, posiłki, profil, kategorie, produkty, wszystkie własne przepisy ze składnikami, zapisane Inspiracje | `src/features/offline/useOfflinePrefetch.ts` |
| Baner „offline” pod nagłówkiem | `src/components/OfflineBanner.tsx` |
| Odświeżanie przy powrocie na ekran (`staleTime` 15 s) | `src/lib/useRefreshOnFocus.ts`, `src/lib/queryClient.ts` |

Brak zapisu offline (kolejki mutacji) – jedyne zapisy (zakładki, produkty, zapis przepisu) wymagają sieci
(`src/features/recipes/api.ts` `useToggleSavedSharedRecipe`, `src/features/recipeImport/api.ts`).

### 1.2 Plan (tylko odczyt)

| Funkcja | Gdzie |
|---|---|
| Jeden dzień, otwiera się na dziś; tytuł Dziś / Jutro / Wczoraj / dzień tygodnia; przycisk „Dziś” | `src/app/(tabs)/index.tsx` |
| Przesuwanie palcem ±1 dzień, pasek tygodnia (Pn–Nd, **bez kcal**) | `src/app/(tabs)/index.tsx` (`Gesture.Pan`), `src/features/plan/WeekStrip.tsx` |
| Cele dnia: donut makro, kcal / białko / tłuszcz %, status ikona + słowo | `src/features/plan/DayGoals.tsx`, `src/features/plan/StatusBadge.tsx`, `src/lib/goals.ts` (wspólny) |
| Karty posiłków; ukryte sloty widoczne tylko z jedzeniem | `src/features/plan/MealCard.tsx`, `src/app/(tabs)/index.tsx` |
| Zapytanie jak na desktopie (ten sam `MEAL_SELECT`, `toPlanMeal` ze wspólnego `model.ts`) | `src/features/plan/api.ts` |

Brak: dodawania/edycji/przenoszenia, notatek posiłku (`meals.note` – nieużywane także na desktopie,
`desktop:docs/FEATURE_IDEAS.md` luka 7), przeglądu tygodnia.

### 1.3 Widok gotowania

| Funkcja | Gdzie |
|---|---|
| Z planu: przepisy w zaplanowanych porcjach + dodatkowe produkty | `src/app/meal/[id].tsx` |
| Z przepisu (własny lub z Inspiracji), start od 1 porcji | `src/app/cook/[id].tsx` |
| Zakładki Składniki / Przygotowanie, pasek makro, stepper porcji (co ½, do 20, zmienia tylko widok), „Podawać z”, instrukcje w Markdown | `src/features/cooking/CookingView.tsx`, `src/components/MarkdownText.tsx` |
| Linie „Do uzupełnienia” z ostrzeżeniem o makrach | `src/features/cooking/CookingView.tsx` (`PendingLines`) |
| Ekran nie gaśnie (`useKeepAwake`, przełącznik w ustawieniach) | `src/features/cooking/CookingView.tsx` (`KeepAwake`), `src/lib/preferences.ts` |
| Bez checkboxów przy składnikach (decyzja) | `CookingView.tsx` (`IngredientRow`), AGENTS.md |

Brak: timerów, trybu „krok po kroku”, czytania na głos.

### 1.4 Przepisy

| Funkcja | Gdzie |
|---|---|
| Moje / Inspiracje, wyszukiwanie, chipy posiłków, sortowanie i tagi w arkuszu filtrów | `src/app/(tabs)/recipes.tsx`, `src/features/recipes/FilterSheet.tsx`, `src/features/recipes/filter.ts` (wspólny) |
| Zakładki Inspiracji („Zapisane” na górze), optymistyczny przełącznik | `src/features/recipes/api.ts` (`useToggleSavedSharedRecipe`), `splitSaved` w `filter.ts` |
| Podgląd przepisu (posiłki, źródło, tagi, makra porcji, składniki, badge „zarchiwizowany” / „prywatny autora”, „Do uzupełnienia”) → „Gotuj” | `src/app/recipe/[id].tsx`, `src/app/shared/[id].tsx`, `src/features/recipes/RecipePreview.tsx` |
| Liczba „Do uzupełnienia” na karcie | `src/features/recipes/RecipeCard.tsx` (`pendingCount`) |
| Ikona „Przepis ze zdjęcia” | `src/app/(tabs)/recipes.tsx` (`camera-plus-outline`) |

Brak: edytora przepisu, kropki „ostatnio w planie”, filtra „Do uzupełnienia”, kopiowania z Inspiracji
(odrzucone świadomie – pamięć `ui-decisions`).

### 1.5 Zakupy (lokalnie na telefonie)

| Funkcja | Gdzie |
|---|---|
| Listy per użytkownik w `expo-sqlite/localStorage` (zustand `persist`) | `src/features/shopping/store.ts` |
| Ekran list: aktywna na górze, postęp | `src/app/(tabs)/shopping.tsx` |
| Nowa lista / „Zmień posiłki”: presety (3 dni, 7 dni, ten / następny tydzień), zakres ≤ 31 dni, liczba osób (domyślnie `household_size`), odznaczanie posiłków | `src/app/shopping/new.tsx` |
| Agregacja wg zasad desktopu, kolejność kategorii sklepu | `src/features/shopping/aggregate.ts` (wspólny), `src/features/products/categoryOrder.ts` (wspólny), `src/features/shopping/api.ts` |
| Lista w sklepie: grupy kategorii, kupione zwinięte na dole, pasek postępu, ostrzeżenie „lista nieaktualna” + odśwież, ostrzeżenie o „Do uzupełnienia”, usuwanie z potwierdzeniem | `src/app/shopping/[id].tsx`, `src/features/shopping/PendingWarning.tsx`, `src/features/shopping/helpers.ts` |
| Udostępnianie: format Google Keep i pełny tekst (`Share.share` z React Native) | `src/app/shopping/[id].tsx` (`googleKeepText`, `shoppingListText`) |

Brak: ręcznych pozycji, korekty ilości, ukrycia wiersza (to samo na desktopie – `desktop:docs/FEATURE_IDEAS.md` luka 11).

### 1.6 Skaner kodów (v1.1.0)

| Funkcja | Gdzie |
|---|---|
| `expo-camera` `CameraView`, latarka, wibracja, walidacja EAN, ignorowanie powtórzeń 3 s | `src/app/scan.tsx`, `src/features/products/ScanResultSheet.tsx`, `supabase/functions/_shared/ean.ts` (wspólny) |
| Wyszukiwanie: moje produkty → katalog → podgląd Open Food Facts przez Edge Function; „Dodaj do produktów” / import z wymaganą kategorią systemową | `src/features/products/scanLookup.ts`, `src/features/products/api.ts` (`offPreview`, `importFromOff`, `addToMyProducts`) |

### 1.7 Przepis ze zdjęcia (v1.2.0)

| Funkcja | Gdzie |
|---|---|
| Zdjęcia z aparatu lub galerii (wiele), nic nie jest zapisywane | `src/app/recipe-photo.tsx` (`launchCameraAsync`, `launchImageLibraryAsync` z `allowsMultipleSelection`) |
| Natywny moduł: ML Kit OCR (`recognizeBlocks`) + Gemini Nano (`modelStatus`, `downloadModel`, `generate`) | `modules/recipe-reader/index.ts`, `modules/recipe-reader/android/src/main/java/expo/modules/recipereader/RecipeReaderModule.kt` |
| Kolejność bloków OCR (XY-cut), poprawki typowych pomyłek, kilka krótkich pytań do modelu | `src/features/recipeImport/layout.ts`, `reader.ts`, `read.ts` |
| Przegląd: dopasowanie produktów (moje → katalog), nowy prywatny produkt, edycja kroków, ostrzeżenie przed porzuceniem, zapis przez RPC `save_recipe` | `src/features/recipeImport/ReviewForm.tsx`, `IngredientSheet.tsx`, `NewProductSheet.tsx`, `draft.ts`, `api.ts`; reguły importu wspólne `src/features/recipes/import/*` |

### 1.8 Profil i ustawienia

| Funkcja | Gdzie |
|---|---|
| Awatar, nazwa, e-mail; język i motyw zapisywane w profilu (wspólne z desktopem) | `src/app/settings.tsx`, `src/features/profile/api.ts` (`useUpdateProfile`), `ProfilePreferencesSync.tsx` |
| Kolory z tapety (Android 12+), ekran nie gaśnie – tylko telefon | `src/app/settings.tsx`, `src/lib/preferences.ts`, `src/theme/theme.ts` |
| Cele i liczba osób tylko do odczytu („zmień na komputerze”), wylogowanie, wersja | `src/app/settings.tsx` |

Uwaga: pamięć `ui-decisions` wymienia w ustawieniach „offline data”; w `src/app/settings.tsx` takiej sekcji
nie ma (np. „ostatnia synchronizacja”, „wyczyść cache”) – do potwierdzenia, czy była planowana.

---

## 2. Czego telefon nie ma, a desktop ma

| Funkcja desktopu | Właściciel na desktopie | Logika do współdzielenia | Uwagi |
|---|---|---|---|
| Edycja planu: dodaj, zmień ilość, usuń, przenieś / kopiuj pozycję lub posiłek, wklej (dołącz / zastąp), wyczyść | `desktop:src/features/plan/PlanPage.tsx`, `MealCell.tsx`, `AddItemDialog.tsx`, `ItemPopover.tsx`, `clipboard.ts`, `dnd.ts`, `api.ts`; `docs/PLAN.md` §3.2 | brak czystego pliku; RPC w bazie: `add_meal_item`, `ensure_meal`, `transfer_meal_item`, `transfer_meal`, `paste_meal` (`desktop:src/types/database.ts`, migracje `…02_functions.sql`, `…07_add_meal_item.sql`, `…09_goals_and_transfer.sql`) | Następny kamień milowy (pamięć `mobile-app-scope`) |
| „Pasuje do pozostałych makro” | `desktop:src/features/plan/fit.ts`, `AddItemDialog.tsx` | **`src/features/plan/fit.ts`** – nagłówek „Shared…”, importy tylko typów `goals`/`nutrition` | Nie ma go w `SHARED_FILES` (`scripts/sync-shared.mjs`), choć `desktop:docs/PLAN.md` „Shared with the mobile app” go wymienia |
| Przegląd tygodnia (kcal / białko / tłuszcz %, dni z celem, średnie); kcal w pasku tygodnia | `desktop:src/features/home/WeekOverview.tsx`, `PlanPage.tsx`; `PLAN.md` §3.2 | **`src/features/plan/week.ts`** (`weekSummary`) | j.w. – brak w `SHARED_FILES` |
| Udostępnij plan jako tekst (≤ 31 dni) | `desktop:src/features/plan/SharePlanDialog.tsx` | **`src/features/plan/shareText.ts`** (`planAsText`) | j.w. |
| Kropka „ostatnio w planie” (lista przepisów i okno dodawania, desktop 1.3.2) | `desktop:src/features/recipes/UsageDot.tsx`, `MyRecipesTab.tsx`, `AddItemDialog.tsx` (commit `03a63f7`) | **`src/features/recipes/usage.ts`** + RPC `recipe_usage(p_today)` (migracja 14) | j.w. |
| Edytor przepisu (składniki, makra na żywo, tagi z podpowiedziami, udostępnianie, duplikowanie) | `desktop:src/features/recipes/RecipeEditorPage.tsx`, `TagInput.tsx`, `ProductPicker.tsx` | RPC `save_recipe` (telefon już go woła w `src/features/recipeImport/api.ts`); widok `recipe_tag_suggestions` | Duży ekran do przeniesienia |
| Filtr „Do uzupełnienia” w Moich przepisach | `desktop:src/features/recipes/MyRecipesTab.tsx`, `PendingMark.tsx` | dane już w `RecipeListItem.pendingCount` | Mały |
| Import przepisu z wklejonego JSON (czat AI) | `desktop:src/features/recipes/import/RecipeImportPage.tsx`, `prompt.ts` | `format.ts`/`build.ts` już zsynchronizowane | Telefon ma ścieżkę ze zdjęcia; `prompt.ts` celowo tylko desktop (`desktop:docs/MOBILE_RECIPE_FROM_PHOTO.md`) |
| Produkty: tabela, ręczne CRUD, „Duplikuj jako prywatny”, katalog | `desktop:src/features/products/ProductsPage.tsx`, `ProductFormDialog.tsx`, `CatalogSearchDialog.tsx` | `productSchema.ts` **nie istnieje** (zadanie 2 w `desktop:docs/MOBILE_RECIPE_FROM_PHOTO.md`, luka 14 w `FEATURE_IDEAS.md`); telefon ma własną kopię reguł w `src/features/recipeImport/NewProductSheet.tsx` | |
| Ustawienia: cele, posiłki (sloty), prywatne kategorie, kolejność kategorii w sklepie, liczba osób | `desktop:src/features/settings/*Card.tsx`; `PLAN.md` §3.6 | `goals.ts`, `categoryOrder.ts` już wspólne | Na telefonie tylko odczyt części – świadomie |
| Kopia przepisu z Inspiracji (`copy_shared_recipe`) | `desktop:src/features/recipes/SharedRecipeDialog.tsx` | RPC istnieje | Odrzucone na telefonie (pamięć `ui-decisions`) |

Dodatkowo: pliki importu na desktopie nadal nie mają nagłówka „Shared with the mobile app”
(`desktop:src/features/recipes/import/format.ts` itd., pierwsza linia), choć telefon je synchronizuje.

---

## 3. Kandydaci na telefon

Wysiłek: **S** ≈ do 1 dnia, **M** ≈ 2–4 dni, **L** ≈ tydzień+. „Nowy build” = biblioteka z kodem
natywnym, potrzebny nowy APK (AGENTS.md: dev build / `npm run build:apk`).

### 3.1 Planowanie (następny kamień milowy)

| # | Funkcja | Korzyść | Na czym budować | Wysiłek | Ryzyka / zależności |
|---|---|---|---|---|---|
| K1 | **Edycja planu w ekranie Plan**: „+ Dodaj” w karcie posiłku, arkusz z przepisami posiłku najpierw, ilość g / porcje; zmiana ilości i usuwanie pozycji | Szybkie poprawki planu bez komputera (np. w kuchni „zjadłem jednak 1,5 porcji”) | RPC `add_meal_item`, `ensure_meal`; update/delete `meal_items` (RLS przez właściciela posiłku – `desktop:docs/PLAN.md` §2.5); `PortionStepper` z `CookingView.tsx`; `fit.ts` do podpowiedzi | L | Wymaga sieci (brak kolejki offline) – blokować przyciski offline (`useIsOnline`); unieważnianie zapytań `["meals", …]` i `["meal", …]`; brak „Cofnij” także na desktopie (luka 1) – na telefonie od razu snackbar „Cofnij” |
| K2 | **Przenieś / kopiuj pozycję lub posiłek na inny dzień**, wklej posiłek | Przesunięcie obiadu na jutro w 2 dotknięcia | RPC `transfer_meal_item`, `transfer_meal` (`p_copy`), `paste_meal`; wybór daty: `@react-native-community/datetimepicker` – w SDK 57 „Included in Expo Go” (https://docs.expo.dev/versions/v57.0.0/sdk/date-time-picker/) albo własny pasek tygodnia | M | Długie przytrzymanie zamiast przeciągania; UI do zaprojektowania (mockup) |
| K3 | **„Pasuje do pozostałych makro”** w arkuszu dodawania | To samo, co desktop 1.2.0 | `desktop:src/features/plan/fit.ts` → dopisać do `SHARED_FILES` | S (w ramach K1) | Brak |
| K4 | **Kcal w pasku tygodnia + karta tygodnia** | Ocena tygodnia na telefonie | `desktop:src/features/plan/week.ts` (sync); dane z `useMealsRange` dla całego tygodnia już są (`src/app/(tabs)/index.tsx`) | S | Ciasny pasek przy 7 dniach – mockup |
| K5 | **Udostępnij plan jako tekst** (dzień / tydzień) | Wysłanie jadłospisu domownikowi z telefonu | `desktop:src/features/plan/shareText.ts` (sync) + `Share.share` jak w `src/app/shopping/[id].tsx` | S | Brak |
| K6 | **Kropka „ostatnio w planie”** w Przepisach i w arkuszu dodawania | Unikanie powtórek przy planowaniu | `desktop:src/features/recipes/usage.ts` (sync) + RPC `recipe_usage` | S | Dodać do prefetchu offline |
| K7 | Edytor przepisu (poprawka nazwy, gramów, kroków) | Poprawki po imporcie ze zdjęcia bez komputera | RPC `save_recipe` (już używany), `ReviewForm.tsx`, `IngredientSheet.tsx` do ponownego użycia | L | Zapis nadpisuje cały przepis – trzeba wczytać `pending_ingredients`, `source`, sloty, tagi, `is_shared` bez strat; przepis z „Do uzupełnienia” nie może być udostępniony (check `recipes_shared_complete`, `PLAN.md` §2.5) |

### 3.2 Gotowanie w kuchni

| # | Funkcja | Korzyść | Na czym budować | Wysiłek | Ryzyka / zależności |
|---|---|---|---|---|---|
| G1 | **Minutnik z kroku** („gotuj 20 min” → przycisk timera), powiadomienie po czasie, także przy wygaszonym ekranie / innej aplikacji | Najczęstsza czynność w kuchni, dziś poza aplikacją | `expo-notifications`: `scheduleNotificationAsync` z `SchedulableTriggerInputTypes.TIME_INTERVAL`, kanał `setNotificationChannelAsync` (na Androidzie 13+ prośba o zgodę pojawia się dopiero po utworzeniu kanału); powiadomienia lokalne działają w Expo Go od SDK 53 (https://docs.expo.dev/versions/v57.0.0/sdk/notifications/). Parser „N min / godz.” – czysta funkcja | M | Nowa zależność + nowy build; dokładny czas wymaga `SCHEDULE_EXACT_ALARM` na Androidzie 12+ (ta sama strona) – sprawdzić, czy przybliżony czas wystarczy; parser tylko po polsku; widoczne odliczanie w aplikacji osobno (stan JS) |
| G2 | **Tryb krok po kroku**: jeden krok dużą czcionką, przesuwanie, wskaźnik postępu | Czytelność z odległości, brudne ręce | Instrukcje to Markdown (`MarkdownText.tsx`); import zapisuje kroki jako listę (`instructions[]` w `src/features/recipes/import/format.ts`); keep-awake już jest | S–M | Ręcznie pisane instrukcje bez listy – podział po akapitach; tylko widok, bez zapisu |
| G3 | **Czytanie kroku na głos** (przycisk przy kroku w G2) | Bez dotykania telefonu | `expo-speech` – tylko TTS (bez rozpoznawania mowy), `Speech.speak(text, { language })`, `stop()`; `pause`/`resume` nie działają na Androidzie; w Expo Go (https://docs.expo.dev/versions/v57.0.0/sdk/speech/) | S | Głos polski zależy od silnika TTS telefonu (`getAvailableVoicesAsync`) – niezweryfikowane na Pixelu; sterowanie głosem („dalej”) **nie** jest w Expo – wymagałoby innego modułu (niezweryfikowane) |
| G4 | Haptyka przy zmianie porcji / odhaczaniu na liście | Drobny komfort | `expo-haptics` `performAndroidHapticsAsync` (zalecane na Androidzie, bez `VIBRATE`) (https://docs.expo.dev/versions/v57.0.0/sdk/haptics/) | S | Strona nie podaje, czy moduł jest w Expo Go (niezweryfikowane) – i tak używany jest dev build; skaner już używa `Vibration` z RN |
| G5 | Notatka posiłku („rozmrozić rano”) w widoku gotowania | Kontekst do posiłku | Kolumna `meals.note` istnieje (`desktop:src/types/database.ts`, luka 7 w `FEATURE_IDEAS.md`) | S (odczyt) | Bez UI na desktopie nikt jej nie wpisze – najpierw desktop (P5 w `FEATURE_IDEAS.md`) albo edycja na telefonie w ramach K1; dodać `note` do `MEAL_SELECT` |

### 3.3 Zakupy w sklepie

| # | Funkcja | Korzyść | Na czym budować | Wysiłek | Ryzyka / zależności |
|---|---|---|---|---|---|
| Z1 | **Ręczne pozycje i korekty** (dopisz „kawa”, zmień ilość, ukryj wiersz) | Koniec z przenoszeniem listy do Keep tylko po to, by ją uzupełnić | `ShoppingItem` i `refreshItems` są we wspólnym `src/features/shopping/aggregate.ts` – zmiana **na desktopie** (pola opcjonalne `manual?`, `overrideGrams?`, `hidden?` – propozycja Z1 w `desktop:docs/FEATURE_IDEAS.md`), potem `npm run sync:shared`; zapis w `src/features/shopping/store.ts` | S–M | Nie edytować kopii na telefonie (AGENTS.md); listy dalej tylko lokalnie; obie aplikacje powinny dostać to razem |
| Z2 | **„Do uzupełnienia” jako pozycje ręczne** (np. „ser feta – ? g”) | Dziś są tylko ostrzeżeniem (`PendingWarning.tsx`) i łatwo o nich zapomnieć w sklepie | Z1 + dane `pendingRecipes` w `src/features/shopping/api.ts` | S po Z1 | Decyzja desktopu: „Not in the shopping list” (`desktop:docs/PLAN.md` §4.9) – wymaga zgody użytkownika |
| Z3 | Odświeżanie danych w tle (np. przed wyjściem do sklepu) | Świeży plan i przepisy bez otwierania aplikacji online | `expo-background-task` (WorkManager, minimum 15 min, domyślnie ~12 h, tylko z siecią i odpowiednią baterią, zatrzymywany po ubiciu aplikacji; `TaskManager.defineTask` poza komponentami) (https://docs.expo.dev/versions/v57.0.0/sdk/background-task/) + istniejący `useOfflinePrefetch` | M | Termin wykonania wybiera system – mała przewidywalność; zadanie musi działać bez React (zapis cache `queryPersister`) – wartość niska, bo prefetch już działa przy każdym otwarciu |

### 3.4 Integracja z Androidem

| # | Funkcja | Korzyść | Na czym budować | Wysiłek | Ryzyka / zależności |
|---|---|---|---|---|---|
| A1 | **„Udostępnij do Meal Planner”**: zdjęcie przepisu z galerii / aparatu albo tekst z przeglądarki → „Przepis ze zdjęcia” | Import z dowolnej aplikacji jednym gestem; tekst pomija OCR | `expo-sharing`: odbiór udostępnień jest w SDK 57 **eksperymentalny** – plugin `android.enabled`, `android.singleShareMimeTypes` / `multipleShareMimeTypes`, hook `useIncomingShare()`, w Expo Router obsługa przez `app/+native-intent.ts` (https://docs.expo.dev/versions/v57.0.0/sdk/sharing/); ścieżka tekstowa: `reader.ts` bez `recognizeBlocks` | M | Eksperymentalne API; zmiana manifestu = nowy build; tekst ze strony WWW może być długi (limit 256 tokenów odpowiedzi Gemini Nano beta2 – AGENTS.md) |
| A2 | Widżet na ekranie głównym „Dziś: posiłki + kcal” | Podgląd bez otwierania aplikacji | `expo-widgets` w SDK 57 jest **tylko iOS** (https://docs.expo.dev/versions/v57.0.0/sdk/widgets/) → potrzebny własny moduł Kotlin (Glance / AppWidget) albo biblioteka zewnętrzna (niezweryfikowane) | L | Natywny kod, dane muszą być dostępne bez JS (zapis dla widżetu); najwyższy koszt w tej tabeli |
| A3 | Skróty z ikony (długie przytrzymanie: „Lista zakupów”, „Skanuj”, „Przepis ze zdjęcia”) | Szybki start w sklepie | W indeksie Expo brak strony o skrótach / quick actions (https://docs.expo.dev/llms.txt) – wymagałoby biblioteki zewnętrznej lub pluginu (niezweryfikowane) | S–M | Nowa zależność spoza Expo |
| A4 | Kopiuj listę do schowka | Alternatywa dla arkusza udostępniania | `expo-clipboard` `setStringAsync` (https://docs.expo.dev/versions/v57.0.0/sdk/clipboard/) | S | Mała wartość – `Share.share` już obsługuje Keep i tekst |

### 3.5 Wymagające zmian w bazie / na desktopie (dla świadomości)

| Funkcja | Zależność |
|---|---|
| Sztuki obok gramów („2 jajka”) w widoku gotowania i na liście | Migracja `products.serving_grams` + odtworzenie widoku `my_products`, zmiany we wspólnych `nutrition.ts` / `aggregate.ts` (D1 w `desktop:docs/FEATURE_IDEAS.md`) |
| Cele zależne od dnia (trening) w `DayGoals` | Migracja + zmiana sygnatury wspólnego `goals.ts` (C1 w `desktop:docs/FEATURE_IDEAS.md`) |
| Synchronizacja na żywo z desktopem (Supabase Realtime) | Pomysł z pamięci `mobile-app-scope`; dziś wystarcza `staleTime` 15 s + odświeżanie przy powrocie (`src/lib/queryClient.ts`) |

---

## 4. Rekomendacja (top 5)

1. **Synchronizacja `fit.ts`, `week.ts`, `shareText.ts`, `usage.ts`** (dopisać do `SHARED_FILES` w
   `scripts/sync-shared.mjs`) i od razu: kcal w pasku tygodnia (K4), kropka „ostatnio w planie” (K6),
   udostępnianie planu tekstem (K5). Koszt S, zero bazy, pliki już przygotowane na desktopie.
2. **Planowanie na telefonie – etap 1 (K1 + K3)**: dodaj / zmień ilość / usuń w ekranie Plan, z podpowiedzią
   „pasuje do makro” i snackbarem „Cofnij”. To zapowiedziany następny kamień milowy; RPC istnieją.
3. **Planowanie – etap 2 (K2)**: przenieś / kopiuj pozycję i posiłek na inny dzień (`transfer_*`, `paste_meal`).
4. **Kuchnia: tryb krok po kroku + minutnik (G2 + G1)**, opcjonalnie czytanie na głos (G3). Największa
   korzyść w kuchni; jedna nowa zależność natywna (`expo-notifications`) – zrobić w jednym wydaniu z buildem.
5. **Ręczne pozycje na liście zakupów (Z1)** – najpierw w desktopowym `aggregate.ts` (pola opcjonalne), potem
   sync; obie aplikacje zyskują jednocześnie, listy dalej lokalne.

Później: A1 (udostępnij do aplikacji – gdy API wyjdzie z fazy eksperymentalnej), K7 (edytor przepisu).
Odradzam na teraz: A2 (widżet – w Expo SDK 57 tylko iOS) i Z3 (zadanie w tle – mała wartość przy obecnym prefetchu).

## 5. Pytania do użytkownika

1. Planowanie na telefonie: tylko dodawanie / ilości / usuwanie (etap 1), czy od razu przenoszenie i kopiowanie?
   `desktop:docs/FEATURE_IDEAS.md` zapisuje „telefon = gotowanie i zakupy (bez zmian w aplikacji mobilnej)” –
   czy to nadal aktualne wobec planów z pamięci `mobile-app-scope`?
2. Edycja planu offline: blokować (prościej), czy kolejkować zmiany do wysłania po powrocie sieci?
3. Minutnik: wystarczy powiadomienie o przybliżonym czasie, czy ma dzwonić dokładnie (uprawnienie exact alarm)?
4. Czy linie „Do uzupełnienia” mają trafiać na listę zakupów jako ręczne pozycje (zmiana decyzji z `PLAN.md` §4.9)?
5. Czy zrobić najpierw zaległe zadania desktopu z `desktop:docs/MOBILE_RECIPE_FROM_PHOTO.md` (nagłówki „Shared…”,
   `productSchema.ts`), by usunąć kopię reguł w `NewProductSheet.tsx`?
6. Sekcja „dane offline” w ustawieniach (z pamięci `ui-decisions`) – nadal potrzebna?
