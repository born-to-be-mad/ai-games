// Lithuanian: 3 original variants, 25 questions worth 1 point each
// (reading 15, text composition 5, language knowledge 5).
(function (root) {
  'use strict';

  const R = 'R', W = 'W', K = 'K';
  // First option / listed order is the right one; the app shuffles what the child sees.
  const one = (area, topic, q, options, hint, exp) => ({ area, topic, pts: 1, type: 'choice', q, options, ans: 0, hints: hint, exp });
  const word = (area, topic, q, accept, hint, exp, unit) => ({ area, topic, pts: 1, type: 'input', q, fields: [{ kind: 'word', ans: accept[0], accept, unit }], hints: hint, exp });
  const some = (area, topic, q, right, wrong, hint, exp) => ({ area, topic, pts: 1, type: 'checks', q, options: [...right, ...wrong], ans: right.map((_, i) => i), hints: hint, exp });
  // extra: cards that belong nowhere
  const order = (area, topic, q, items, hint, exp, extra = []) => ({ area, topic, pts: 1, type: 'order', q, items, extra, hints: hint, exp });
  const match = (area, topic, q, pairs, hint, exp, spare = []) => {
    const options = [...new Set(pairs.map(p => p[1])), ...spare];
    return { area, topic, pts: 1, type: 'match', q, left: pairs.map(p => p[0]), options, ans: pairs.map(p => options.indexOf(p[1])), hints: hint, exp };
  };
  const gaps = (topic, q, text, items, extra, hint, exp) => ({ area: W, topic, pts: 1, type: 'gap', q, gapText: text, items, extra, hints: hint, exp });
  // Case endings typed from the keyboard: stem plus [question, ending] pairs.
  const endings = (word, stem, list, exp) => ({ area: K, topic: 'Linksnių galūnės', pts: 1, type: 'input', q: `Išlinksniuok žodį <b>${word}</b>. Klaviatūra įrašyk trūkstamas galūnes.`,
    fields: list.map(([ask, e]) => ({ label: ask, pre: stem, kind: 'ending', ans: e })), hints: ['Pasakyk visą žodį garsiai: ko nėra? kam duodu? ką matau?', 'Galininko galūnėje rašoma nosinė raidė.'], exp });
  const parts = (a, b, c) => match(W, 'Pasakojimo dalys', 'Sujunk linija kiekvieną ištrauką su pasakojimo dalimi.', [[b, 'Įvykio raida'], [c, 'Pabaiga'], [a, 'Pradžia']],
    ['Pradžioje sužinome, kas, kur ir kada.', 'Pabaigoje pasakoma, kuo viskas baigėsi.'], 'Pradžia supažindina, įvykio raidoje kas nors nutinka, pabaigoje viskas išsisprendžia.');
  const odd = (list, bad, exp) => ({ area: W, topic: 'Teksto vientisumas', pts: 1, type: 'choice', q: 'Vienas sakinys šiam tekstui netinka. Kuris?', options: [list[bad], ...list.filter((_, i) => i !== bad)], keep: list, ans: 0,
    hints: ['Apie ką pasakoja visi kiti sakiniai?'], exp });
  const subject = (sentence, pairs, exp) => match(K, 'Sakinio dalys', `Rask veiksnį ir tarinį sakinyje: <b>„${sentence}“</b> Sujunk linija.`, pairs, ['Veiksnys atsako į klausimą kas?', 'Tarinys pasako, ką veiksnys veikia ar veikė.'], exp);

  const V1 = {
    t1: ['Raudona pirštinė', `Rytą Ieva rado ant suoliuko raudoną pirštinę. Pirštinė buvo maža, šlapia ir, rodės, labai liūdna.
– Tu tikriausiai pasiklydai, – tarė Ieva ir pakabino ją ant tvoros, kad visi matytų.
Per pietus pirštinė tebekabėjo. Vakare pradėjo snigti. Ieva pro langą matė, kaip vėjas tampo raudoną skudurėlį į visas puses. Mergaitė apsivilko striukę, išbėgo į kiemą ir parsinešė pirštinę namo. Padžiovino ant radiatoriaus, o tada nupiešė skelbimą ir priklijavo jį prie laiptinės durų.
Kitą rytą kažkas tyliai pabeldė. Ant slenksčio stovėjo kaimynas ponas Juozas, kuris su niekuo nesisveikindavo.
– Ji mano anūkės, – sumurmėjo jis. – Aš vakar apėjau visą parką.
Ieva padavė šiltą pirštinę. Pono Juozo veidas nušvito kaip langas, kuriame uždegė šviesą.
Nuo tos dienos jis sveikinasi pirmas.`],
    t2: ['Ežių žiemos miegas', `Rudenį ežiai daug ėda: jiems reikia sukaupti storą riebalų sluoksnį. Žiemą vabzdžių ir sliekų beveik nėra, todėl šaltąjį metą ežys pramiega.
Guoliui jis renkasi ramią vietą po krūmais, lapų ar šakų krūvoje. Miegančio ežio širdis plaka daug rečiau: ne maždaug 190, o tik apie 20 kartų per minutę. Labai nukrinta ir jo kūno temperatūra.
Pabunda ežys pavasarį, dažniausiai kovo arba balandžio mėnesį.
Kaip padėti ežiams? Rudenį palikite sodo kampe lapų krūvą. Prieš tvarkydami senas šakas patikrinkite, ar jose niekas nemiega. Neduokite ežiams pieno – nuo jo jiems skauda pilvą. Geriau padėkite lėkštutę vandens.`, [['Ilgis', '20–30 cm'], ['Spyglių', 'apie 6 000'], ['Aktyvus', 'naktį'], ['Jauniklių', 'dažniausiai 4–5']]],
    qs: [
      one(R, 'Teksto detalės', 'Kur Ieva rado pirštinę?', ['Ant suoliuko.', 'Ant tvoros.', 'Prie laiptinės durų.', 'Parke po medžiu.'],
        ['Atsakymas yra pačiame pirmame sakinyje.'], 'Pirmame sakinyje parašyta: Ieva rado pirštinę ant suoliuko. Ant tvoros ji pirštinę pakabino vėliau.'),
      order(R, 'Įvykių seka', 'Surikiuok įvykius taip, kaip jie vyko.', ['Ieva pakabino pirštinę ant tvoros.', 'Pradėjo snigti.', 'Ieva parsinešė pirštinę namo.', 'Ieva nupiešė skelbimą.', 'Pabeldė ponas Juozas.'],
        ['Ieškok laiko žodžių: rytą, per pietus, vakare, kitą rytą.', 'Skelbimą Ieva nupiešė jau namuose.'], 'Rytą pirštinė pakabinta, vakare snigo, tada Ieva ją parsinešė, padžiovino ir nupiešė skelbimą. Ponas Juozas atėjo kitą rytą.'),
      one(R, 'Priežastis ir pasekmė', 'Kodėl vakare Ieva parsinešė pirštinę namo?', ['Snigo, o vėjas pirštinę tampė į visas puses.', 'Pirštinė Ievai labai tiko.', 'Taip padaryti paprašė ponas Juozas.', 'Ieva norėjo rasti antrą pirštinę.'],
        ['Ką Ieva pamatė pro langą?'], 'Ieva pro langą pamatė sniegą ir vėją, todėl išbėgo pirštinės gelbėti.'),
      word(R, 'Teksto detalės', 'Ką Ieva priklijavo prie laiptinės durų? Įrašyk vieną žodį.', ['skelbimą', 'skelbimas', 'skelbima'],
        ['Ieškok žodžio „priklijavo“.'], 'Ieva nupiešė skelbimą ir priklijavo jį prie laiptinės durų.'),
      one(R, 'Vaizdingi posakiai', 'Ką reiškia sakinys „Pono Juozo veidas nušvito kaip langas, kuriame uždegė šviesą“?', ['Ponas Juozas labai apsidžiaugė.', 'Ponas Juozas įjungė lempą.', 'Ponas Juozas supyko.', 'Ponas Juozas pažiūrėjo pro langą.'],
        ['Tai palyginimas: tikros lempos čia nėra.', 'Kaip atrodo žmogaus veidas, kai jis gauna gerą žinią?'], 'Veidas nušvinta, kai žmogus džiaugiasi. Ponas Juozas apsidžiaugė radęs anūkės pirštinę.'),
      one(R, 'Veikėjai', 'Kaip pasikeitė ponas Juozas istorijos pabaigoje?', ['Tapo draugiškesnis.', 'Tapo piktesnis.', 'Ėmė bijoti kaimynų.', 'Visai nepasikeitė.'],
        ['Palygink: ko ponas Juozas nedarydavo anksčiau ir ką daro dabar?'], 'Anksčiau jis su niekuo nesisveikindavo, o dabar sveikinasi pirmas.'),
      one(R, 'Pagrindinė mintis', 'Kuris sakinys geriausiai nusako pagrindinę teksto mintį?', ['Net mažas geras darbas gali suartinti žmones.', 'Žiemą reikia nešioti pirštines.', 'Skelbimus reikia klijuoti tvarkingai.', 'Rastų daiktų liesti negalima.'],
        ['Pagalvok, kas pasikeitė dėl Ievos gerumo.'], 'Ieva padarė nedidelį gerą darbą, ir kaimynas tapo draugiškesnis.'),
      one(R, 'Įrodymai tekste', 'Kuris sakinys rodo, kad Ieva rūpestinga?', ['Padžiovino ant radiatoriaus.', 'Per pietus pirštinė tebekabėjo.', 'Vakare pradėjo snigti.', 'Kitą rytą kažkas tyliai pabeldė.'],
        ['Kuris sakinys pasakoja, ką gero padarė Ieva?'], 'Ieva pirštinę ne tik parsinešė, bet ir padžiovino. Taip elgiasi rūpestingas žmogus.'),
      one(R, 'Teksto tikslas', 'Ką autorius nori pasakyti antruoju tekstu?', ['Kaip ežiai žiemoja ir kaip jiems padėti.', 'Kaip prisijaukinti ežį namuose.', 'Kokie gyvūnai miega vasarą.', 'Kaip susitvarkyti sodą pavasarį.'],
        ['Prisimink teksto pavadinimą ir paskutinę pastraipą.'], 'Didžioji teksto dalis pasakoja apie ežių žiemos miegą, o pabaigoje patariama, kaip ežiams padėti.'),
      some(R, 'Teiginių tikrinimas', 'Pažymėk du teiginius, kurie atitinka tekstą.', ['Rudenį ežiai daug ėda.', 'Ežiui galima padėti vandens.'], ['Miegančio ežio širdis plaka greičiau.', 'Ežiai pabunda vasaros viduryje.'],
        ['Kiekvieną teiginį surask tekste.', 'Pasitikrink, kurį mėnesį ežiai pabunda ir kaip plaka jų širdis.'], 'Tekste rašoma, kad ežiai rudenį daug ėda ir kad jiems geriausia padėti lėkštutę vandens. Širdis plaka rečiau, o pabunda ežiai pavasarį.'),
      one(R, 'Priežastis ir pasekmė', 'Kodėl ežiai žiemą miega?', ['Žiemą beveik nėra jų maisto.', 'Žiemą jie bijo žmonių.', 'Žiemą naktys trumpos.', 'Rudenį jie pritrūksta vandens.'],
        ['Atkreipk dėmesį į žodį „todėl“ pirmoje pastraipoje.'], 'Žiemą vabzdžių ir sliekų beveik nėra, todėl ežys šaltąjį metą pramiega.'),
      word(R, 'Teksto detalės', 'Kiek maždaug kartų per minutę plaka miegančio ežio širdis? Įrašyk skaičių.', ['20', 'dvidešimt'],
        ['Tekste yra du skaičiai. Kuris tinka miegančiam ežiui?'], 'Miegančio ežio širdis plaka apie 20 kartų per minutę. 190 – kai ežys nemiega.', 'kartų'),
      one(R, 'Išvados', 'Kodėl prieš tvarkant senas šakas reikia jas patikrinti?', ['Ten gali miegoti ežys.', 'Ten gali būti pieno.', 'Šakos gali būti šlapios.', 'Ten slepiasi sliekai.'],
        ['Kur ežys renkasi guolį?'], 'Ežys guoliui renkasi lapų ar šakų krūvą, todėl jį galima netyčia sužeisti.'),
      one(R, 'Informacija lentelėje', 'Kada lengviausia sutikti ežį? Remkis lentele.', ['Naktį.', 'Vidurdienį.', 'Žiemą.', 'Per pietus.'], ['Ieškok eilutės „Aktyvus“.'], 'Lentelėje parašyta, kad ežys aktyvus naktį.'),
      one(R, 'Tekstų lyginimas', 'Kokia mintis sieja abu tekstus?', ['Svarbu pastebėti, kam reikia pagalbos.', 'Žiemą geriausia miegoti.', 'Kaimynai turi sveikintis.', 'Gyvūnams reikia pirštinių.'],
        ['Ką gero daro Ieva? Ką gero siūlo daryti antrasis tekstas?'], 'Ieva padėjo radusi pirštinę, o antrasis tekstas moko padėti ežiams.'),
      order(W, 'Teksto komponavimas', 'Įsivaizduok, kad kvieti draugą į gimtadienį. Sudėk kvietimą iš eilės. Dvi kortelės netinka.', ['Labas, Domai!', 'Kviečiu tave į savo gimtadienio šventę.', 'Ji vyks šeštadienį 14 valandą mūsų kieme.', 'Pasiimk šiltas pirštines – statysime sniego pilį.', 'Iki pasimatymo!', 'Emilija'],
        ['Kvietimas prasideda pasisveikinimu, o baigiasi vardu.', '„Ji vyks“ – kas „ji“? Šis sakinys eina po to, kuriame minima šventė.'], 'Pasisveikinimas, kvietimas, laikas ir vieta, ką pasiimti, atsisveikinimas, vardas.', ['Šiandien rašėme diktantą.', 'Ežiai žiemą miega.']),
      gaps('Rišlus tekstas', 'Nutempk į tekstą tinkamus žodžius. Dvi kortelės liks.', 'Vakar mūsų klasė keliavo į mišką. {0} mokytoja paaiškino, kaip ten elgtis. {1} ieškojome žvėrių pėdsakų. Buvo labai šalta, {2} gėrėme karštą arbatą.',
        ['Pirmiausia', 'Paskui', 'todėl'], ['nors', 'arba'],
        ['Pirmi du žodžiai rodo, kas vyko anksčiau, o kas vėliau.', 'Šalta – priežastis, karšta arbata – pasekmė.'], 'Pirmiausia mokytoja paaiškino, paskui ieškojome. Buvo šalta, todėl gėrėme arbatą.'),
      odd(['Savaitgalį su močiute kepėme bandeles.', 'Pirmiausia užminkėme tešlą.', 'Mano dviratis yra mėlynas.', 'Paskui bandeles įdėjome į orkaitę.'], 2, 'Visas tekstas pasakoja apie bandeles, o sakinys apie dviratį čia netinka.'),
      parts('Vieną rytą Matas prie durų rado dėžutę.', 'Dėžutėje kažkas sucypė. Matas atsargiai pakėlė dangtį ir pamatė kačiuką.', 'Nuo tada Matas ir kačiukas – neišskiriami draugai.'),
      match(W, 'Rašyba', 'Kokios raidės trūksta? Sujunk linija žodį su raide.', [['s_ris', 'ū'], ['p_das', 'uo'], ['b_lvė', 'u']],
        ['Pasakyk žodį lėtai. Ar balsis trumpas, ar ilgas?', 'Žodyje, kuriuo vadinamas indas sriubai virti, girdime dvibalsį.'], 'Rašome: sūris, puodas, bulvė.'),
      one(K, 'Garsai', 'Kuriame žodyje yra dvibalsis?', ['saulė', 'namas', 'medis', 'knyga'],
        ['Dvibalsiai yra: ai, au, ei, ui, ie, uo.'], 'Žodyje „saulė“ yra dvibalsis „au“.'),
      match(K, 'Kalbos dalys', 'Kuri tai kalbos dalis?', [['pirštinė', 'daiktavardis'], ['raudona', 'būdvardis'], ['pabeldė', 'veiksmažodis'], ['jis', 'įvardis']],
        ['Kas? – daiktavardis. Kokia? – būdvardis. Ką padarė? – veiksmažodis.', 'Įvardis pavaduoja vardą arba daiktavardį.'], 'Kas? pirštinė – daiktavardis. Kokia? raudona – būdvardis. Ką padarė? pabeldė – veiksmažodis. „Jis“ pavaduoja vardą – įvardis.'),
      one(K, 'Sakinių rūšys', 'Kurio sakinio gale reikia rašyti klaustuką?', ['Kur tu padėjai mano kepurę', 'Paduok man kepurę', 'Aš radau tavo kepurę', 'Mano kepurė šilta'],
        ['Kuriuo sakiniu norima ką nors sužinoti?'], '„Kur tu padėjai mano kepurę?“ – klausiamasis sakinys.'),
      subject('Vėjas draskė seną skelbimą.', [['Vėjas', 'veiksnys'], ['draskė', 'tarinys']], 'Kas draskė? Vėjas – veiksnys. Ką veikė vėjas? Draskė – tarinys.'),
      endings('sąsiuvinys', 'sąsiuvin', [['Ko?', 'io'], ['Kam?', 'iui'], ['Ką?', 'į'], ['Kuo?', 'iu'], ['Kur?', 'yje']], 'Sąsiuvinio, sąsiuviniui, sąsiuvinį, sąsiuviniu, sąsiuvinyje.'),
    ],
  };

  const V2 = {
    t1: ['Aitvaras', `Lukas visą šeštadienį gamino aitvarą. Klijavo popierių, rišo virvutę, piešė drakono akis. Sekmadienį jis užbėgo ant kalno, bet aitvaras tik pasispardė žolėje ir nukrito.
– Kvailas popierius! – supyko Lukas ir vos nesuplėšė savo darbo.
Netoliese ant akmens sėdėjo senutė Ona ir ganė ožką.
– Aitvaras ne kvailas, jis tik per sunkus, – šyptelėjo ji. – Kai buvau maža, manasis pakilo tik septintą kartą.
Lukas atsisėdo šalia. Jiedu nukirpo pusę aitvaro uodegos ir palaukė vėjo. Pirmas bandymas nepavyko. Antras – irgi. Trečią kartą virvutė įsitempė, ir drakonas šoko į dangų.
– Skrenda! – sušuko Lukas taip garsiai, kad net ožka pakėlė galvą.
Vakare jis užrašė ant aitvaro uodegos mažą skaičių: 3.
– Kad nepamirščiau, – paaiškino mamai.`],
    t2: ['Bičių šokis', `Radusi žydinčią pievą, bitė grįžta į avilį ir ima šokti. Tai ne linksmybė, o žinutė kitoms bitėms.
Jeigu gėlės auga netoli, bitė sukasi ratu. Jeigu toli, ji bėga tiesiai ir krato pilvelį, o jos takas primena aštuoniukę. Kuo ilgiau bitė krato pilvelį, tuo toliau reikia skristi. Šokio kryptis parodo, į kurią pusę nuo saulės yra gėlės.
Avilyje tamsu, todėl kitos bitės šokio nemato. Jos liečia šokėją ūseliais ir seka jai iš paskos.
Vasarą bitė darbininkė gyvena tik apie šešias savaites. Per visą gyvenimą ji pagamina mažiau negu vieną šaukštelį medaus. Todėl kiekvienas medaus stiklainis yra daugybės bičių darbas.`, [['Bičių motina', 'viena; deda kiaušinėlius'], ['Bitės darbininkės', 'tūkstančiai; renka nektarą'], ['Tranai', 'keli šimtai; nektaro nerenka']]],
    qs: [
      one(R, 'Teksto detalės', 'Ką Lukas veikė šeštadienį?', ['Gamino aitvarą.', 'Ganė ožką.', 'Leido aitvarą nuo kalno.', 'Rašė skaičius.'],
        ['Perskaityk pirmą sakinį.'], 'Šeštadienį Lukas aitvarą gamino, o leido jį sekmadienį.'),
      order(R, 'Įvykių seka', 'Surikiuok įvykius taip, kaip jie vyko.', ['Lukas nupiešė drakono akis.', 'Aitvaras nukrito į žolę.', 'Lukas ir Ona nukirpo pusę uodegos.', 'Aitvaras pakilo į dangų.', 'Lukas užrašė skaičių 3.'],
        ['Pradėk nuo šeštadienio, baik sekmadienio vakaru.', 'Uodegą nukirpo tam, kad aitvaras pakiltų.'], 'Šeštadienį Lukas piešė akis. Sekmadienį aitvaras nukrito, jam patrumpino uodegą, jis pakilo, o vakare Lukas užrašė skaičių.'),
      one(R, 'Priežastis ir pasekmė', 'Kodėl aitvaras iš pradžių nekilo?', ['Jis buvo per sunkus.', 'Nutrūko virvutė.', 'Jį sugriebė ožka.', 'Lukas pamiršo nupiešti akis.'],
        ['Ką apie aitvarą pasakė senutė Ona?'], 'Ona pasakė: „Aitvaras ne kvailas, jis tik per sunkus.“'),
      word(R, 'Teksto detalės', 'Kelintą kartą pakilo Onos aitvaras, kai ji buvo maža? Įrašyk žodį arba skaičių.', ['septintą', '7', 'septintas', 'septinta', 'septynis'],
        ['Ieškok Onos žodžių „Kai buvau maža“.'], 'Ona sakė, kad jos aitvaras pakilo tik septintą kartą.'),
      one(R, 'Vaizdingi posakiai', 'Ką reiškia posakis „drakonas šoko į dangų“?', ['Aitvaras staiga pakilo aukštyn.', 'Atskrido tikras drakonas.', 'Lukas pašoko iš džiaugsmo.', 'Danguje pasirodė debesis.'],
        ['Kas buvo nupiešta ant aitvaro?'], 'Ant aitvaro nupieštas drakonas, todėl čia drakonu vadinamas pats aitvaras.'),
      one(R, 'Veikėjai', 'Kaip keitėsi Luko nuotaika?', ['Iš pradžių pyko, paskui džiaugėsi.', 'Iš pradžių džiaugėsi, paskui pyko.', 'Visą laiką liūdėjo.', 'Visą laiką bijojo.'],
        ['Palygink, ką Lukas sušuko po pirmo ir po paskutinio bandymo.'], '„Kvailas popierius!“ – supyko Lukas. „Skrenda!“ – džiaugėsi jis vėliau.'),
      one(R, 'Pagrindinė mintis', 'Ko Lukas nenorėjo pamiršti, kai užrašė skaičių 3?', ['Kad verta bandyti dar kartą.', 'Kad turi tris aitvarus.', 'Kad namo grįžo trečią valandą.', 'Kad ožka pakėlė galvą tris kartus.'],
        ['Kelintas bandymas pavyko?'], 'Aitvaras pakilo trečią kartą. Skaičius primins Lukui, kad nereikia pasiduoti.'),
      some(R, 'Veikėjai', 'Pažymėk du žodžius, kurie geriausiai apibūdina senutę Oną.', ['draugiška', 'išmintinga'], ['pikta', 'tingi'], ['Ar Ona pasijuokė iš Luko, ar padėjo?'], 'Ona šypsojosi, padėjo Lukui ir davė gerą patarimą.'),
      one(R, 'Teksto esmė', 'Kodėl bitė avilyje šoka?', ['Praneša, kur rado gėlių.', 'Nori sušilti.', 'Džiaugiasi pavasariu.', 'Gąsdina kitas bites.'],
        ['Kam skirta šokio žinutė?'], 'Šokis – žinutė kitoms bitėms, kur yra žydinti pieva.'),
      match(R, 'Teksto detalės', 'Susiek, ką apie bičių šokį sako tekstas.', [['Bitė sukasi ratu.', 'Gėlės auga netoli.'], ['Kiek ilgai bitė krato pilvelį.', 'Rodo atstumą iki gėlių.'], ['Šokio kryptis.', 'Rodo, į kurią pusę skristi.'], ['Bitės liečia šokėją ūseliais.', 'Taip jos supranta šokį tamsoje.']],
        ['Atsakymai yra antroje ir trečioje pastraipose.', 'Ieškok žodžių „kuo ilgiau“ ir „kryptis“.'], 'Ratas – gėlės netoli. Kuo ilgiau krato pilvelį, tuo toliau skristi. Kryptis rodo pusę. Tamsoje bitės šokį jaučia ūseliais.'),
      one(R, 'Priežastis ir pasekmė', 'Kodėl kitos bitės šokio nemato?', ['Avilyje tamsu.', 'Jos miega.', 'Šokėja per maža.', 'Jos yra pievoje.'],
        ['Rask žodį „todėl“ trečioje pastraipoje.'], 'Avilyje tamsu, todėl bitės šokio nemato, o jaučia jį ūseliais.'),
      word(R, 'Teksto detalės', 'Kiek maždaug savaičių vasarą gyvena bitė darbininkė? Įrašyk skaičių.', ['6', 'šešias', 'šešios', 'sesias'],
        ['Atsakymas yra paskutinėje pastraipoje.'], 'Vasarą bitė darbininkė gyvena apie šešias savaites.', 'sav.'),
      one(R, 'Teiginių tikrinimas', 'Kuris teiginys <b>neatitinka</b> teksto?', ['Viena bitė per vasarą pripildo stiklainį medaus.', 'Tolimas gėles rodo į aštuoniukę panašus takas.', 'Bitės liečia šokėją ūseliais.', 'Bitė šoka grįžusi į avilį.'],
        ['Tris teiginius tekste rasi, vieno – ne.', 'Kiek medaus pagamina viena bitė?'], 'Viena bitė pagamina mažiau negu šaukštelį medaus, todėl stiklainio pripildyti negali.'),
      one(R, 'Informacija lentelėje', 'Kas avilyje deda kiaušinėlius? Remkis lentele.', ['Bičių motina.', 'Bitės darbininkės.', 'Tranai.', 'Visos bitės.'], ['Ieškok lentelėje žodžio „kiaušinėlius“.'], 'Lentelėje parašyta, kad kiaušinėlius deda bičių motina.'),
      one(R, 'Tekstų lyginimas', 'Kokia mintis sieja abu tekstus?', ['Geram rezultatui reikia daug pastangų.', 'Skristi gali tik paukščiai.', 'Vasarą reikia ilsėtis.', 'Šokti moka visi gyvūnai.'],
        ['Kiek kartų bandė Lukas? Kiek bičių reikia stiklainiui medaus?'], 'Lukas bandė kelis kartus, o medaus stiklainiui reikia daugybės bičių darbo.'),
      order(W, 'Teksto komponavimas', 'Įsivaizduok, kad aiškini draugei, kaip pasodinti pupelę. Sudėk nurodymus iš eilės. Dvi kortelės netinka.', ['Paimk vazonėlį ir pripilk į jį žemių.', 'Pirštu padaryk žemėje duobutę.', 'Įdėk į duobutę pupelę ir užberk ją žemėmis.', 'Palaistyk ir pastatyk vazonėlį ant palangės.', 'Po savaitės pamatysi pirmąjį daigą.'],
        ['Kur daryti duobutę, jei vazonėlis dar tuščias?', 'Laistoma tada, kai pupelė jau žemėje.'], 'Žemės, duobutė, pupelė, laistymas ir tik po savaitės – daigas.', ['Vakar visą dieną lijo.', 'Pupelių sriubą verda močiutė.']),
      gaps('Rašyba', 'Nutempk į tekstą taisyklingai parašytus žodžius. Trys kortelės liks.', 'Vakar prie ežero mačiau didelę {0}. Ji ramiai {1} palei krantą. Aš {2} ją nufotografuoti.',
        ['gulbę', 'plaukė', 'norėjau'], ['gulbe', 'plaukę', 'noriejau'],
        ['Mačiau ką? Galininko galūnėje rašoma nosinė raidė.', 'Ką veikė? Būtojo laiko galūnė yra -ė.'], 'Mačiau (ką?) gulbę. Ji (ką veikė?) plaukė. Aš norėjau – po „r“ girdime ilgą „ė“.'),
      odd(['Mūsų kieme auga sena liepa.', 'Vasarą jos žiedai skaniai kvepia.', 'Prie liepos zvimbia bitės.', 'Rytoj rašysime matematikos testą.'], 3, 'Visas tekstas pasakoja apie liepą, o testas su ja nesusijęs.'),
      parts('Kartą Rūta su tėčiu išplaukė valtimi į ežerą.', 'Staiga pakilo vėjas, ir irklas įkrito į vandenį. Rūta spėjo jį sugriebti.', 'Vakare visa šeima juokdamasi klausėsi jų nuotykio.'),
      one(W, 'Mandagus prašymas', 'Kuris sakinys tinka mandagiai paprašyti mokytojos pagalbos?', ['Ar galėtumėte dar kartą paaiškinti užduotį?', 'Paaiškinkit greičiau!', 'Ei, aš nieko nesuprantu!', 'Kas čia per nesąmonė?'],
        ['Kreipdamiesi į suaugusįjį vartojame „jūs“.'], 'Mandagiai prašome klausimu ir kreipiamės „jūs“.'),
      one(K, 'Garsai ir raidės', 'Kuriame žodyje dvi raidės žymi vieną garsą?', ['chalatas', 'stalas', 'vėjas', 'lapė'],
        ['Prisimink raides, kurios rašomos poromis: ch, dz, dž.'], 'Žodyje „chalatas“ dvi raidės „ch“ žymi vieną garsą.'),
      match(K, 'Linksniai', 'Kuris tai linksnis?', [['aitvaras', 'vardininkas'], ['aitvaro', 'kilmininkas'], ['aitvarui', 'naudininkas'], ['aitvarą', 'galininkas']],
        ['Klausk: kas? ko? kam? ką?', 'Klausimai eina ta pačia tvarka: vardininkas, kilmininkas, naudininkas, galininkas.'], 'Kas? aitvaras – vardininkas. Ko? aitvaro – kilmininkas. Kam? aitvarui – naudininkas. Ką? aitvarą – galininkas.'),
      one(K, 'Žodžio dalys', 'Kuris žodis turi priešdėlį?', ['nubėgo', 'kalnas', 'popierius', 'žolė'],
        ['Priešdėlis yra žodžio pradžioje, prieš šaknį.', 'Kurį žodį gali pasakyti ir be pirmos dalies?'], 'nu-bėgo: „nu-“ yra priešdėlis, nes yra ir žodis „bėgo“.'),
      subject('Senutė ganė baltą ožką.', [['Senutė', 'veiksnys'], ['ganė', 'tarinys']], 'Kas ganė? Senutė – veiksnys. Ką veikė senutė? Ganė – tarinys.'),
      some(K, 'Veiksmažodžio laikai', 'Pažymėk tris veiksmažodžius, kurie pasako, kas jau įvyko vieną kartą.', ['užbėgo', 'nukrito', 'nukirpo'], ['bėga', 'kris', 'kirpdavo', 'šokti'],
        ['Klausk: ką padarė?', 'Žodžiai su „-davo“ rodo, kad veiksmas kartojosi.'], 'Ką padarė? Užbėgo, nukrito, nukirpo – būtasis kartinis laikas.'),
    ],
  };

  const V3 = {
    t1: ['Tyli mergaitė', `Į mūsų klasę atėjo nauja mergaitė, vardu Sofija. Ji atsisėdo prie lango ir nepratarė nė žodžio.
– Ji išdidi, – pašnibždėjo Tadas.
Aš irgi taip pagalvojau. Per pertrauką Sofija stovėjo viena ir kažką piešė į mažą sąsiuvinį.
Trečiadienį man iš rankų iškrito penalas, ir pieštukai pabiro po visą klasę. Visi juokėsi. Tik Sofija atsiklaupė ir padėjo juos surinkti. Tada iš jos sąsiuvinio iškrito lapelis. Jame buvo nupiešta visa mūsų klasė: Tadas su kamuoliu, mokytoja su akiniais ir aš su savo kreivu kaspinu. Po kiekvienu piešiniu buvo užrašytas vardas.
– Aš dar blogai kalbu lietuviškai, – tyliai pasakė ji. – Todėl mokausi vardų.
Man užkaito ausys.
– Nori, padėsiu mokytis? – paklausiau.
Sofija pirmą kartą nusišypsojo.`],
    t2: ['Paukštis, kuris kalba snapu', `Baltasis gandras – nacionalinis Lietuvos paukštis. Kovo 25 dieną švenčiame Gandrines: maždaug tuo metu gandrai grįžta iš Afrikos. Kelionė ilga – apie 10 000 kilometrų. Skrisdami gandrai taupo jėgas: išskleidžia sparnus ir sklendžia šiltame ore.
Gandras beveik neturi balso. Sveikindamasis jis atlošia galvą ir kalena snapu. Šis garsas girdimas iš toli.
Į tą patį lizdą gandrai dažnai grįžta daug metų ir kasmet jį taiso. Todėl senas lizdas gali sverti kelis šimtus kilogramų! Jo šakose neretai įsikuria ir žvirbliai.
Gandrai ėda varles, peles, sliekus ir vabzdžius. Jiems reikia drėgnų pievų. Jeigu pievos išdžiūsta, gandrams sunku išmaitinti jauniklius.`, [['Ūgis', 'apie 1 m'], ['Išskleisti sparnai', 'apie 2 m'], ['Kiaušinių', 'dažniausiai 3–5'], ['Peri', 'abu tėvai, apie mėnesį']]],
    qs: [
      one(R, 'Pasakotojas', 'Kas pasakoja šią istoriją?', ['Sofijos klasės draugė.', 'Tadas.', 'Mokytoja.', 'Pati Sofija.'],
        ['Kas piešinyje pavaizduotas žodžiu „aš“?', 'Atkreipk dėmesį į kaspiną.'], 'Pasakotoja sako „aš su savo kreivu kaspinu“ ir „į mūsų klasę“, taigi ji – Sofijos klasės draugė.'),
      order(R, 'Įvykių seka', 'Surikiuok įvykius taip, kaip jie vyko.', ['Sofija atsisėdo prie lango.', 'Pabiro pieštukai.', 'Iškrito lapelis su piešiniu.', 'Pasakotoja pasiūlė padėti mokytis.', 'Sofija nusišypsojo.'],
        ['Pradėk nuo pirmos Sofijos dienos klasėje.', 'Lapelis iškrito, kai Sofija rinko pieštukus.'], 'Sofija atėjo ir atsisėdo, vėliau pabiro pieštukai, iškrito lapelis, pasakotoja pasiūlė pagalbą, ir Sofija nusišypsojo.'),
      one(R, 'Priežastis ir pasekmė', 'Kodėl Sofija iš pradžių nekalbėjo?', ['Ji dar blogai mokėjo lietuviškai.', 'Ji buvo išdidi.', 'Jai skaudėjo gerklę.', 'Ji pyko ant Tado.'],
        ['Ką Sofija pati apie tai pasakė?'], 'Sofija paaiškino: „Aš dar blogai kalbu lietuviškai.“ Išdidi ji pasirodė tik kitiems.'),
      word(R, 'Teksto detalės', 'Kurią savaitės dieną pabiro pieštukai? Įrašyk vieną žodį.', ['trečiadienį', 'trečiadienis', 'treciadieni', 'treciadienis'],
        ['Ieškok sakinio apie penalą.'], 'Penalas iškrito trečiadienį.'),
      one(R, 'Vaizdingi posakiai', 'Ką reiškia posakis „man užkaito ausys“?', ['Pasidarė gėda.', 'Pasidarė linksma.', 'Klasėje buvo karšta.', 'Suskaudo ausis.'],
        ['Ką pasakotoja anksčiau blogai pagalvojo apie Sofiją?'], 'Pasakotojai pasidarė gėda, kad Sofiją laikė išdidžia.'),
      one(R, 'Veikėjai', 'Kokia iš tikrųjų buvo Sofija?', ['Drovi, bet geraširdė.', 'Išdidi ir pikta.', 'Tingi ir neatidi.', 'Triukšminga ir linksma.'],
        ['Ką Sofija padarė, kai visi kiti juokėsi?'], 'Ji kalbėjo tyliai, bet vienintelė padėjo surinkti pieštukus.'),
      one(R, 'Pagrindinė mintis', 'Kuris sakinys geriausiai nusako pagrindinę teksto mintį?', ['Neskubėk spręsti apie žmogų, kol jo nepažįsti.', 'Per pertraukas reikia piešti.', 'Penalą reikia laikyti tvirtai.', 'Prie lango sėdėti geriausia.'],
        ['Palygink, ką vaikai manė apie Sofiją pradžioje ir ką sužinojo vėliau.'], 'Vaikai manė, kad Sofija išdidi, bet suklydo.'),
      one(R, 'Teksto detalės', 'Kaip Sofija nupiešė Tadą?', ['Su kamuoliu.', 'Su akiniais.', 'Su kaspinu.', 'Su penalu.'], ['Ieškok sakinio, kuriame išvardyta visa klasė.'], 'Lapelyje buvo „Tadas su kamuoliu“. Akinius turėjo mokytoja, kaspiną – pasakotoja.'),
      one(R, 'Teksto esmė', 'Kodėl antrasis tekstas pavadintas „Paukštis, kuris kalba snapu“?', ['Gandras bendrauja kalendamas snapu.', 'Gandras snapu taiso lizdą.', 'Gandras gražiai gieda.', 'Gandras moka žmonių kalbą.'],
        ['Perskaityk antrą pastraipą.'], 'Gandras beveik neturi balso, todėl sveikinasi kalendamas snapu.'),
      some(R, 'Teiginių tikrinimas', 'Pažymėk du teiginius, kurie atitinka tekstą.', ['Gandrai grįžta iš Afrikos.', 'Gandrai ėda vabzdžius.'], ['Kasmet gandrai stato visai naują lizdą.', 'Skrisdami gandrai be perstojo plasnoja sparnais.'],
        ['Kiekvieną teiginį surask tekste.', 'Ką reiškia „sklendžia“?'], 'Gandrai grįžta iš Afrikos ir ėda vabzdžius. Lizdą jie taiso seną, o skrisdami sklendžia išskleistais sparnais.'),
      one(R, 'Priežastis ir pasekmė', 'Kodėl senas gandrų lizdas toks sunkus?', ['Gandrai jį kasmet taiso ir papildo.', 'Jame gyvena daug paukščių.', 'Jis pastatytas iš akmenų.', 'Jame kaupiamas maistas.'],
        ['Rask žodį „todėl“ trečioje pastraipoje.'], 'Gandrai grįžta į tą patį lizdą ir kasmet jį taiso, todėl jis vis sunkėja.'),
      word(R, 'Teksto detalės', 'Kiek maždaug kilometrų gandrai skrenda iš Afrikos? Įrašyk skaičių.', ['10000', '10 000', 'dešimt tūkstančių'],
        ['Skaičius yra pirmoje pastraipoje.'], 'Kelionė – apie 10 000 kilometrų.', 'km'),
      one(R, 'Išvados', 'Kas atsitiktų, jeigu išdžiūtų visos pievos aplink lizdą?', ['Jaunikliams trūktų maisto.', 'Lizdas taptų lengvesnis.', 'Gandrai pradėtų giedoti.', 'Gandrai pamirštų kelią į Afriką.'],
        ['Kur gyvena varlės ir sliekai?'], 'Drėgnose pievose gandrai randa maisto. Joms išdžiūvus sunku išmaitinti jauniklius.'),
      one(R, 'Informacija lentelėje', 'Kas peri gandrų kiaušinius? Remkis lentele.', ['Abu tėvai.', 'Tik motina.', 'Tik tėvas.', 'Vyresni jaunikliai.'], ['Ieškok eilutės „Peri“.'], 'Lentelėje parašyta, kad peri abu tėvai.'),
      one(R, 'Tekstų lyginimas', 'Kokia mintis sieja abu tekstus?', ['Bendrauti galima ne tik žodžiais.', 'Visi turi mokėti piešti.', 'Pavasarį prasideda kelionės.', 'Lizdas yra geriausi namai.'],
        ['Kaip savo mintis parodė Sofija? Kaip sveikinasi gandras?'], 'Sofija bendravo piešiniais ir gerais darbais, o gandras – kalendamas snapu.'),
      order(W, 'Teksto komponavimas', 'Įsivaizduok, kad iš stovyklos rašai laišką seneliams. Sudėk laišką iš eilės. Dvi kortelės netinka.', ['Labas, močiute ir seneli!', 'Rašau jums iš vasaros stovyklos prie ežero.', 'Vakar čia plaukiojome baidarėmis.', 'Po plaukimo kepėme duoną ant laužo.', 'Grįšiu penktadienį ir viską papasakosiu.', 'Jūsų Benas'],
        ['Laiškas prasideda pasisveikinimu, o baigiasi parašu.', 'Žodis „čia“ tinka tik tada, kai vieta jau paminėta.'], 'Pasisveikinimas, iš kur rašau, kas vyko, kas po to, kada grįšiu, parašas.', ['Parduodu beveik naują dviratį.', 'Gandras turi ilgą snapą.']),
      gaps('Žodžių formos', 'Nutempk į tekstą tinkamas žodžių formas. Trys kortelės liks.', 'Kitą savaitę mūsų klasė rengs {0}. Mes pardavinėsime {1}, sausainius ir atvirukus. Už surinktus pinigus {2} paukščiams lesyklą.',
        ['mugę', 'pyragus', 'nupirksime'], ['mugė', 'pyragai', 'nupirkome'],
        ['Rengs ką? Pardavinėsime ką?', 'Kada tai vyks: jau įvyko ar dar tik bus?'], 'Rengs (ką?) mugę, pardavinėsime (ką?) pyragus. Tai bus kitą savaitę, todėl – nupirksime.'),
      odd(['Žiemą pastatėme lesyklą paukščiams.', 'Mano sesuo groja smuiku.', 'Pirmosios atskrido zylės.', 'Jos lesė saulėgrąžas ir lašinukus.'], 1, 'Visas tekstas pasakoja apie lesyklą ir paukščius, o smuikas čia netinka.'),
      parts('Šeštadienio rytą Emilis išėjo pasivaikščioti su šunimi.', 'Parke šuo nutrūko nuo pavadėlio ir nubėgo prie tvenkinio. Emilis ilgai jį šaukė.', 'Namo jie grįžo kartu, abu šlapi, bet laimingi.'),
      one(W, 'Didžiosios raidės', 'Kuriame sakinyje visos didžiosios raidės parašytos taisyklingai?', ['Vasarą Benas važiavo į Palangą.', 'Vasarą benas važiavo į Palangą.', 'Vasarą Benas važiavo į palangą.', 'Vasarą Benas Važiavo į Palangą.'],
        ['Didžiąja raide rašome sakinio pradžią, vardus ir vietovių pavadinimus.'], 'Benas – vardas, Palanga – miestas. Žodis „važiavo“ sakinio viduryje rašomas mažąja raide.'),
      one(K, 'Garsai', 'Kuriame žodyje yra mišrusis dvigarsis?', ['varlė', 'pieva', 'lizdas', 'snapas'],
        ['Mišrusis dvigarsis – balsis a, e, i, u ir l, m, n, r tame pačiame skiemenyje.', 'Skiemenuok žodžius.'], 'var-lė: skiemenyje „var“ yra mišrusis dvigarsis „ar“. Žodyje „pieva“ – dvibalsis „ie“.'),
      match(K, 'Žodžio dalys', 'Kuri tai žodžio dalis?', [['<u>už</u>rašė', 'priešdėlis'], ['<u>lizd</u>elis', 'šaknis'], ['lizd<u>el</u>is', 'priesaga'], ['lizdel<u>is</u>', 'galūnė']],
        ['Galūnė keičiasi linksniuojant: lizdelis, lizdelio.', 'Priešdėlis yra prieš šaknį, priesaga – po šaknies.'], 'už- priešdėlis, lizd- šaknis, -el- priesaga, -is galūnė.'),
      one(K, 'Sakinių rūšys', 'Kuris sakinys skatinamasis?', ['Nupiešk man gandrą.', 'Gandras stovi pievoje.', 'Ar matei gandrą?', 'Vakar piešėme gandrą.'],
        ['Skatinamuoju sakiniu prašoma, liepiama arba patariama.'], '„Nupiešk man gandrą.“ – prašoma ką nors padaryti.'),
      one(K, 'Skyryba', 'Kuriame sakinyje kableliai parašyti taisyklingai?', ['Gandrai ėda varles, peles ir vabzdžius.', 'Gandrai ėda varles peles ir vabzdžius.', 'Gandrai ėda varles, peles, ir vabzdžius.', 'Gandrai, ėda varles, peles ir vabzdžius.'],
        ['Vardijami žodžiai skiriami kableliais.', 'Ar prieš vieną jungtuką „ir“ reikia kablelio?'], 'Vardijant dedamas kablelis, bet prieš vienintelį „ir“ jo nereikia.'),
      some(K, 'Giminiški žodžiai', 'Pažymėk tris giminiškus žodžius, tai yra žodžius su ta pačia šaknimi.', ['piešinys', 'piešėja', 'nupiešti'], ['pietūs', 'pieva', 'pienas'],
        ['Giminiški žodžiai panašūs ne tik raidėmis, bet ir reikšme.', 'Kurie žodžiai susiję su piešimu?'], 'Šaknis „pieš-“: piešinys, piešėja, nupiešti.'),
    ],
  };

  const VARIANTS = [V1, V2, V3];

  function buildLit(variant, seed) {
    const v = VARIANTS[(variant - 1) % VARIANTS.length], r = root.NMPP.rng(seed * 6151 + variant), out = [];
    v.qs.forEach((q, i) => {
      // The text first gets a page of its own, so reading time is measured separately.
      if (i === 0 || i === 8) out.push({ id: `T${i ? 2 : 1}`, type: 'text', area: R, topic: i ? 'Antras tekstas' : 'Pirmas tekstas', pts: 0, text: i ? v.t2 : v.t1 });
      const o = { ...q, id: `L${i + 1}` };
      if (q.area === R) o.text = i < 8 ? v.t1 : v.t2;
      if (q.keep) { o.options = q.keep; o.ans = q.keep.indexOf(q.options[0]); }
      else if (q.type === 'choice') { o.options = r.shuffle(q.options); o.ans = o.options.indexOf(q.options[0]); }
      if (q.type === 'checks' || q.type === 'match') { o.options = r.shuffle(q.options); o.ans = q.ans.map(a => o.options.indexOf(q.options[a])); }
      if (q.type === 'order' || q.type === 'gap') o.shuffled = r.shuffle([...q.items, ...q.extra].map((_, k) => k));
      out.push(o);
    });
    return out;
  }

  root.NMPP = Object.assign(root.NMPP || {}, { buildLit, LIT_VARIANTS: VARIANTS.length });
})(typeof window === 'undefined' ? globalThis : window);
