# TODO

## Typy odpovědí

Další typy otázek podle Moodlu, seřazené podle užitku a pracnosti.

- [ ] **Přiřazování (Matching):** ke každé položce vlevo se vybere odpověď vpravo (součástka a značka, pojem a definice). Body = podíl správně přiřazených párů. Pracnost zhruba jako typ `order`.
- [ ] **Body za jednotlivé odpovědi (fraction):** nepovinné `"points": 0.5` u odpovědi typu `input`, např. plné body za přesný výsledek a polovina za výsledek bez zaokrouhlení nebo se špatnou jednotkou.
- [ ] **Zástupný znak `*` v textové odpovědi:** `*kuželk*` uzná i „kuželky“ nebo „velikost kuželky“.
- [ ] **Doplňování do textu (Select missing words / Cloze):** značky `{1}`, `{2}` v textu otázky a ke každé seznam správných odpovědí. Psané mezery použijí porovnání z typu `input`. Plný Cloze z Moodlu je zbytečně složitý.
- [ ] **Vypočítávaná otázka (Calculated):** do vzorce se dosadí náhodná čísla, každý pokus má jiné hodnoty. Potřebuje bezpečné vyhodnocení vzorců a editor. Navazuje na porovnání čísel s jednotkou a tolerancí z typu `input`.

Nevyplatí se: pravda/nepravda (pokryje ji `single`), esej (nejde automaticky ohodnotit), přetahování na obrázek (složité ovládání i editor, špatné na mobilu).
