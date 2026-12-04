
export const MAKS_ENERGIA = 10;

export const POKOJE = [
  { id: 1, nazwa: "Recepcja" },
  { id: 2, nazwa: "Magazyn" },
  { id: 3, nazwa: "Serwerownia" },
  { id: 4, nazwa: "Wyjście" },
  { id: 5, nazwa: "Kaszubownia" }
];

export interface StanGry {
  pokoj: number;
  energia: number;
  karta: boolean;
  bezpiecznik: boolean;
  zasilanie: boolean;
  koniec: boolean;
  wygrana: boolean;
  kaszubowanie: boolean;
}
export interface JSONImport{
  wersja: number;
  stan: StanGry;
}
export interface Wynik {
  stan: StanGry;
  komunikat: string;
}

export type Komenda =
  | "lewo"
  | "prawo"
  | "karta"
  | "bezpiecznik"
  | "napraw"
  | "wyjdz"
  | "kaszubuj";

export function stanPoczatkowy(): StanGry {
  return {
    pokoj: 1,
    energia: MAKS_ENERGIA,
    karta: false,
    bezpiecznik: false,
    zasilanie: false,
    koniec: false,
    wygrana: false,
    kaszubowanie: false
  };
}

export function znajdzPokoj(id: number) {
  return POKOJE.find(p => p.id === id);
}

function wynikOdmowy(
  stan: StanGry,
  komunikat: string
): Wynik {
  return { stan, komunikat };
}

function wynikSukcesu(
  stan: StanGry,
  zmiany: Partial<StanGry>,
  komunikat: string
): Wynik {
  const nowy: StanGry = {
    ...stan,
    ...zmiany,
    energia: stan.energia - 1
  };

  if (nowy.wygrana) {
    nowy.koniec = true;

    const final = nowy.kaszubowanie
      ? ' WYGRANA! Drzwi otwarte. Filip krzyczy za Tobą: "Do widzenio!"'
      : " WYGRANA! Drzwi otwarte.";

    return {
      stan: nowy,
      komunikat: komunikat + final
    };
  }

  if (nowy.energia === 0) {
    nowy.koniec = true;

    return {
      stan: nowy,
      komunikat: komunikat +
        " PRZEGRANA. Zasilanie awaryjne padło."
    };
  }

  return {
    stan: nowy,
    komunikat: komunikat +
      " Pozostała energia: " + nowy.energia + "."
  };
}

export function przejscie(
  stanPrzed: StanGry,
  komenda: Komenda
): Wynik {
  if (stanPrzed.koniec) {
    return wynikOdmowy(
      stanPrzed,
      "Gra jest zakończona. Użyj resetu."
    );
  }

  switch (komenda) {
    case "lewo":
    case "prawo": {
      const cel = stanPrzed.pokoj +
        (komenda === "prawo" ? 1 : -1);

      const pokojCel = znajdzPokoj(cel);

      if (!pokojCel) {
        return wynikOdmowy(
          stanPrzed,
          "Ściana. Ruch niewykonany, energia bez zmian."
        );
      }

      return wynikSukcesu(
        stanPrzed,
        { pokoj: cel },
        "Wchodzisz: " + pokojCel.nazwa + "."
      );
    }

    case "karta":
      if (stanPrzed.pokoj !== 1 || stanPrzed.karta) {
        return wynikOdmowy(
          stanPrzed,
          "Tutaj nie ma karty do zabrania."
        );
      }

      return wynikSukcesu(
        stanPrzed,
        { karta: true },
        "Zabierasz kartę."
      );

    case "bezpiecznik":
      if (
        stanPrzed.pokoj !== 2 ||
        stanPrzed.bezpiecznik ||
        stanPrzed.zasilanie
      ) {
        return wynikOdmowy(
          stanPrzed,
          "Tutaj nie ma bezpiecznika do zabrania."
        );
      }

      return wynikSukcesu(
        stanPrzed,
        { bezpiecznik: true },
        "Zabierasz bezpiecznik."
      );

    case "napraw":
      if (
        stanPrzed.pokoj !== 3 ||
        !stanPrzed.bezpiecznik ||
        stanPrzed.zasilanie
      ) {
        return wynikOdmowy(
          stanPrzed,
          "Nie możesz teraz naprawić zasilania."
        );
      }

      return wynikSukcesu(
        stanPrzed,
        {
          bezpiecznik: false,
          zasilanie: true
        },
        "Montujesz bezpiecznik. Zasilanie zostało przywrócone."
      );

    case "wyjdz":
      if (
        stanPrzed.pokoj !== 4 ||
        !stanPrzed.karta ||
        !stanPrzed.zasilanie
      ) {
        return wynikOdmowy(
          stanPrzed,
          "Nie możesz jeszcze otworzyć wyjścia."
        );
      }

      return wynikSukcesu(
        stanPrzed,
        { wygrana: true },
        "Otwierasz drzwi i uciekasz z serwerowni!"
      );

    case "kaszubuj":
      if (stanPrzed.pokoj !== 5) {
        return wynikOdmowy(
          stanPrzed,
          "Tu nikt nie kaszubuje."
        );
      }

      if (stanPrzed.kaszubowanie) {
        return wynikOdmowy(
          stanPrzed,
          "Filip już Cię nauczył, wystarczy na dziś."
        );
      }

      return wynikSukcesu(
        stanPrzed,
        { kaszubowanie: true },
        'Filip Jażewicz wstaje od stołu: "Witojtaz! Jo jem Filip. Godoj ze mna: To je wszetko nasze, kaszebsczé!" Powtarzasz. Filip jest dumny jak tabakiera.'
      );

    default:
      return wynikOdmowy(
        stanPrzed,
        "Nieznana komenda."
      );
  }
}

export function czyStan(wartosc: unknown): boolean {
  if (
    wartosc === null ||
    typeof wartosc !== "object" ||
    Array.isArray(wartosc)
  ) {
    return false;
  }

  const s = wartosc as Record<string, unknown>;

  if (
    !Number.isInteger(s.pokoj) ||
    !znajdzPokoj(s.pokoj as number)
  ) {
    return false;
  }

  if (
    typeof s.energia!=="number" ||
    s.energia < 0 ||
  s.energia > MAKS_ENERGIA
  ) {
    return false;
  }

  const flagi = [
    "karta",
    "bezpiecznik",
    "zasilanie",
    "koniec",
    "wygrana",
    "kaszubowanie"
  ];

  for (const pole of flagi) {
    if (typeof s[pole] !== "boolean") {
      return false;
    }
  }

  if (s.bezpiecznik && s.zasilanie) {
    return false;
  }

  if (
    s.wygrana &&
    !(s.pokoj === 4 && s.karta && s.zasilanie)
  ) {
    return false;
  }

  if (
    s.koniec !==
    (s.wygrana || s.energia === 0)
  ) {
    return false;
  }

  return true;
}
