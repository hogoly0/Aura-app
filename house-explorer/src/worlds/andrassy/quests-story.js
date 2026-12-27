// The stories that lead the visitor through the street. Data only; the engine is quests.js.
// QUESTS = the main thread, one small lantern per place: a new entry is a new lantern, a new globe on the great lamp and a new number in every text ({N} = number in words, {n} = the same with a capital letter).
// THREADS = further threads across several houses, chapter by chapter; needs = id of the story that has to be done before.
// step: t = talk (say, ask) | use (ids of things to do, '*' at the end = prefix; not = verb that does not count) | go (room) | light (at = where the flame hangs)
// text = what the capsule and the journal show; after = words that follow the step
export const IGNAC = { id: 'ignac', name: 'Ignác bácsi', at: [1.75, 0.05, 12.35], r: 1.9, k: 3, c: ['#3a3f3a', '#2b2826', '#e6b592', '#d8d2c6'] };
export const LAMP = [0.4, 0.05, 12.9];
const talk = (text, say, o = {}) => ({ t: 'talk', text, say, ...o }), use = (text, ids, after, o = {}) => ({ t: 'use', text, ids: [ids].flat(), after, ...o }), go = (text, room, after) => ({ t: 'go', text, room, after }), light = (text, at) => ({ t: 'light', text, at });
/** talk with somebody else than the one the story belongs to: the id of the story they come from */
const ask = (who, text, say, o = {}) => ({ t: 'talk', who, text, say, ...o });

export const PROLOG = { id: 'prolog', title: 'Az utolsó lámpagyújtó', place: 'Fasor, a 63. előtt', npc: IGNAC, xp: 20, steps: [
  talk('Szólj a kalapos öregúrhoz a fasorban', ['Jó napot! Lámpás Ignác. Hatvan évig én gyújtottam meg minden este ezt a nagy utcai lámpát.', '{n} gömbje van, de most sötét. A meggyújtásához {N} kis réz lámpás kell. Mindegyiket más-más helyen őrzi valaki.', 'A lábam már nem viszi az emeleteket. Végigjárná a házakat, és összeszedné őket? Ha mind megvan, kivilágítjuk az egész utcát.'], { ask: { q: 'Elindul értük?', a: [['Elindulok!', true, 'Tudtam én! Kezdje itt szemben, az antikváriumban. Lili már várja.'], ['Hogy találom meg őket?', false, 'A kis iránytű mindig mutatja a következő helyet. A naplóban bármelyik házat előre veheti.']] } })] };

