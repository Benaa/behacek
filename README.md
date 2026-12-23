# Běháček

Běháček je web pro závody s kontrolami. Závodník po doběhu zapíše navštívené kontroly a zpoždění. Web vypočítá pořadí a ukáže výsledky i to, kolik účastníků každou kontrolu našlo.

[Otevřít Běháček](https://benaa.github.io/behacek/) · [Plakát s QR kódem](https://benaa.github.io/behacek/behacek-qr.pdf)

## Jak web používat

- **Závodník:** Otevři svůj běháček. Pokud je otevřený, můžeš přidat běh bez přihlášení. Pro pořadí použij **Zobrazit průběžné výsledky**. U uzamčených závodů jsou výsledky vidět rovnou a nové zápisy se nepřijímají.
- **Výsledky:** Tabulku kontrol můžeš řadit podle čísla, ceny, počtu nálezů nebo podle vybraného účastníka. Tlačítko **Promítat** otevře tabulku přes celé okno.
- **Pořadatel:** **Administrace** a **Editovat** vyžadují heslo. V administraci lze založit závod, otevřít ho nebo uzamknout. U otevřeného závodu lze v režimu úprav opravovat běhy a měnit popis či obrázek.
- **Úvodní krajina:** Scéna zobrazuje denní dobu a počasí v Praze bez zjišťování polohy návštěvníka. V krajině jsou současně nejvýše čtyři běžci včetně těch, kteří právě čtou mapu. Animaci lze pozastavit nebo přepnout na náhodné scény.

Čelovka se losuje každému běžci při startu. Pravděpodobnost roste plynule od 0 % 40 minut před západem slunce v Praze do 100 % 70 minut po západu. Ráno klesá od 100 % 70 minut před východem do 0 % 40 minut po východu. Nastavení vydrží běžci po celou trasu. V pevném náhledu rána a večera má každý běžec 50% šanci na čelovku.

## Bodování

Je-li v závodě **N** zápisů a kontrolu našlo **K** z nich, každý její nálezce získá **N + 1 − K** bodů. Zpoždění 1 až 5 minut znamená srážku ve výši zaokrouhlené třetiny N, nejméně jeden bod; každá další minuta přidá stejnou srážku. Při shodě skóre je pořadí sdílené.

## Jak jsou uložená data

GitHub Pages servírují statický web z `main/docs`. Prohlížeč čte a ukládá běhy přes Cloudflare Worker. Při nedostupnosti API načte veřejný archiv z větve [`results`](https://github.com/Benaa/behacek/tree/results) pouze pro čtení.

Worker ověřuje, že je závod otevřený a že zapisované údaje mají správný formát. Opravy a správcovské změny vyžadují platnou relaci pořadatele. Souhrn `index.json`, metadata `events/<id>/event.json` a samostatné zápisy `events/<id>/runs/<id>.json` musí zůstat vzájemně konzistentní. Veřejná jsou i jména a poznámky uložené ve výsledcích. Do poznámek nepatří citlivé údaje.

## Sestavení, test a nasazení

```sh
python3 build.py
node test-worker.mjs
```

Sestavení vytvoří `docs/index.html` z HTML šablony v `build.py`, stylů a JavaScriptu. Testy API používají místní simulaci GitHubu (Node.js 24); nemění skutečné výsledky. Pro místní spuštění lze použít `node mock-github.mjs --serve` a otevřít [simulaci na portu 8767](http://127.0.0.1:8767/).

Změny webu se nasazují z hlavní větve; do stejného commitu patří zdroje i sestavená stránka. Veřejná adresa API se nastavuje v `docs/config.js`; po změně konfigurace web znovu sestav. Worker je samostatná služba s konfigurací v `wrangler.jsonc`. Přihlašovací údaje patří do tajných proměnných Cloudflare, nikoli do repozitáře.
