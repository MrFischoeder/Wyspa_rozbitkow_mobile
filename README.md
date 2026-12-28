# Wyspa Rozbitków: lekka gra na telefon

Osobny projekt, który zaczął jako kopia [dużej wersji](https://github.com/MrFischoeder/Wyspa_rozbitkow) (v0.187.0). Tutaj gra ma być prostsza i krótsza, zrobiona pod telefon.

Gra o przetrwaniu na bezludnej wyspie, w przeglądarce, w 3D low-poly. Wszystkie modele powstają z kodu.

**Zagraj:** https://mrfischoeder.github.io/Wyspa_rozbitkow_mobile/

**Poradnik** (receptury, zasoby, mapa, fabuła, droga do masztu radiowego): https://mrfischoeder.github.io/Wyspa_rozbitkow_mobile/poradnik/

Gra jest w budowie. Plan etapów: [PROMPT_WYSPA_ROZBITKOW.md](PROMPT_WYSPA_ROZBITKOW.md).

Sterowanie na telefonie: lewy kciuk chodzi, prawy obraca kamerę. Na komputerze: WASD, mysz i klawisz E.

Dopiski do adresu: `?debug` pokazuje liczbę klatek, trójkątów i pozycję, a `?seed=42` inny kształt mapy.

## Praca nad kodem

Potrzebny Node.js 22.12 lub nowszy.

```
npm install
npm run dev
npm test
npm run build
```

Każda zmiana na gałęzi `main` po przejściu testów publikuje się sama.