export const QUESTS = [
  { id: 'konyv', title: 'A könyv, ami nem eladó', place: '63., Fasor Antikvárium', door: 'antik', npc: { id: 'lili', name: 'Lili, az antikvárius', at: [-5.04, 0, -3.04], r: 2.6, k: 2 }, steps: [
    talk('Keresd meg Lilit az antikváriumban', ['Szóval Ignác bácsi küldte! A kis lámpás itt van a házban, de a nagyapám egy könyvvel rejtette el az útját.', 'A belső olvasószobában, a dohányzóasztalon nyitva hagyta a csillagászati könyvét. Lapozzon bele!']),
    use('Olvass bele a nyitott könyvbe az olvasószobában', 'k-konyv3', 'Csillagok Budapest felett. Lili kérdezni fog belőle.'),
    talk('Menj vissza Lilihez', ['Na, elolvasta? Akkor egy kérdés, ahogy a nagyapám szerette.'], { ask: { q: 'Melyik épület tetejére mutat nyári estéken a Göncölszekér rúdja?', a: [['A Terror Házára', false, 'Ó, nem. Nézze meg még egyszer az első oldalt.'], ['Az Operára', true, 'Az Operára! Nagyapám premier után mindig dobostortát evett a szomszéd cukrászdában. Kezdje ott.'], ['A Zeneakadémiára', false, 'Közel jár, de nem az. Az első oldalon van.']] } }),
    use('Kóstold meg a dobostortát a Hársfa Cukrászdában', ['c-torta0', 'c-torta4'], 'A tányér alatt cédula: „A víz mellett világít, az udvar végében.”'),
    light('Keresd meg a kis lámpást az udvari falikútnál', [-2.28, 0, -23.4])] },
  { id: 'hang', title: 'Hang a lépcsőházban', place: '63., I. emelet és penthouse', npc: { id: 'szendrey', name: 'Szendrey tanárnő', at: [8.44, 4.8, -2.86], r: 2.2, k: 1 }, steps: [
    use('Csengess be Szendrey tanárnőhöz az első emeleten', 'l-csengo1', 'Bentről kiszólnak: „Nyitva van, jöjjön csak!”'),
    talk('Keresd meg a tanárnőt a zongoraszobában', ['Hallgassa csak! Este hatkor három hang szól a lépcsőházban. Egy ütem, egy akkord, és egy, amit sosem találtam meg.', 'Indítsa el a metronómot, és üljön a zongorához. Hátha a harmadik felel rá.']),
    use('Indítsd el a metronómot', 'b1-metronom', 'Tikk, takk. Ez az első hang.'), use('Játssz a zongorán', 'b1-zongora', 'Valahol fent üveg csendült. A harmadik hang a tetőről jön!'),
    go('Menj fel lifttel a penthouse-ba', 'c3party', 'A csengés odakintről, a teraszról szól.'), light('Keresd meg a kis lámpást a tetőteraszon', [-8.08, 13.95, -1.54])] },
  { id: 'villa', title: 'Bál után', place: '65., Partivilla', npc: { id: 'vilma', name: 'Vilma, a háziasszony', at: [21.34, 4.8, -7.86], r: 2.6, k: 2 }, steps: [
    talk('Keresd meg Vilmát a pezsgőbárnál', ['Isten hozta! A kis lámpás nálunk van, de a legutóbbi bálon valaki eldugta, és a nyomokat is szétszórta.', 'Indítson zenét a nagyszalonban, attól mindenkinek kiváló ötletei lesznek.']),
    use('Tegyél fel egy lemezt a nagyszalonban', 'dj2', 'A tasakon ceruzával: „Folytatás a könyvek közt, egy emelettel feljebb.”'), use('Vegyél le egy könyvet a galéria könyvtárában', 'v-konyv', 'Két lap közt mozijegy lapul, mára szól!'),
    use('Vetítsd le a filmet a villa mozijában', 'v-mozi', 'Az utolsó képkockán a hősnő a medence partjára tesz valami fényeset.'), light('Keresd meg a kis lámpást a medencénél', [25.6, 4.8, -12])] },
  { id: 'festo', title: 'Kormos tudja', place: '61., Festőház', npc: { id: 'pal', name: 'Pál, a festő', at: [-29.32, 5, -2.8], r: 0.6, k: 6 }, steps: [
    talk('Keresd meg Pált a műteremben', ['Vigyázzon, friss a festék! A kis lámpást? Három napja festem, és tegnap eltűnt.', 'Csak Kormos volt itt, a macska. Barátkozzon össze vele. Aztán nézze meg a sötétkamrát, hátha a gépem elkapta.']),
    use('Simogasd meg Kormost', 'a61macska', 'Kormos dorombol. A bundáján egy csipet szökőkútmoha.'), use('Hívj elő egy képet a sötétkamrában (előbb vörös fény kell)', 'a61foto', 'A képen egy macska, egy szökőkút és egy apró fény. Ez a télikert!', { not: 'előbb' }),
    light('Keresd meg a kis lámpást a télikertben', [-23.02, 5, -12.66])] },
  { id: 'botan', title: 'Ami éjjel nyílik', place: '59., a botanikus lakása', npc: { id: 'botanikus', name: 'Dr. Sulyok, a botanikus', at: [-35.32, 4.9, -11.45], r: 0, k: 6, there: true }, steps: [
    talk('Keresd meg a botanikust a dolgozójában', ['Suttogjon, kérem, épp csírázik valami! A kis lámpás melegét a növényeim bizony megszerették.', 'Azt mondják, a fény ott van, ahol a legtöbb a pollen. Nézzen bele a mikroszkópomba.']),
    use('Nézz bele a mikroszkópba', 'g59mikro', 'Narancsvirágpor, egészen friss.'), use('Adj salátát Teklának, a teknősnek', 'g59teknos', 'Tekla komótosan a citrusfák felé fordul.'),
    use('Ébreszd fel a szentjánosbogarakat az üvegburák alatt', 'g59bura', 'A bogarak egyszerre villannak, mintha válaszolna nekik valami.'), light('Keresd meg a kis lámpást a Narancsházban', [-51.2, 4.9, -1.58])] },
  { id: 'diak', title: 'Vizsga előtti éjszaka', place: '62., diákalbérlet', npc: { id: 'livia', name: 'Lívia, a vendégdiák', at: [-14.88, 4.8, 49.72], r: 2.6, k: 2, c: ['#4f6b5a', '#2f3a4a', '#f0c7a6', '#5a3a24'] }, steps: [
    talk('Keresd meg Líviát a közös konyhában', ['Szia! A kis lámpás? Annál tanultunk egész éjjel, amikor elment az áram.', 'Elmondom, hol van, de előbb segíts: a tésztavíz még hideg, és Margit néni sem kapta meg a kölcsönkért hagymáját.']),
    use('Tedd fel a tésztavizet', 'dfoz', 'Fő a víz. Az illat kicsábítja a lakókat.'), use('Csengess be Margit nénihez a függőfolyosón', 'dmargit', 'Margit néni: „Kedveském, a lámpásukat a cica őrzi az udvaron.”'),
    use('Simogasd meg Nokedlit az udvaron', 'dcica', 'Nokedli nyújtózik egyet, és az udvar hátsó végébe néz.'), light('Keresd meg a kis lámpást az üvegtetős udvarban', [-19.72, 0, 58.84])] },
  { id: 'csillag', title: 'Levél a csillagok közül', place: '62., a régiséggyűjtő lakása', npc: { id: 'julia', name: 'Júlia, az unokahúg', at: [-20.68, 9.2, 48.26], r: 1.2, k: 1 }, steps: [
    talk('Keresd meg Júliát az óraszobában', ['Maga is hallja? Ennyi óra, és egyik sem mutat ugyanannyit. Ottokár bácsi így szerette.', 'A kis lámpás az övé volt, Emíliáé, akinek a keringőt írták. Kezdje a levéllel az asztalon.']),
    use('Olvasd el a levelet az asztalon', 'drlevel', 'Ottokár mindent Emíliára bízott. Az arcképe a szalonban lóg.'), use('Nézd meg közelről Hajnal Emília arcképét', 'dremilia', 'Egy csillag van a gyöngysorán, a gramofon felé fordulva.'),
    use('Szólaltasd meg az Emília-keringőt a gramofonon', 'drgramofon', 'Az első ütemre fény gyúl a szalon sarkában.'), light('Keresd meg a kis lámpást a szalonban', [-11.96, 9.2, 46.38])] },
  { id: 'okos', title: 'A ház, amelyik mindent tud', place: '64., okosotthon', npc: { id: 'vera', name: 'Vera, a mérnök', at: [-1.6, 5, 48.74], r: 0.4, k: 1, c: ['#d9d2c4', '#2f3440', '#f0c7a6', '#6b4a2e'] }, steps: [
    talk('Keresd meg Verát a nappaliban', ['Ez a ház mindent tud, csak egyet nem mond meg: hová tette a kis lámpást. Azt mondja, „érzelmi okokból”.', 'Próbáljunk a kedvére tenni. Szereti az esőt, a holdfényt, és ha valaki végre lecsúszik a csúszdán.']),
    use('Indítsd el az esőt a belső kertben', ['oeso', 'oeso2'], 'A ház halkan sóhajt.'), use('Csússz le a mozgásszoba csúszdáján (II. emelet)', 'ocsuszda', 'A ház kuncog. Tényleg kuncog.'),
    use('Kérj holdfényt a teaszobában', 'ohold', 'A holdfény mellett felgyullad valami kisebb is.'), light('Keresd meg a kis lámpást a teaszobában', [10.84, 5.28, 59.12])] },
  { id: 'bibor', title: 'A vendég, aki nem jelentkezett be', place: '66., Hotel Bíborhárs', npc: { id: 'aranka', name: 'Aranka néni, törzsvendég', at: [30.48, 0, 50.72], r: 2.8, k: 5 }, steps: [
    talk('Keresd meg Aranka nénit a kandallós szalonban', ['Harminc éve lakom itt, drágám, én mindent látok. Van egy kis lámpás a házban, ami minden este máshol világít.', 'A bőröndje a lépcsőháznál áll. Olvassa el rajta a címkéket!']),
    use('Olvasd el a koffertorony címkéit', 'fkoffer', 'A legfelső címke: „Ébresztés az állóóra szerint.”'), use('Kongasd meg az állóórát az előcsarnokban', 'fora', 'Az óralap mögül képeslap esik ki: panoráma a harmadik emeletről.'),
    use('Nézz bele a réz távcsőbe a legfelső emeleten', 'ftavcso', 'A távcső nem a várost mutatja, hanem a szomszéd asztal fényét.'), light('Keresd meg a kis lámpást a harmadik emeleti télikertben', [30.02, 13.3, 46.82])] },
  { id: 'sef', title: 'Csipetnyi szívesség', place: '68., a séf lakása', npc: { id: 'mate', name: 'Máté, a séf', at: [62.62, 4.8, 51.12], r: 2.6, k: 6, c: ['#f1eee6', '#2b2b2e', '#e6b592', '#2a1d16'] }, steps: [
    talk('Keresd meg Mátét a bemutatókonyhában', ['Jókor jön! Kész a halászlé, csak a fűszerem fogyott el. A legjobb az 59-ben nő, a botanikus falán.', 'Hozzon egy csipetet, és megmutatom, hol a kis lámpás. Ha siet, vigyen egy biciklit az utcáról!']),
    use('Csípj egy levelet a botanikus fűszerfaláról (59.)', 'g59fuszer', 'Friss és illatos. Vissza Mátéhoz!'), talk('Vidd vissza a fűszert Máténak (68.)', ['Ezt nevezem! Egy csipet, és kész a csoda.', 'Gyújtsa meg az ebédlőben a gyertyákat, tálalok. A kis lámpás pedig a legjobb évjáratok közt van.']),
    use('Gyújtsd meg a gyertyákat az ebédlőben', 'cgyertya', 'Az üvegfal mögött válaszul felragyog valami.'), light('Keresd meg a kis lámpást a borszobában', [61.48, 4.8, 56.44])] },
  { id: 'vonat', title: 'Az utolsó járat', place: '70., a vasútmodellező lakása', npc: { id: 'kelemen', name: 'Dezső, a kalauz', at: [78.36, 5, 56.36], r: 1.6, k: 7 }, steps: [
    talk('Keresd meg Dezsőt az előszobában', ['Beszállás! Ebben a lakásban a kis lámpás is menetrend szerint közlekedik.', 'Szabályosan csináljuk: jegy, sípszó, utazás. Csak így árulom el a végállomást.']),
    use('Kérj egy jegyet a jegypénztárnál', 'jegy', 'Kék jegy, egy útra. Hátoldalán: „a sípszó után”.'), use('Sípolj a gőzsíppal a vasútszobában', 'ko-sip', 'Tu-túú! Kékhegyen kigyúlnak az ablakok.'),
    use('Indítsd el az utazást a kis tájablakon a szalonban', 'utazas', 'Végállomás: Könyvtár. Kérjük, vigyázzanak, a lámpás meleg.'), light('Keresd meg a kis lámpást a könyvtárban', [84.26, 5, 59.98])] },
  { id: 'nyolc', title: 'Az elveszett tekercs', place: '52., Hotel Nyolcszög', npc: { id: 'mirella', name: 'Mirella, az énekesnő', at: [-106.0, 0, 51.64], r: 2.4, k: 2 }, steps: [
    talk('Keresd meg Mirellát a koktélbárban', ['Kedvesem, épp hangpróba van! Magának jó a hangja? Mondjon valamit a mikrofonba.', 'Ha a ház meghallja, felelni szokott. Tudja, ez a szálloda imádja a nagy belépőket.']),
    use('Szólj bele a mikrofonba', 'xmikrofon', 'Taps a moziterem felől. Üres sorokból!'), use('Indítsd el a némafilmet a Nyolcszög Moziban', 'xvetito', 'A filmen valaki egy földgömböt pörget, és rád kacsint.'),
    use('Pörgesd meg a földgömböt a második emeleti könyvtárban', 'xfoldgomb', 'Megállt. Az ablakok felé mutat.'), light('Keresd meg a kis lámpást a könyvtár ablakainál', [-107.56, 11.2, 47.16])] },
  { id: 'rozsa', title: 'Rózsalekvár a szomszédoknak', place: '58., Rózsalugas', npc: { id: 'boroka', name: 'Boróka, a Rózsalugas gazdája', at: [-81.55, 0.02, 57.1], r: -2.4, k: 2, c: ['#8fa6ba', '#c9857a', '#f0c7a6', '#7a4a2c'] }, steps: [
    talk('Keresd meg Borókát a Rózsalugas tornácán', ['Jó napot! A kis lámpás itt lakik a kertben, de hogy ma hol, azt csak a tyúkok tudják.', 'Lekvárt főzök az egész utcának, és két kezem van. Ha segít, közben biztosan előkerül.']),
    use('Szórj kukoricát a tyúkoknak', 'ntyuk', 'Kavicska az üvegház felé kapirgál. Gyanús.'), use('Szedj epret az eperágyásból', 'neper', 'Egy szem a kosárba, egy a szádba.'), use('Nézz bele a receptfüzetbe a konyhában', 'nrecept', 'A margón: „Hajnalban szedd, lámpással, és a lámpást vidd vissza a melegbe.”'),
    use('Kóstold meg a lekvárt a kamrában', 'nlekvar', 'Rózsa. Tényleg rózsa. És a kertben a legmelegebb hely az üvegház.'), light('Keresd meg a kis lámpást az üvegházban', [-71.9, 0.02, 65.1])] },
  { id: 'kaszino', title: 'Aki mindent egy lapra tett', place: '39., Terézvárosi Kaszinó', npc: { id: 'klara', name: 'Klára, a kaszinó háziasszonya', at: [-219.7, 5.2, -4.75], r: 3.3, k: 2, c: ['#5d2230', '#2b2b2e', '#f0c7a6', '#3a2419'] }, steps: [
    talk('Keresd meg Klárát a kaszinó nagytermében (39., az Oktogonon túl)', ['Isten hozta a Terézvárosi Kaszinóban! A kis lámpás? Az itt a legrégibb tét, 1885 óta senki sem nyerte el.', 'Pénzért nem adjuk, nálunk csak játékzseton van. Kérjen a pénztárnál, a földszinten, és tegye próbára a szerencséjét!']),
    use('Kérj játékzsetont a földszinti pénztárnál', 'qpenztar', 'Húsz zseton, a ház ajándéka. Irány a rulett!'), use('Pörgesd meg a rulettkereket a nagyteremben', 'qrulett-kerek', 'Míg a golyó gurul, a krupié odasúgja: „A lámpásról az igazgató úr levele tud.”'),
    use('Olvasd el a levelet az igazgató asztalán', 'qlevel', '„Arról fogom megtudni, hogy jó helyen járok.” A zongora mellől jön a fény!'), light('Keresd meg a kis lámpást a nagyterem dobogóján', [-215.85, 5.38, -14.1])] },
];
for (const q of QUESTS) q.xp = 60;

