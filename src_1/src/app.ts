
import {
  MAKS_ENERGIA,
  POKOJE,
  stanPoczatkowy,
  przejscie,
  znajdzPokoj,
  czyStan,
  type StanGry,
  type Komenda
} from "./engine";

// Stan aplikacji
let stan: StanGry | null = null;

// Elementy interfejsu
const $ = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`Nie znaleziono elementu: ${id}`);
  }

  return element as T;
};

const komunikaty = $("komunikaty");
const statusElement = $("status");
const mapaElement = $("mapa");
const opisElement = $("opis");
const przyciskiElement = $("akcje");

const startButton = $("start") as HTMLButtonElement;
const resetButton = $("reset") as HTMLButtonElement;
const exportButton = $("eksportuj") as HTMLButtonElement;
const importButton = $("importuj") as HTMLButtonElement;

const zapisElement = $("zapis") as HTMLTextAreaElement;

// Dodawanie komunikatów do historii
function dodajKomunikat(tekst: string): void {
  const wpis = document.createElement("p");

  wpis.textContent = tekst;
  komunikaty.prepend(wpis);
}

// Aktualizacja statusu gracza
function aktualizujStatus(): void {
  if (!stan) {
    statusElement.textContent = "Gra nie została rozpoczęta.";
    return;
  }

  const pokoj = znajdzPokoj(stan.pokoj);

  statusElement.innerHTML = `
    <div><strong>Pokój:</strong> ${stan.pokoj} - ${pokoj?.nazwa}</div>
    <div><strong>Energia:</strong> ${stan.energia}/${MAKS_ENERGIA}</div>
    <div><strong>Karta:</strong> ${stan.karta ? "Tak" : "Nie"}</div>
    <div><strong>Bezpiecznik:</strong> ${stan.bezpiecznik ? "Tak" : "Nie"}</div>
    <div><strong>Zasilanie:</strong> ${stan.zasilanie ? "Włączone" : "Wyłączone"}</div>
    <div><strong>Kaszubowanie:</strong> ${stan.kaszubowanie ? "Tak" : "Nie"}</div>
    <div><strong>Stan gry:</strong> ${
      stan.wygrana ? "Wygrana" :
      stan.koniec ? "Przegrana" : "W trakcie"
    }</div>
  `;
}

// Aktualizacja mapy
function aktualizujMape(): void {
  mapaElement.innerHTML = "";

  for (const pokoj of POKOJE) {
    const element = document.createElement("div");

    element.className = "pokoj";

    if (stan && pokoj.id === stan.pokoj) {
      element.classList.add("aktywny");
    }

    element.textContent =
      `${pokoj.id}. ${pokoj.nazwa}` +
      (stan && pokoj.id === stan.pokoj
        ? " ← Jesteś tutaj"
        : "");

    mapaElement.appendChild(element);
  }
}

// Opis aktualnego pomieszczenia
function rozejrzyj(): void {
  if (!stan) return;

  switch (stan.pokoj) {
    case 1:
      opisElement.textContent =
        "Recepcja. " +
        (stan.karta
          ? "Biurko jest puste."
          : "Na biurku leży karta dostępu.");
      break;

    case 2:
      opisElement.textContent =
        "Magazyn. " +
        (!stan.bezpiecznik && !stan.zasilanie
          ? "Na półce leży bezpiecznik."
          : "Półka jest pusta.");
      break;

    case 3:
      opisElement.textContent =
        "Serwerownia. Zasilanie " +
        (stan.zasilanie
          ? "działa."
          : "nie działa. Potrzebny jest bezpiecznik.");
      break;

    case 4:
      opisElement.textContent =
        "Wyjście. Aby uciec, potrzebujesz karty dostępu " +
        "oraz przywróconego zasilania. " +
        "Zza drzwi po prawej słychać kaszubskie śpiewy.";
      break;

    case 5:
      opisElement.textContent =
        "Kaszubownia. " +
        (stan.kaszubowanie
          ? 'Filip nuci "Kaszebsczé note" i macha Ci na pożegnanie.'
          : "Przy stole z tabaką siedzi Filip Jażewicz i macha do Ciebie.");
      break;
  }
}

