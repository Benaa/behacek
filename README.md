# Běháček

Vybraná varianta je **01 Krajina**. [Veřejný web](https://benaa.github.io/behacek/) používá GitHub Pages a čte [výsledky](https://github.com/Benaa/behacek/tree/results) z oddělené větve. Při prvním importu je všech 11 historických běháčků uzamčeno.

## Úvodní krajina

Roční období odpovídá kalendářním měsícům v Praze. Slunce během dne přechází po oblouku od východu k západu. Ráno a večer se mění barvy, v noci se objeví měsíc. Každý běžec má vlastní trasu, rychlost (65–145 % běžného tempa), barvu dresu a čas startu. Po krajině se pohybuje nejvýše šest běžců naráz. Vybíhají jednotlivě, občas ve dvojicích či trojicích. Někteří se po minutí kontroly vrátí. Mapu si prohlížejí 2–12 sekund a u kontroly mohou stát dva současně. Oblečení se mění podle ročního období, teploty a srážek. Večer a v noci mají běžci čelovky.

Animace se spouští automaticky. Tlačítko pauzy vlevo dole pozastaví i střídání scén. Sousední tlačítko se zkříženými šipkami spustí náhodné počasí a denní nebo noční světlo. Před změnou scény přestanou vybíhat další běžci a ti na trati doběhnou. Další stisk obnoví pražské podmínky nebo původní ukázku z adresy. Volba platí jen pro aktuální zobrazení úvodní stránky.

Veřejná úvodní stránka si z [Open-Meteo](https://open-meteo.com/) načítá počasí a časy východu a západu pro Prahu. Používá pevné souřadnice města. Prohlížeč kontaktuje službu přímo bez požadavku na polohu návštěvníka. Dotaz se při viditelné krajině obnovuje po 15 minutách, po chybě nejdřív za 5 minut. Bez čerstvých údajů běží místní výpočet podle data a polohy Prahy. Zápisy ani vlastní fotografie závodů na počasí nezávisejí. Místní náhled zůstává bez síťových dotazů.

Pro ukázku lze za adresu přidat `?krajina=jaro-rano`, `?krajina=leto-den`, `?krajina=podzim-vecer` nebo `?krajina=zima-noc`. V těchto náhledech je čas pevný a aktuální počasí se nenačítá.

## Architektura v kostce

[Otevřít interaktivní přehled architektury a toku dat](https://benaa.github.io/behacek/architektura.html) · Modelové situace, kalkulačka bodů a postupy pro pořadatele.

```mermaid
flowchart TD
    A["GitHub Pages<br/>Webová stránka"] --> B["Mobil nebo počítač<br/>Formuláře a výpočet bodů"]
    B <-->|Čtení a zápis| C["Cloudflare Worker<br/>Kontrola dat a oprávnění"]
    C <-->|GitHub API| D["GitHub · results<br/>Uložené výsledky"]
    D -.->|Fotky a náhradní čtení| B
    E["Historické sešity Excelu"] -->|Jednorázový import| D
```

## Společné zápisy

Cloudflare Worker zpracovává žádosti o zápis. Při ukládání zkontroluje zámek, jméno, platnost kontrol, minuty a verzi upravovaného zápisu. Pokud současně přibude jiný účastník, načte novou verzi a zopakuje pouze svou změnu. Při souběžné úpravě téhož výsledku ohlásí konflikt.

Každý účastník má ve větvi `results` samostatný soubor `events/<id>/runs/<id>.json`. Společně s ním se aktualizuje `event.json` a souhrnný `index.json` v jediném commitu. Worker čte souhrn, proto při ruční opravě musí všechny tři části souhlasit. Při obnově staršího stavu vrať příslušný commit jako celek.

Čtení a přidání nového běhu do otevřeného závodu je veřejné. **Administrace** a **Editovat** vyžadují společné heslo pořadatelů. Worker ověřuje každou chráněnou změnu. Přihlášení platí 12 hodin od přihlášení. V rámci karty přežije obnovení stránky díky dočasnému podepsanému tokenu v sessionStorage. Heslo aplikace neukládá. Pro odhlášení zvol **Administrace → Odhlásit se**. Pět otázek při mazání chrání před omylem. Jména a poznámky jsou veřejné i v historii GitHubu. Bez připojeného Workeru se zobrazí archiv pouze pro čtení.

V produkčním Workeru nastav šifrovaný Secret `ADMIN_PASSWORD_SHA256` na SHA-256 silného náhodného hesla (alespoň 96 bitů náhodnosti, UTF-8 bez koncového odřádkování, 64 malých hexadecimálních znaků). Hodnotu lze vypočítat v terminálu přes `python -c "import getpass, hashlib; print(hashlib.sha256(getpass.getpass().encode()).hexdigest())"`. Nezveřejňuj heslo ani jeho otisk. Změna otisku zneplatní dřívější přihlášení. Bez nastaveného otisku budou správcovské změny zablokované.

Samostatný náhled z disku nemění veřejná data a zůstává bez hesla. Místní simulace Workeru na portu 8767 vygeneruje vlastní heslo při spuštění.

## Obrázek běháčku

U odemčeného běháčku zapni dole **Editovat**. Na obrázku u názvu stiskni **Změnit obrázek**, vyber soubor z počítače nebo telefonu a uprav výřez tažením a posuvníkem. Po kliknutí na **Uložit obrázek** se stejná fotka objeví v detailu i přehledu. Tlačítkem **Vrátit původní ilustraci** a následným uložením můžeš obnovit krajinu.

V místním náhledu zůstává obrázek v úložišti prohlížeče. Pro společné ukládání obrázků je potřeba nasadit aktualizovaný Worker i web. Do veřejné větve `results` se ukládá jen výřez jako JPEG o velikosti 900 × 600 px v souboru `events/<id>/<sha>.jpg`. I po výměně zůstane stará fotka v historii GitHubu.

## Nasazení

1. Statický web se sestaví příkazem `python build.py`. GitHub Pages používají větev `main` a adresář `/docs`. Při změnách ulož do stejného commitu zdroje i sestavený soubor.
2. Pro Worker použij `wrangler.jsonc` a `worker.mjs`. Spusť `npx wrangler deploy` ze složky projektu v přihlášeném účtu Cloudflare. Konfigurace obsahuje omezení frekvence požadavků pro jednu IP adresu.
3. Vytvoř fine-grained token pouze pro Benaa/behacek s oprávněním Contents Read and write. Ulož ho jako šifrovaný secret `GITHUB_TOKEN` v nastavení Workeru nebo příkazem `npx wrangler secret put GITHUB_TOKEN`. Token nepatří do repozitáře ani do prohlížečového kódu. Před vypršením ho vyměň.
4. V `docs/config.js` nastav `window.BEHACEK_API` na HTTPS adresu Workeru zakončenou `/api`. Po změně spusť `python build.py`, aby se adresa vložila přímo do stránky. Výchozí povolený původ je `https://benaa.github.io`. V jiné doméně uprav proměnnou `SITE_ORIGIN` na Workeru.
5. Testy rozhraní spustíš příkazem `node test-worker.mjs` v Node.js 24. Příkaz `node mock-github.mjs --serve` vytvoří místní simulaci na [portu 8767](http://127.0.0.1:8767/). Nemění skutečné výsledky. Bez místního adresáře seed začíná s prázdným seznamem.

## Samostatný místní náhled

Následující postup se týká místního projektu s původním sešitem a vygenerovaným souborem data.js. Otevři v prohlížeči soubor **index.html** v kořenové složce. Všechny ilustrace, historické výsledky, styly i skripty jsou přímo v souboru.

Alternativou je spustit v této složce `python preview.py` a otevřít [místní náhled](http://127.0.0.1:8765/). Server poskytuje výsledný soubor HTML a tiskový plakát.

Ikonka QR v patičce vede na A4 plakát. Kód na plakátu míří na veřejnou hlavní stránku i při místním testování. Při změně veřejné adresy uprav `url` v `poster.py` a spusť `python poster.py` (vyžaduje reportlab a qrcode). PDF v adresáři docs se při sestavení zkopíruje i vedle místního náhledu.

U otevřeného běháčku se výsledky i tabulka kontrol ukážou až po kliknutí na **Zobrazit průběžné výsledky**. Po přidání běhu se objeví potvrzení se jménem, počtem kontrol a zpožděním. Odchod z detailu nebo obnovení stránky potvrzení zavře. U uzamčených běháčků se výsledky zobrazují rovnou.

## Jak vyzkoušet web

Hlavní způsob zápisu je z mobilu. Na telefonu se formulář otevře přes celou obrazovku a kontroly jsou v řadách po pěti. Při dalších úpravách ověřit zápis také na šířkách 320 a 360 px.

V tabulce kontrol ukazuje oranžový pruh cenu a zelený počet účastníků, kteří kontrolu našli. Plný zelený pruh znamená všechny účastníky. Pro cenu se jako maximum používá počet účastníků, případně o bod více, když některou kontrolu nenašel nikdo.

Dlouhá poznámka ve výsledcích se zobrazí na jednom řádku s výpustkou. Kliknutím nebo klepnutím na její buňku rozbalíš celý text a dalším ji sbalíš. Funguje i klávesou Enter nebo mezerníkem. Rozbalení nic nemění v uložených výsledcích.

Klepnutím na záhlaví seřadíš kontroly podle čísla, ceny, počtu nálezů nebo výsledku vybraného účastníka. Dalším klepnutím obrátíš směr. Volba se pamatuje zvlášť pro každý běháček v tomto prohlížeči a nemění pořadí ve výsledcích. Tlačítko **Editovat** je dole vedle **Administrace**.

Při posunu do strany zůstávají číslo, cena a počet nálezů na místě. V režimu **Editovat** mění posuvník **Šířka sloupců** všechny sloupce běžců najednou. **Přizpůsobit** rozloží sloupce do dostupné šířky. Nastavení se pamatuje pro daný běháček v tomto prohlížeči.

Tlačítko **Promítat** zobrazí jen tabulku kontrol v celém okně. Funguje i pro zamčené závody. Šířka se při spuštění přizpůsobí oknu, výška řádků velikosti plátna. Pokud je účastníků nebo kontrol příliš mnoho, tabulku lze dál posouvat. Při promítání se šířka mění jen dočasně. Tlačítko **Zpět** nebo klávesa Esc obnoví předchozí zobrazení. Pro bezpečné promítání bez úprav nejdřív ukonči editaci tlačítkem Hotovo.

Frýdlant z 1. ledna 2026 je pro zkoušení otevřený. Tabulka kontrol se otevírá jen pro čtení. Po kliknutí na **Editovat** se změny návštěv ukládají okamžitě. Tlačítkem **Hotovo** úpravy ukončíš. U zamčeného běháčku nelze změny zapnout.

Po zapnutí **Editovat** v patičce lze doplnit popis a odkazy pod počty účastníků a kontrol i před prvním doběhem. Popis se ukládá průběžně. Při prohlížení zůstává viditelný uložený text. Nový běh lze zapsat bez zapínání úprav.

V administraci dole lze přidat běháček, uzamknout jej, opět otevřít nebo smazat. Před smazáním včetně všech výsledků se zobrazuje pět otázek. Na každé lze akci zrušit. Pět položek s pouhým záznamem v kronice nemá seznam kontrol a zůstává uzavřených.

V režimu editace otevři v průběžných výsledcích **Upravit** u vybraného jména. Dole je **Smazat účastníka**. Po pěti potvrzeních zmizí celý zápis včetně návštěv, zpoždění a poznámky jen z tohoto běháčku. Při společném zápisu se odstraní výsledek všech, kdo běželi spolu. Body a pořadí ostatních se přepočítají. **Zachovat zápis** vrátí rozpracovaný formulář.

V samostatném místním náhledu se vše ukládá do místního úložiště prohlížeče. Soubor otevřený přímo z disku a náhled přes místní server mají oddělené úložiště. Obnovení dat v administraci vymaže místní zkušební zápisy a vrátí ukázková data. Původní Excel se nemění.

## Výpočet

Jeden sloupec v Excelu odpovídá jednomu účastníkovi. Při N zápisech a K návštěvách má kontrola hodnotu N + 1 − K pro každého nálezce. Nula minut znamená nulovou penalizaci. Za zpoždění 1 až 5 minut se strhne zaokrouhlená třetina N, nejméně jeden bod. Každá další minuta přidá stejnou srážku. Při rovnosti skóre účastníci sdílejí místo.

Frýdlant 31. 12. 2023 byl doplněn ze samostatného sešitu. Pro všechny závody platí stejná cena kontrol. Návštěvy vycházejí z označených kontrol, původní srážky zůstávají zachované. Při obnově nenahrazuj větev `results` výstupem z původního sešitu.

Import zachovává původní srážky a bonusy, i když se pravidla dříve lišila. Pokud je k dispozici jen srážka, zpoždění v minutách označuje pomlčka. Změna minut přepne daný zápis na nová pravidla. V sešitu je celkem 11 různých běháčků, 6 podrobných a 5 dalších v kronice.

## Údržba

- `python import_excel.py` přečte místní Běháček.xlsx pomocí openpyxl, porovná historická skóre a přepíše data.js. Pro nové zápisy přes web se nespouští.
- `node test.cjs` ověří skóre, penalizace, shodná pořadí a ochranu před nechtěnou změnou kontrol.
- `python build.py` sestaví index.html ze zdrojů. Po úpravě zdrojů ho spusť znovu.

- `node seed.mjs` vytvoří ze souboru data.js místní kopii výchozího importu. Větev results už byla založena. Nový import nesmí přepsat pozdější zápisy.