export const LUCA = { id: 'ruha', title: 'Ruha a lámpagyújtásra', place: '61., BERKENYE divatszalon', door: 'amutcaajt', side: true, xp: 50, npc: { id: 'luca', name: 'Luca, a divattervező', at: [-22.8, 0, -1.08], r: 1.6, k: 2, c: ['#6d1f2b', '#2b2b2e', '#f0c7a6', '#3a2419'] }, steps: [
  talk('Keresd meg Lucát a divatszalonban', ['Lámpagyújtásra készül, ebben? Drágám, ezen segítünk. Válasszon anyagot a műhelyben!']), use('Gördíts ki egy vég szövetet a műhelyben', 'amszov*', 'Kiváló választás.'), use('Varrj a varrógépen', 'amvarro', 'Egyenes varrás, tiszta munka.'), use('Nézd meg magad az állótükörben', 'amtukor', 'Így már illik a nagy estéhez.')] };

/** side stories with somebody who asks for help */
export const EXTRA = [LUCA];

export const THREADS = [
  { id: 'bal', title: 'Az utcabál', text: 'Ha már fény lesz, legyen hozzá bál is. Mindenki hoz valamit.', needs: 'prolog', parts: [
    { id: 'bal1', title: 'A bál szíve a konyha', place: '58., 68. és a cukrászda', npc: 'rozsa', steps: [
      talk('Beszélj Borókával a bálról (58.)', ['Utcabál! Ezer éve nem volt. Valaki szóljon mindenkinek, én addig sütök.', 'Kezdjük a kenyérrel. A sütőm forró, segítsen berakni!']), use('Süss kenyeret Boróka konyhájában', 'nkenyer', 'Az illat átmegy a túloldalra is.'),
      ask('sef', 'Vidd el a kenyér hírét Máténak a 68.-ba', ['Boróka kenyere? Ahhoz halászlét adok, az egész utcának!', 'De édesség is kell. A cukrászdában kóstolja meg, melyik torta bírja a táncot.']), use('Kóstolj tortát a Hársfa Cukrászdában', 'c-torta*', 'Ez bírja a táncot. Le is foglaltad.')] },
    { id: 'bal2', title: 'Csokor, pezsgő, zene', place: '58., 65. és 62.', npc: 'villa', steps: [
      talk('Kérd meg Vilmát, hogy segítsen (65.)', ['Bál, és nem nálam? Megbocsátok, ha én hozhatom a pezsgőt.', 'Egyet bontson fel most, próbából. A minőséget ellenőrizni kell.']), use('Bonts fel egy pezsgőt a bárnál', 'v-pezsgo', 'Pukk. A minőség rendben.'), use('Köss csokrot az asztalokra a Rózsalugasban', 'ncsokor', 'Rózsa, levendula, egy szál fűszál.'),
      ask('diak', 'Hívd meg a diákokat a 62.-ben', ['Bál? Holnap vizsgám van. Nyolcra ott vagyok.', 'Viszünk zenét is. Margit néni már ropja a gangon.'])] },
    { id: 'bal3', title: 'Este nyolckor a fasorban', place: '52. és a fasor', npc: 'nyolc', party: true, steps: [
      talk('Kérd fel Mirellát énekelni (52.)', ['Szabad ég alatt, a fák közt? Drágám, erre születtem.', 'Próbáljuk ki a hangját is. Mondjon be engem!']), use('Konferáld be Mirellát a mikrofonba', 'xmikrofon', 'Taps, pedig még csak a bárpult hallotta.'), ask('prolog', 'Mondd el Ignác bácsinak, hogy minden kész', ['Zene, pezsgő, kenyér… és mindenki eljön? Látja, ezt nem tudja egyetlen lámpa sem.', 'Akkor kezdődjön! Nézzen fel.'])] }] },
  { id: 'emilia', title: 'Az Emília-keringő', text: 'Egy énekesnő, egy hiányzó harmadik tétel, és egy ígéret, ami az utca házaiban szóródott szét.', needs: 'csillag', parts: [
    { id: 'em1', title: 'A hiányzó tétel', place: '62. és 63.', npc: 'csillag', steps: [
      talk('Kérdezd meg Júliát Emíliáról a 62.-ben', ['A lámpás megvan, de valami nem hagy nyugodni. A keringőnek csak két tételét ismerjük.', 'Ottokár azt írta: „A harmadik ott szól, ahol ő nevetett.” Ön talán jobban olvas a sorok között.']), use('Olvasd el újra Ottokár levelét', 'drlevel', 'A levél alján halvány ceruzával: „Sz. tanárnő, I. emelet.”'),
      ask('hang', 'Kérdezd meg Szendrey tanárnőt a 63.-ban', ['Hajnal Emília? A nagyanyám kísérte zongorán! Ezt a pár ütemet még én is tudom.', 'Üljön le, játssza el. A kezünk néha többet tud, mint mi.']), use('Játszd el a dallamot a zongorán', 'b1-zongora', 'A dallam félbeszakad. A kotta szélén: „folytatás a Bíborhársban.”')] },
    { id: 'em2', title: 'A bőrönd, amit nem vittek el', place: '66., Hotel Bíborhárs', npc: 'bibor', steps: [
      talk('Kérdezd meg Aranka nénit (66.)', ['Emília! Itt lakott, a harmadikon, amíg fel nem lépett. Gyerek voltam, cukrot adott.', 'Egy lemezt mindig itt hagyott, hogy visszajöjjön érte. Tegye fel, drágám.']), use('Tedd fel Emília lemezét a szálló gramofonjára', 'fgramofon', 'A második tétel. A végén valaki nevet.'), use('Nézd meg újra a koffertornyot', 'fkoffer', 'Az alsó koffer címkéjén: „E. H., Nyolcszög Mozi, esti előadás.”')] },
    { id: 'em3', title: 'Ahol nevetett', place: '52. és 62.', npc: 'nyolc', steps: [
      talk('Kérdezd meg Mirellát (52.)', ['Emília itt énekelt, a némafilmek alatt! Tőle tanulta az egész szakma, hogyan kell belépni.', 'Van róla egy tekercs. Vetítse le, én addig csendben maradok. Egyszer.']), use('Vetítsd le Emília filmjét a Nyolcszög Moziban', 'xvetito', 'Emília nevet, és a kezében kotta: a harmadik tétel.'),
      ask('csillag', 'Vidd el a hírt Júliának', ['Megtalálta… Akkor teljes a keringő. Ottokár bácsi hatvan évig kereste.', 'Tegye fel a gramofonra. Most már a végéig hallgatjuk.']), use('Játszd le a teljes keringőt a gramofonon', 'drgramofon', 'Három tétel, egy nevetés. A csillag a gyöngysoron megcsillan.')] },
    { id: 'em4', title: 'Az első bál', place: '39. és 63.', npc: 'kaszino', steps: [
      talk('Kérdezd meg Klárát az első bálról (39.)', ['Az Emília-keringő? Hiszen azt itt játszották először, ezen a dobogón, a megnyitó estéjén!', 'Az olvasóteremben megvan a másnapi újság. Az talán többet mond, mint a kotta.']), use('Olvasd el a régi újságot a kaszinó olvasótermében', 'qujsag', 'Az ismeretlen zongorista neve: Ottokár. Egész életében egyetlen darabot írt.'),
      use('Szólj a zongoristának a nagyteremben', 'qzongora', 'Az első ütemre a párok felállnak. Valaki az üres székre egy szál rózsát tesz.'), ask('hang', 'Meséld el Szendrey tanárnőnek (63.)', ['Szóval a nagyanyám nem csak kísérte. Ő ült a zongoránál azon a bálon, Ottokár mellett.', 'Akkor ezt a dallamot nem találták meg. Hazahozták. Köszönöm magának.'])] }] },
];
{ const of = (id) => (id === 'prolog' ? PROLOG : QUESTS.find((q) => q.id === id)).npc; for (const t of THREADS) t.parts.forEach((q, i) => { q.npc = of(q.npc); q.xp ??= 50; q.needs = i ? t.parts[i - 1].id : t.needs; q.thread = t; for (const s of q.steps) if (s.who) s.npc = of(s.who); }); }