// Aktualizacja dostępności przycisków
function aktualizujPrzyciski(): void {
  const przyciski = przyciskiElement.querySelectorAll("button");

  przyciski.forEach(button => {
    const komenda = button.dataset.komenda as Komenda;
    let dostepna = !!stan && !stan.koniec;

    if (!stan) {
      dostepna = false;
    } else {
      switch (komenda) {
        case "lewo":
          dostepna = dostepna && stan.pokoj > 1;
          break;

        case "prawo":
          dostepna = dostepna && stan.pokoj < 5;
          break;

        case "karta":
          dostepna = dostepna &&
            stan.pokoj === 1 && !stan.karta;
          break;

        case "bezpiecznik":
          dostepna = dostepna &&
            stan.pokoj === 2 &&
            !stan.bezpiecznik &&
            !stan.zasilanie;
          break;

        case "napraw":
          dostepna = dostepna &&
            stan.pokoj === 3 &&
            stan.bezpiecznik &&
            !stan.zasilanie;
          break;

        case "wyjdz":
          dostepna = dostepna &&
            stan.pokoj === 4 &&
            stan.karta &&
            stan.zasilanie;
          break;

        case "kaszubuj":
          dostepna = dostepna &&
            stan.pokoj === 5 &&
            !stan.kaszubowanie;
          break;
      }
    }

    (button as HTMLButtonElement).disabled = !dostepna;
  });
}

// Odświeżenie całego interfejsu
function renderuj(): void {
  aktualizujStatus();
  aktualizujMape();
  rozejrzyj();
  aktualizujPrzyciski();
}

// Wykonanie akcji
function wykonaj(komenda: Komenda): void {
  if (!stan) return;

  const pokojPrzed = stan.pokoj;

  const wynik = przejscie(stan, komenda);

  stan = wynik.stan;

  dodajKomunikat(wynik.komunikat);

  if (stan.pokoj !== pokojPrzed) {
    rozejrzyj();
  }

  renderuj();
}

// Rozpoczęcie lub reset gry
function start(): void {
  stan = stanPoczatkowy();

  komunikaty.innerHTML = "";

  dodajKomunikat(
    "UCIECZKA Z SERWEROWNI. Zasilanie awaryjne wystarczy na 10 tur."
  );

  dodajKomunikat("Gra rozpoczęta. Powodzenia!");

  renderuj();
}

// Eksport zapisu
function eksportuj(): void {
  if (!stan) {
    dodajKomunikat("Najpierw rozpocznij grę.");
    return;
  }

  const zapis = {
    wersja: 2,
    stan: { ...stan }
  };

  zapisElement.value = JSON.stringify(zapis, null, 2);

  dodajKomunikat("Zapis gry został przygotowany do eksportu.");
}

// Import zapisu
function importuj(): void {
  const tekst = zapisElement.value;

  if (!tekst.trim()) {
    dodajKomunikat("Nie podano tekstu JSON.");
    return;
  }

  let pakiet: any;

  try {
    pakiet = JSON.parse(tekst);
  } catch {
    dodajKomunikat("Błąd importu: niepoprawna składnia JSON.");
    return;
  }

  if (
    pakiet === null ||
    typeof pakiet !== "object" ||
    Array.isArray(pakiet)
  ) {
    dodajKomunikat("Błąd importu: pakiet musi być obiektem JSON.");
    return;
  }

  if (pakiet.wersja !== 1 && pakiet.wersja !== 2) {
    dodajKomunikat("Błąd importu: nieobsługiwana wersja zapisu.");
    return;
  }

  let s = pakiet.stan;

  if (
    pakiet.wersja === 1 &&
    s !== null &&
    typeof s === "object" &&
    !Array.isArray(s)
  ) {
    s = { ...s, kaszubowanie: false };
  }

  if (!czyStan(s)) {
    dodajKomunikat("Błąd importu: stan gry jest niepoprawny.");
    return;
  }

  stan = {
    pokoj: s.pokoj,
    energia: s.energia,
    karta: s.karta,
    bezpiecznik: s.bezpiecznik,
    zasilanie: s.zasilanie,
    koniec: s.koniec,
    wygrana: s.wygrana,
    kaszubowanie: s.kaszubowanie
  };

  dodajKomunikat("Wczytano zapis gry.");

  renderuj();
}

// Obsługa przycisków
startButton.addEventListener("click", start);

resetButton.addEventListener("click", start);

exportButton.addEventListener("click", eksportuj);

importButton.addEventListener("click", importuj);

// Każda akcja jest osobnym przyciskiem
przyciskiElement.addEventListener("click", event => {
  const target = event.target as HTMLElement;

  const button = target.closest("button");

  if (!button || button.disabled) return;

  const komenda = button.dataset.komenda as Komenda;

  wykonaj(komenda);
});

// Początkowy wygląd strony
renderuj();
dodajKomunikat("Kliknij przycisk Rozpocznij grę, aby rozpocząć.");
