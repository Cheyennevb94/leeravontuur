// CONCEPTEN van kindvriendelijke verhalen over profeten.
// Deze teksten zijn NIET gecontroleerd. Ze worden nooit rechtstreeks aan
// kinderen getoond: een ouder kan ze in het ouderdashboard als concept laden,
// waarna een bevoegde leerkracht ze nakijkt, aanpast en goedkeurt.
// Bewust kort, zonder afbeeldingen van profeten en zonder Koranteksten.

export interface StoryDraft { id: string; title: string; text: string; value: string }

export const STORY_DRAFTS: StoryDraft[] = [
  {
    id: 'verhaal-nuh',
    title: 'Profeet Nuh en de grote boot',
    text: 'Lang geleden leefde profeet Nuh. Hij vroeg de mensen om goed te zijn en eerlijk te leven. Veel mensen luisterden niet en lachten hem uit. Nuh bleef geduldig. Hij bouwde een grote boot, zoals hem gevraagd was. Toen het water kwam, waren Nuh, de mensen die hem geloofden en de dieren veilig in de boot.',
    value: 'Geduld: blijf doen wat goed is, ook als anderen lachen.'
  },
  {
    id: 'verhaal-ibrahim',
    title: 'Profeet Ibrahim en zijn gasten',
    text: 'Profeet Ibrahim was heel gastvrij. Op een dag kwamen er gasten die hij niet kende. Hij ontving hen vriendelijk en zorgde meteen voor eten. Hij vroeg niet eerst wie ze waren. Iedereen die bij Ibrahim kwam, voelde zich welkom.',
    value: 'Gastvrijheid: ontvang anderen vriendelijk.'
  },
  {
    id: 'verhaal-yunus',
    title: 'Profeet Yunus in de grote vis',
    text: 'Profeet Yunus was verdrietig omdat de mensen niet wilden luisteren. Hij ging weg met een boot. Op zee kwam hij terecht in de buik van een grote vis. Daar was het donker. Yunus bad en vroeg om vergeving. Hij werd gered en kwam weer veilig op het land.',
    value: 'Spijt en vergeving: je mag altijd opnieuw beginnen.'
  },
  {
    id: 'verhaal-yusuf',
    title: 'Profeet Yusuf vergeeft zijn broers',
    text: 'Profeet Yusuf had broers die jaloers op hem waren. Ze deden hem pijn. Veel jaren later werd Yusuf een belangrijk man. Toen zijn broers honger hadden, kwamen ze bij hem om hulp. Yusuf hielp hen en vergaf hen wat ze vroeger gedaan hadden.',
    value: 'Vergeven: ook als iemand je ooit pijn deed.'
  },
  {
    id: 'verhaal-muhammad',
    title: 'Profeet Muhammad, de betrouwbare',
    text: 'Toen profeet Muhammad (vrede zij met hem) jong was, noemden de mensen in Mekka hem "al-Amin": de betrouwbare. Mensen gaven hem hun spullen om te bewaren, omdat ze wisten dat hij eerlijk was. Hij hield zijn beloftes en was vriendelijk voor kinderen en dieren.',
    value: 'Eerlijkheid: mensen kunnen op je rekenen.'
  }
];
