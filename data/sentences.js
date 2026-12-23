export const SENTENCE_PATTERNS = [
  {
    id: 'affermativa',
    title: 'Olumlu Cümle',
    itTitle: 'Frase Affermativa',
    formula: '(Özne) + Fiil + Nesne + Yer/Zaman',
    tip: 'İtalyancada özne zamiri (io, tu, noi...) fiil çekiminden belli olduğu için çoğu zaman düşer.'
  },
  {
    id: 'negativa',
    title: 'Olumsuz Cümle',
    itTitle: 'Frase Negativa',
    formula: 'non + Çekimli Fiil + ...',
    tip: 'Olumsuzluk kelimesi "non" her zaman fiilin hemen önüne gelir; çift olumsuzlukta "non ... mai / niente" kullanılır.'
  },
  {
    id: 'domande',
    title: 'Soru Cümleleri',
    itTitle: 'Domande',
    formula: 'Soru Kelimesi + Fiil + Özne/Nesne?',
    tip: 'Evet/hayır sorularında kelime sırası değişmez, sadece ses tonu yükselir. Soru kelimeleri (Dove, Quando, Perché, Quanto) başa gelir.'
  },
  {
    id: 'cortesia',
    title: 'İstek & Nezaket',
    itTitle: 'Richieste e Mi piace',
    formula: 'Vorrei / Posso / Mi piace + İsim veya Mastar',
    tip: 'Restoranda ve günlük hayatta "Voglio" (istiyorum) yerine kibar "Vorrei" (rica ederim / isterdim) kullanılır.'
  },
  {
    id: 'passato',
    title: 'Geçmiş Zaman',
    itTitle: 'Passato Prossimo',
    formula: 'avere / essere + Geçmiş Ortaç (-ato/-uto/-ito)',
    tip: 'Hareket ve durum değişimi fiilleri (andare, venire, arrivare) "essere" ile, diğer çoğu fiil "avere" ile çekilir.'
  },
  {
    id: 'futuro',
    title: 'Şimdiki & Planlar',
    itTitle: 'Stare + -ndo / Dovere / Volere',
    formula: 'Sto + fiil(-ando/-endo) · Devo/Voglio + Mastar',
    tip: 'Tam şu an yapılan eylem için "stare + gerundio" (Sto imparando), yakın gelecek için şimdiki zaman + zaman zarfı (Domani vado...) kullanılır.'
  }
];

