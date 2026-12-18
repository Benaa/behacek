# Běháček

Běháček je web pro závody s kontrolami. Závodník po doběhu zapíše navštívené kontroly a zpoždění. Web vypočítá pořadí a ukáže výsledky i to, kolik účastníků každou kontrolu našlo.

[Otevřít Běháček](https://benaa.github.io/behacek/) · [Plakát s QR kódem](https://benaa.github.io/behacek/behacek-qr.pdf)

## Jak web používat

- **Závodník:** Otevři svůj běháček. Pokud je otevřený, můžeš přidat běh bez přihlášení. Pro pořadí použij **Zobrazit průběžné výsledky**. U uzamčených závodů jsou výsledky vidět rovnou a nové zápisy se nepřijímají.
- **Výsledky:** Tabulku kontrol můžeš řadit podle čísla, ceny, počtu nálezů nebo podle vybraného účastníka. Tlačítko **Promítat** otevře tabulku přes celé okno.
- **Pořadatel:** **Administrace** a **Editovat** vyžadují heslo. V administraci lze založit závod, otevřít ho nebo uzamknout. U otevřeného závodu lze v režimu úprav opravovat běhy a měnit popis či obrázek.

## Úvodní krajina

Krajina se řídí ročním obdobím, denní dobou a počasím v Praze. Polohu návštěvníka web nezjišťuje. Animace se spouští automaticky. Pauza zastaví běžce i počasí. Zkřížené šipky zapnou náhodné střídání dne, noci a počasí. Dalším stiskem se vrátíš k aktuálním podmínkám. V náhodném režimu se počasí a denní doba mění po 18–32 sekundách. Při automatické i ruční změně běžci pokračují ze stejného místa a rozložená mapa zůstane v rukou.

Běžci přicházejí průběžně. Další může vyběhnout, i když ostatní ještě nedoběhli. Pokud je na trati místo, má samostatný běžec 7,5% šanci, že za ním za 0,75–1,25 sekundy vyběhne parťák. Někteří kontrolu minou nebo se pro ni vrátí. U kontroly si mohou dva běžci současně číst mapu po dobu 2–12 sekund. Každý má navíc 35% šanci, že se na náhodném místě cesty zastaví a podívá se do mapy na 1,5–4 sekundy. Oblečení odpovídá počasí a za tmy se lesem pohybují čelovky.

### Kolik běžců je na trati

Dlouhodobě jsou na trati průměrně **3 běžci**. Přibližně **15 % času** zůstává krajina prázdná. Když doběhne poslední běžec, další vyběhne za 3–20 sekund. Během krátké návštěvy se poměry mohou lišit.

| Běžců současně | Cílový podíl času |
|---:|---:|
| 0 | 15,00 % |
| 1 | 22,02 % |
| 2 | 18,17 % |
| 3 | 12,70 % |
| 4 | 8,88 % |
| 5 | 6,35 % |
| 6 | 4,66 % |
| 7 | 3,49 % |
| 8 | 2,67 % |
| 9 | 2,07 % |
| 10 | 1,63 % |
| 11 | 1,31 % |
| 12 | 1,06 % |

Zbývajících 85 % času se dělí mezi počty 1 až 12 podle lognormálního rozdělení (μ = 1, σ² = 1). Pro každý počet se vezme pravděpodobnost zaokrouhlení na dané celé číslo a podíly se přepočtou na společný součet 85 %. Hodnoty v tabulce jsou zaokrouhlené.

Funkce `runningStream` v `art.js` měří, jak dlouho byl každý počet běžců na trati. Započítává i běžce s mapou a noční čelovky. Z aktuálního počtu běžců a dosavadních podílů času průběžně upravuje pravděpodobnost dalšího startu. Když je trať prázdná, podle stejného měření upraví délku pauzy. Čas při pozastavení nebo mimo zobrazenou krajinu se nepočítá.

## Bodování

Je-li v závodě **N** zápisů a kontrolu našlo **K** z nich, každý její nálezce získá **N + 1 − K** bodů. Zpoždění 1 až 5 minut znamená srážku ve výši zaokrouhlené třetiny N, nejméně jeden bod; každá další minuta přidá stejnou srážku. Při shodě skóre je pořadí sdílené.

## Jak jsou uložená data

GitHub Pages servírují statický web z `main/docs`. Prohlížeč čte a ukládá běhy přes Cloudflare Worker. Při nedostupnosti API načte veřejný archiv z větve [`results`](https://github.com/Benaa/behacek/tree/results) pouze pro čtení.

Worker ověřuje, že je závod otevřený a že zapisované údaje mají správný formát. Opravy a správcovské změny vyžadují platnou relaci pořadatele. Souhrn `index.json`, metadata `events/<id>/event.json` a samostatné zápisy `events/<id>/runs/<id>.json` musí zůstat vzájemně konzistentní. Veřejná jsou i jména a poznámky uložené ve výsledcích. Do poznámek nepatří citlivé údaje.

## Sestavení, test a nasazení

```sh
python3 build.py
node test.cjs --krajina
node test-worker.mjs
```

Sestavení vytvoří `docs/index.html` z HTML šablony v `build.py`, stylů a JavaScriptu. Příkaz `node test.cjs --krajina` ověřuje šest hodin animace ve zrychlené simulaci bez závodních dat. Kontroluje všech 13 podílů času s tolerancí 0,3 procentního bodu, rozestupy startů, délku pauz, trasy, zastávky u mapy i zachování poloh při změně počasí. Testy API používají místní simulaci GitHubu (Node.js 24) a nemění skutečné výsledky. Pro místní spuštění lze použít `node mock-github.mjs --serve` a otevřít [simulaci na portu 8767](http://127.0.0.1:8767/).

Změny webu se nasazují z hlavní větve; do stejného commitu patří zdroje i sestavená stránka. Veřejná adresa API se nastavuje v `docs/config.js`; po změně konfigurace web znovu sestav. Worker je samostatná služba s konfigurací v `wrangler.jsonc`. Přihlašovací údaje patří do tajných proměnných Cloudflare, nikoli do repozitáře.