export const FINALE = { id: 'finale', title: 'Lámpagyújtás', place: 'Fasor, a 63. előtt', npc: IGNAC, xp: 150, steps: [
  talk('Vidd vissza mind a {N} kis lámpást Ignác bácsinak', ['Mind megvan! Nézze, hogy pislákolnak, megismerik egymást.', 'Hatvan évig én csináltam. Ma este legyen a magáé. Gyújtsa meg a nagy lámpát!']),
  { t: 'use', text: 'Gyújtsd meg a nagy lámpát', ids: ['lampas'], after: '' },
  talk('Szólj Ignác bácsihoz', ['Látja? Nem a lámpa volt a fontos. Hanem hogy minden ajtón bekopogott valaki.', 'Mostantól maga az utca lámpagyújtója. Jöjjön vissza bármikor, a fény megvárja.'])] };

/** small quests that start by themselves with the first find; sets = one entry each, any id of it counts */
export const SIDES = [
  { id: 'allat', title: 'Állatbarát', text: 'Köszönj az utca állatainak: macskák, tyúkok, galamb, teknős, halak', n: 5, xp: 40, sets: [['a61macska'], ['dcica'], ['ncica'], ['ntyuk'], ['dgalamb'], ['g59teknos'], ['g59halak']] },
  { id: 'edes', title: 'Édesszájú', text: 'Kóstolj meg valamit öt különböző helyen', n: 5, xp: 40, sets: [['c-torta*'], ['drpogacsa'], ['ampogi'], ['fsuti'], ['xsuti'], ['npite'], ['ntea'], ['nlekvar'], ['neper']] },
  { id: 'zene', title: 'Lemezlovag', text: 'Szólaltass meg hat lemezjátszót vagy gramofont', n: 6, xp: 50, sets: [['dj'], ['dj2'], ['a61lemez'], ['amlemez'], ['drgramofon'], ['cgramofon'], ['gramofon'], ['qgramofon'], ['fgramofon'], ['xgramofon'], ['dlemez'], ['olemez'], ['p-lemezjatszo']] },
  { id: 'fold', title: 'Világutazó', text: 'Pörgess meg öt földgömböt', n: 5, xp: 50, sets: [['a61glob'], ['k-foldgomb'], ['drgomb'], ['ofoldgomb'], ['xfoldgomb'], ['foldgomb']] },
  { id: 'szerencse', title: 'Szerencsefia', text: 'Próbálj ki öt játékot a Terézvárosi Kaszinóban', n: 5, xp: 50, sets: [['qgep*'], ['qrulett-tet'], ['qhusz*'], ['qkar-poker'], ['qszerencse'], ['qbiliard*'], ['qsakk']] },
  { id: 'kerek', title: 'Minden kerék', text: 'Menj száz métert autóval, robogóval, biciklivel és rollerrel', n: 4, xp: 60, sets: [['ride:car'], ['ride:scooter'], ['ride:bike'], ['ride:kick']] },
  { id: 'varos', title: 'Városnéző', text: 'Járd be az út nevezetes helyeit az Oktogontól a köröndig', n: 8, xp: 80, sets: [['hely:metro'], ['hely:terror'], ['hely:liszt'], ['hely:mukepzo'], ['hely:mav'], ['hely:kolibri'], ['hely:korond'], ['hely:okt']] },
];
export const RANKS = [[0, 'Vendég'], [80, 'Sétáló'], [220, 'Környékbeli'], [420, 'Törzsvendég'], [700, 'Utcaismerő'], [1100, 'A fasor barátja'], [1500, 'Az Andrássy lelke']];

const TEN = ['tíz', 'tizenegy', 'tizenkét', 'tizenhárom', 'tizennégy', 'tizenöt', 'tizenhat', 'tizenhét', 'tizennyolc', 'tizenkilenc', 'húsz'], WORD = TEN[QUESTS.length - 10] || String(QUESTS.length), num = (s) => s.replace(/\{N\}/g, WORD).replace(/\{n\}/g, WORD[0].toUpperCase() + WORD.slice(1));
for (const q of [PROLOG, FINALE]) for (const s of q.steps) { s.text = num(s.text); if (s.say) s.say = s.say.map(num); }