export const SENTENCE_EXERCISES = [
  // === 1. OLUMLU CÜMLE (6) ===
  {
    id: 's-aff-1',
    patternId: 'affermativa',
    tr: 'Her sabah bir kahve içiyorum.',
    it: 'Bevo un caffè ogni mattina.',
    tokens: ['Bevo', 'un', 'caffè', 'ogni', 'mattina.'],
    blankText: '___ un caffè ogni mattina.',
    blankAnswer: 'Bevo',
    blankOptions: ['Bevo', 'Bevi', 'Bere', 'Bevuto'],
    note: '"Bere" (içmek) fiilinin 1. tekil şahıs çekimi "bevo"dur; "io" öznesi gizlidir.'
  },
  {
    id: 's-aff-2',
    patternId: 'affermativa',
    tr: 'İtalyanca çalışıyorum çünkü İtalya’yı seviyorum.',
    it: 'Studio italiano perché amo l’Italia.',
    tokens: ['Studio', 'italiano', 'perché', 'amo', 'l’Italia.'],
    blankText: 'Studio italiano ___ amo l’Italia.',
    blankAnswer: 'perché',
    blankOptions: ['perché', 'quando', 'dove', 'ma'],
    note: '"Perché" soru cümlesinde "neden?", düz cümlede "çünkü" anlamına gelir.'
  },
  {
    id: 's-aff-3',
    patternId: 'affermativa',
    tr: 'Kız kardeşim Bologna’da yaşıyor.',
    it: 'Mia sorella vive a Bologna.',
    tokens: ['Mia', 'sorella', 'vive', 'a', 'Bologna.'],
    blankText: 'Mia sorella vive ___ Bologna.',
    blankAnswer: 'a',
    blankOptions: ['a', 'in', 'da', 'con'],
    note: 'Şehir isimlerinden önce "-de/-da" için her zaman "a" edatı kullanılır (a Roma, a Milano); ülkeler için "in" kullanılır (in Italia).'
  },
  {
    id: 's-aff-4',
    patternId: 'affermativa',
    tr: 'Hafta sonları birlikte denize gidiyoruz.',
    it: 'Nel weekend andiamo al mare insieme.',
    tokens: ['Nel', 'weekend', 'andiamo', 'al', 'mare', 'insieme.'],
    blankText: 'Nel weekend ___ al mare insieme.',
    blankAnswer: 'andiamo',
    blankOptions: ['andiamo', 'vado', 'vanno', 'andare'],
    note: '"Andare" (gitmek) fiilinin "biz" (noi) çekimi "andiamo"dur. "al mare" = denize (a + il).'
  },
  {
    id: 's-aff-5',
    patternId: 'affermativa',
    tr: 'Bu taze ekmek gerçekten çok lezzetli.',
    it: 'Questo pane fresco è davvero buono.',
    tokens: ['Questo', 'pane', 'fresco', 'è', 'davvero', 'buono.'],
    blankText: 'Questo pane fresco ___ davvero buono.',
    blankAnswer: 'è',
    blankOptions: ['è', 'e', 'ha', 'sono'],
    note: 'Aksanlı "è" olmak fiilidir (dir/dır); aksansız "e" sadece "ve" bağlacıdır!'
  },
  {
    id: 's-aff-6',
    patternId: 'affermativa',
    tr: 'Akşamları sakin bir mahalle tercih ederim.',
    it: 'La sera preferisco un quartiere tranquillo.',
    tokens: ['La', 'sera', 'preferisco', 'un', 'quartiere', 'tranquillo.'],
    blankText: 'La sera ___ un quartiere tranquillo.',
    blankAnswer: 'preferisco',
    blankOptions: ['preferisco', 'prefero', 'preferire', 'preferiamo'],
    note: 'Sıfatlar ("tranquillo") İtalyancada genelde isimden ("quartiere") sonra gelir.'
  },

  // === 2. OLUMSUZ CÜMLE (6) ===
  {
    id: 's-neg-1',
    patternId: 'negativa',
    tr: 'Bu akşam vaktim yok.',
    it: 'Non ho tempo stasera.',
    tokens: ['Non', 'ho', 'tempo', 'stasera.'],
    blankText: '___ ho tempo stasera.',
    blankAnswer: 'Non',
    blankOptions: ['Non', 'No', 'Mai', 'Niente'],
    note: 'Fiili olumsuz yapmak için "no" değil, her zaman fiilin önüne gelen "non" kullanılır.'
  },
  {
    id: 's-neg-2',
    patternId: 'negativa',
    tr: 'Henüz İtalyancayı iyi konuşmuyorum.',
    it: 'Non parlo ancora bene l’italiano.',
    tokens: ['Non', 'parlo', 'ancora', 'bene', 'l’italiano.'],
    blankText: 'Non parlo ___ bene l’italiano.',
    blankAnswer: 'ancora',
    blankOptions: ['ancora', 'già', 'sempre', 'subito'],
    note: '"Non + fiil + ancora" kalıbı "henüz ...-mıyorum" anlamı verir.'
  },
  {
    id: 's-neg-3',
    patternId: 'negativa',
    tr: 'Anahtarları nereye koyduğumu bilmiyorum.',
    it: 'Non so dove sono le chiavi.',
    tokens: ['Non', 'so', 'dove', 'sono', 'le', 'chiavi.'],
    blankText: 'Non ___ dove sono le chiavi.',
    blankAnswer: 'so',
    blankOptions: ['so', 'sai', 'sapere', 'sono'],
    note: '"Sapere" (bilmek) fiilinin 1. tekil şahsı "so"dur: "Non so" = Bilmiyorum.'
  },
  {
    id: 's-neg-4',
    patternId: 'negativa',
    tr: 'Akşamları asla kahve içmem.',
    it: 'Non bevo mai il caffè la sera.',
    tokens: ['Non', 'bevo', 'mai', 'il', 'caffè', 'la', 'sera.'],
    blankText: 'Non bevo ___ il caffè la sera.',
    blankAnswer: 'mai',
    blankOptions: ['mai', 'sempre', 'spesso', 'tutto'],
    note: 'İtalyancada "asla" demek için çift olumsuzluk kullanılır: "non + fiil + mai".'
  },
  {
    id: 's-neg-5',
    patternId: 'negativa',
    tr: 'Bugün ofise gitmiyorum.',
    it: 'Oggi non vado in ufficio.',
    tokens: ['Oggi', 'non', 'vado', 'in', 'ufficio.'],
    blankText: 'Oggi ___ vado in ufficio.',
    blankAnswer: 'non',
    blankOptions: ['non', 'no', 'senza', 'mai'],
    note: 'Zaman zarfı ("Oggi") başa gelebilir ama "non" her zaman fiilin hemen önünde kalır.'
  },
  {
    id: 's-neg-6',
    patternId: 'negativa',
    tr: 'Hiçbir şey anlamıyorum, kusura bakma.',
    it: 'Scusa, non capisco niente.',
    tokens: ['Scusa,', 'non', 'capisco', 'niente.'],
    blankText: 'Scusa, non capisco ___.',
    blankAnswer: 'niente',
    blankOptions: ['niente', 'tutto', 'sempre', 'molto'],
    note: '"Non + fiil + niente" = "hiçbir şey ...-mıyorum" (çift olumsuzluk kuralı).'
  },

  // === 3. SORU CÜMLELERİ (6) ===
  {
    id: 's-dom-1',
    patternId: 'domande',
    tr: 'Affedersiniz, merkez istasyon nerede?',
    it: 'Mi scusi, dov’è la stazione centrale?',
    tokens: ['Mi', 'scusi,', 'dov’è', 'la', 'stazione', 'centrale?'],
    blankText: 'Mi scusi, ___ la stazione centrale?',
    blankAnswer: 'dov’è',
    blankOptions: ['dov’è', 'chi è', 'com’è', 'cos’è'],
    note: '"Dove" + "è" birleşerek "dov’è" (nerede?) olur.'
  },
  {
    id: 's-dom-2',
    patternId: 'domande',
    tr: 'Floransa treni saat kaçta kalkıyor?',
    it: 'A che ora parte il treno per Firenze?',
    tokens: ['A', 'che', 'ora', 'parte', 'il', 'treno', 'per', 'Firenze?'],
    blankText: '___ ora parte il treno per Firenze?',
    blankAnswer: 'A che',
    blankOptions: ['A che', 'Di che', 'In che', 'Per che'],
    note: '"Saat kaçta?" sorusunun kalıbı her zaman "A che ora...?" şeklindedir.'
  },
  {
    id: 's-dom-3',
    patternId: 'domande',
    tr: 'Bu gidiş-dönüş bileti ne kadar?',
    it: 'Quanto costa questo biglietto di andata e ritorno?',
    tokens: ['Quanto', 'costa', 'questo', 'biglietto', 'di', 'andata', 'e', 'ritorno?'],
    blankText: '___ costa questo biglietto di andata e ritorno?',
    blankAnswer: 'Quanto',
    blankOptions: ['Quanto', 'Quando', 'Quale', 'Come'],
    note: 'Fiyat sorarken tekil nesneler için "Quanto costa?", çoğul nesneler için "Quanto costano?" denir.'
  },
  {
    id: 's-dom-4',
    patternId: 'domande',
    tr: 'Bu hafta sonu ne yapıyorsun?',
    it: 'Che cosa fai questo fine settimana?',
    tokens: ['Che', 'cosa', 'fai', 'questo', 'fine', 'settimana?'],
    blankText: '___ fai questo fine settimana?',
    blankAnswer: 'Che cosa',
    blankOptions: ['Che cosa', 'Chi', 'Dove', 'Quanto'],
    note: '"Ne?" demek için "Che cosa", "Cosa" veya kısaca "Che" kullanılabilir.'
  },
  {
    id: 's-dom-5',
    patternId: 'domande',
    tr: 'Yarın akşam sen de geliyor musun?',
    it: 'Vieni anche tu domani sera?',
    tokens: ['Vieni', 'anche', 'tu', 'domani', 'sera?'],
    blankText: '___ anche tu domani sera?',
    blankAnswer: 'Vieni',
    blankOptions: ['Vieni', 'Vengo', 'Venire', 'Andiamo'],
    note: 'İtalyancada "mı/mi" soru eki yoktur; normal cümle soru işareti ve yükselen tonlamayla soru olur.'
  },
  {
    id: 's-dom-6',
    patternId: 'domande',
    tr: 'Neden İtalyanca öğrenmek istiyorsun?',
    it: 'Perché vuoi imparare l’italiano?',
    tokens: ['Perché', 'vuoi', 'imparare', 'l’italiano?'],
    blankText: '___ vuoi imparare l’italiano?',
    blankAnswer: 'Perché',
    blankOptions: ['Perché', 'Come', 'Quando', 'Dove'],
    note: '"Volere" (istemek) fiilinin "sen" (tu) çekimi "vuoi", arkasından gelen fiil mastar ("imparare") kalır.'
  },

  // === 4. İSTEK & NEZAKET (6) ===
  {
    id: 's-cor-1',
    patternId: 'cortesia',
    tr: 'İki kişilik bir masa rica ediyorum.',
    it: 'Vorrei un tavolo per due persone.',
    tokens: ['Vorrei', 'un', 'tavolo', 'per', 'due', 'persone.'],
    blankText: '___ un tavolo per due persone.',
    blankAnswer: 'Vorrei',
    blankOptions: ['Vorrei', 'Voglio', 'Vado', 'Prendi'],
    note: '"Vorrei" (isterdim / rica ediyorum), İtalya’da sipariş verirken en kibar ve en doğal kalıptır.'
  },
  {
    id: 's-cor-2',
    patternId: 'cortesia',
    tr: 'Kartla ödeyebilir miyim?',
    it: 'Posso pagare con la carta?',
    tokens: ['Posso', 'pagare', 'con', 'la', 'carta?'],
    blankText: '___ pagare con la carta?',
    blankAnswer: 'Posso',
    blankOptions: ['Posso', 'Devo', 'Voglio', 'Sono'],
    note: 'İzin isterken "Posso + mastar fiil?" (...-abilir miyim?) kalıbı kullanılır.'
  },
  {
    id: 's-cor-3',
    patternId: 'cortesia',
    tr: 'İtalyan mutfağını çok seviyorum.',
    it: 'Mi piace molto la cucina italiana.',
    tokens: ['Mi', 'piace', 'molto', 'la', 'cucina', 'italiana.'],
    blankText: '___ molto la cucina italiana.',
    blankAnswer: 'Mi piace',
    blankOptions: ['Mi piace', 'Mi piacciono', 'Io piace', 'Mi voglio'],
    note: 'Tekil bir şeyi severken "Mi piace", çoğul şeyleri severken "Mi piacciono" kullanılır.'
  },
  {
    id: 's-cor-4',
    patternId: 'cortesia',
    tr: 'Daha yavaş tekrar edebilir misiniz, lütfen?',
    it: 'Può ripetere più lentamente, per favore?',
    tokens: ['Può', 'ripetere', 'più', 'lentamente,', 'per', 'favore?'],
    blankText: '___ ripetere più lentamente, per favore?',
    blankAnswer: 'Può',
    blankOptions: ['Può', 'Puoi', 'Posso', 'Potete'],
    note: 'Resmi hitapta ("Siz" = Lei) 3. tekil şahıs çekimi kullanılır: "Può" (...-ebilir misiniz?).'
  },
  {
    id: 's-cor-5',
    patternId: 'cortesia',
    tr: 'Venedik’i ziyaret etmeyi çok isterdim.',
    it: 'Mi piacerebbe visitare Venezia.',
    tokens: ['Mi', 'piacerebbe', 'visitare', 'Venezia.'],
    blankText: 'Mi ___ visitare Venezia.',
    blankAnswer: 'piacerebbe',
    blankOptions: ['piacerebbe', 'piace', 'piaciuto', 'piacere'],
    note: '"Mi piacerebbe + mastar" kalıbı "... yapmayı çok isterdim" anlamında nazik bir dilek bildirir.'
  },
  {
    id: 's-cor-6',
    patternId: 'cortesia',
    tr: 'Hesabı alabilir miyiz, lütfen?',
    it: 'Possiamo avere il conto, per favore?',
    tokens: ['Possiamo', 'avere', 'il', 'conto,', 'per', 'favore?'],
    blankText: '___ avere il conto, per favore?',
    blankAnswer: 'Possiamo',
    blankOptions: ['Possiamo', 'Posso', 'Potere', 'Abbiamo'],
    note: '"Potere" fiilinin "biz" çekimi "Possiamo"dur: "Possiamo avere...?" = ... alabilir miyiz?'
  },

  // === 5. GEÇMİŞ ZAMAN (6) ===
  {
    id: 's-pas-1',
    patternId: 'passato',
    tr: 'Dün çok lezzetli bir pizza yedim.',
    it: 'Ieri ho mangiato una pizza deliziosa.',
    tokens: ['Ieri', 'ho', 'mangiato', 'una', 'pizza', 'deliziosa.'],
    blankText: 'Ieri ___ mangiato una pizza deliziosa.',
    blankAnswer: 'ho',
    blankOptions: ['ho', 'sono', 'hai', 'ero'],
    note: '"Mangiare" (yemek) geçişli bir fiildir, bu yüzden geçmiş zamanda "avere" ("ho mangiato") ile kurulur.'
  },
  {
    id: 's-pas-2',
    patternId: 'passato',
    tr: 'Pazar günü denize gittik.',
    it: 'Domenica siamo andati al mare.',
    tokens: ['Domenica', 'siamo', 'andati', 'al', 'mare.'],
    blankText: 'Domenica ___ andati al mare.',
    blankAnswer: 'siamo',
    blankOptions: ['siamo', 'abbiamo', 'sono', 'siete'],
    note: '"Andare" hareket fiili olduğu için "essere" yardımcı fiiliyle çekilir ve ortaç çoğul olur ("andati").'
  },
  {
    id: 's-pas-3',
    patternId: 'passato',
    tr: 'Çok ilginç bir kitap buldum.',
    it: 'Ho trovato un libro molto interessante.',
    tokens: ['Ho', 'trovato', 'un', 'libro', 'molto', 'interessante.'],
    blankText: 'Ho ___ un libro molto interessante.',
    blankAnswer: 'trovato',
    blankOptions: ['trovato', 'trovare', 'trovo', 'trovando'],
    note: '-are ile biten düzenli fiillerin geçmiş ortacı "-ato" ile biter (trovare → trovato).'
  },
  {
    id: 's-pas-4',
    patternId: 'passato',
    tr: 'O filmi çoktan izledin mi?',
    it: 'Hai già visto quel film?',
    tokens: ['Hai', 'già', 'visto', 'quel', 'film?'],
    blankText: 'Hai già ___ quel film?',
    blankAnswer: 'visto',
    blankOptions: ['visto', 'veduto', 'vedi', 'vedere'],
    note: '"Vedere" (görmek/izlemek) düzensiz ortaca sahiptir: "visto". "Già" yardımcı fiil ile ortaç arasına girer.'
  },
  {
    id: 's-pas-5',
    patternId: 'passato',
    tr: 'Dün akşam eve geç döndüm.',
    it: 'Ieri sera sono tornato a casa tardi.',
    tokens: ['Ieri', 'sera', 'sono', 'tornato', 'a', 'casa', 'tardi.'],
    blankText: 'Ieri sera ___ tornato a casa tardi.',
    blankAnswer: 'sono',
    blankOptions: ['sono', 'ho', 'sei', 'era'],
    note: '"Tornare" (dönmek) yer değiştirme fiili olduğu için "essere" ile kullanılır ("sono tornato/a").'
  },
  {
    id: 's-pas-6',
    patternId: 'passato',
    tr: 'Tarihi şehir merkezinde yürüyüş yaptık.',
    it: 'Abbiamo passeggiato nel centro storico.',
    tokens: ['Abbiamo', 'passeggiato', 'nel', 'centro', 'storico.'],
    blankText: '___ passeggiato nel centro storico.',
    blankAnswer: 'Abbiamo',
    blankOptions: ['Abbiamo', 'Siamo', 'Avete', 'Hanno'],
    note: '"Passeggiare" (yürüyüş yapmak) belirli bir hedefe gitmediği için "avere" ile çekilir.'
  },

  // === 6. ŞİMDİKİ ZAMAN & PLANLAR (6) ===
  {
    id: 's-fut-1',
    patternId: 'futuro',
    tr: 'Bir aydır İtalyanca öğreniyorum.',
    it: 'Sto imparando l’italiano da un mese.',
    tokens: ['Sto', 'imparando', 'l’italiano', 'da', 'un', 'mese.'],
    blankText: 'Sto ___ l’italiano da un mese.',
    blankAnswer: 'imparando',
    blankOptions: ['imparando', 'imparato', 'imparare', 'imparo'],
    note: '"Stare + -ando/-endo" tam şu an devam eden eylemi anlatır; "-dir/-dır" süresi için "da" kullanılır.'
  },
  {
    id: 's-fut-2',
    patternId: 'futuro',
    tr: 'Yarın sabah çok erken uyanmalıyım.',
    it: 'Domattina devo svegliarmi molto presto.',
    tokens: ['Domattina', 'devo', 'svegliarmi', 'molto', 'presto.'],
    blankText: 'Domattina ___ svegliarmi molto presto.',
    blankAnswer: 'devo',
    blankOptions: ['devo', 'posso', 'so', 'sono'],
    note: 'Zorunluluk için "dovere + mastar" kullanılır. Dönüşlü fiillerde "mi" zamiri mastarın sonuna eklenebilir ("svegliarmi").'
  },
  {
    id: 's-fut-3',
    patternId: 'futuro',
    tr: 'Buralarda iyi bir restoran arıyorum.',
    it: 'Sto cercando un buon ristorante qui vicino.',
    tokens: ['Sto', 'cercando', 'un', 'buon', 'ristorante', 'qui', 'vicino.'],
    blankText: '___ cercando un buon ristorante qui vicino.',
    blankAnswer: 'Sto',
    blankOptions: ['Sto', 'Sono', 'Ho', 'Vado'],
    note: 'Şimdiki zaman devamlılık kalıbı "essere" ile değil, "stare" fiiliyle kurulur: sto, stai, sta, stiamo, state, stanno.'
  },
  {
    id: 's-fut-4',
    patternId: 'futuro',
    tr: 'Bu projeyi cumaya kadar bitirmeliyim.',
    it: 'Devo finire questo progetto entro venerdì.',
    tokens: ['Devo', 'finire', 'questo', 'progetto', 'entro', 'venerdì.'],
    blankText: 'Devo finire questo progetto ___ venerdì.',
    blankAnswer: 'entro',
    blankOptions: ['entro', 'dopo', 'senza', 'mentre'],
    note: '"Entro + gün/tarih" kalıbı "... tarihine kadar (en geç)" anlamına gelir.'
  },
  {
    id: 's-fut-5',
    patternId: 'futuro',
    tr: 'Bu yaz İtalya’da bir seyahat yapmak istiyorum.',
    it: 'Voglio fare un viaggio in Italia quest’estate.',
    tokens: ['Voglio', 'fare', 'un', 'viaggio', 'in', 'Italia', 'quest’estate.'],
    blankText: 'Voglio fare un viaggio ___ Italia quest’estate.',
    blankAnswer: 'in',
    blankOptions: ['in', 'a', 'su', 'tra'],
    note: 'Ülke isimleriyle her zaman "in" edatı kullanılır: "in Italia", "in Turchia".'
  },
  {
    id: 's-fut-6',
    patternId: 'futuro',
    tr: 'Yeni bir proje üzerinde çalışıyoruz.',
    it: 'Stiamo lavorando a un nuovo progetto.',
    tokens: ['Stiamo', 'lavorando', 'a', 'un', 'nuovo', 'progetto.'],
    blankText: '___ lavorando a un nuovo progetto.',
    blankAnswer: 'Stiamo',
    blankOptions: ['Stiamo', 'Siamo', 'Abbiamo', 'Facciamo'],
    note: '"Stare" fiilinin "biz" çekimi "stiamo"dur: "Stiamo lavorando" = Çalışıyoruz.'
  }
];
