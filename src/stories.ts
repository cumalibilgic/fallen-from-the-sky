import type { Lang } from "./i18n";

export interface Story {
  id: number;
  slug: string;
  /** Day of the fall, ISO. */
  date: string;
  /** Compass bearing the fireball came from, only where a source reports it. */
  from?: number;
  /** How many pieces the fireball visibly breaks into in the animation. */
  pieces: number;
  title: Record<Lang, string>;
  teaser: Record<Lang, string>;
  body: Record<Lang, string[]>;
  sources: { label: string; url: string }[];
}

export const STORIES: Story[] = [
  {
    id: 62806, slug: "saricicek", date: "2015-09-02", from: 315, pieces: 7,
    title: { en: "The village that sold pieces of Vesta", tr: "Vesta'nın parçalarını satan köy" },
    teaser: { en: "Sarıçiçek, Türkiye", tr: "Sarıçiçek, Bingöl" },
    body: {
      en: [
        "About 22 million years ago an impact knocked loose a rock roughly one metre across. On 2 September 2015 it came in from the northwest at 17.3 km per second. It broke apart four times on the way down, at 37, 33, 31 and 27 km, and scattered stones around the village of Sarıçiçek, near Bingöl.",
        "The villagers first took them for worthless rocks. Then buyers arrived, and one villager told reporters they were being offered 15 to 60 dollars a gram. People came from neighbouring provinces to search the fields.",
        "In November the tax office came too, and announced that the sales would be taxed. The villagers objected that the stones were no natural resource of the land. They had come from the sky.",
        "Scientists documented 343 stones. It was the first howardite whose fall was recorded, and the evidence points to a parent body in the asteroid belt: Vesta.",
      ],
      tr: [
        "Yaklaşık 22 milyon yıl önce bir çarpma, bir metre kadar genişlikte bir kayayı yerinden kopardı. Kaya 2 Eylül 2015'te kuzeybatıdan, saniyede 17,3 km hızla atmosfere girdi. İnerken 37, 33, 31 ve 27 km yükseklikte dört kez parçalandı ve taşları Bingöl'ün Sarıçiçek köyünün çevresine saçıldı.",
        "Köylüler önce bunları değersiz taş sandı. Sonra alıcılar geldi. Bir köylü gazetecilere, gramına 15 ile 60 dolar arasında fiyat verildiğini anlattı. Çevre illerden insanlar tarlalarda taş aramaya geldi.",
        "Kasım ayında maliye de köye geldi ve satışların vergilendirileceğini açıkladı. Köylüler itiraz etti: Bu taşlar toprağın doğal zenginliği değildi, gökten gelmişti.",
        "Bilim insanları 343 taşı kayda geçirdi. Bu, düşüşü belgelenen ilk howardit oldu. Bulgular, asteroit kuşağındaki Vesta'yı işaret ediyor.",
      ],
    },
    sources: [
      { label: "Unsalan et al. 2019, Meteoritics & Planetary Science", url: "https://arxiv.org/abs/2102.03733" },
      { label: "Diken, 9.11.2015", url: "https://www.diken.com.tr/?p=217279" },
      { label: "Vatan, 19.11.2015", url: "https://www.gazetevatan.com/yasam/maliye-goktasi-satanlarin-pesinde-886146" },
    ],
  },
  {
    id: 18782, slug: "peekskill", date: "1992-10-09", from: 202, pieces: 6,
    title: { en: "The best thing to happen to a Chevy Malibu", tr: "300 dolarlık arabanın şansı" },
    teaser: { en: "Peekskill, New York", tr: "Peekskill, New York" },
    body: {
      en: [
        "On a Friday evening a greenish fireball crossed the eastern United States, heading north-northeast. It was high school football night, so many people along the way already had video cameras running. Sixteen recordings survive.",
        "In Peekskill, seventeen-year-old Michelle Knapp heard something like a three-car crash outside. The trunk of her red 1980 Chevrolet Malibu was smashed through. Under the car lay a stone of more than 12 kg, still warm and smelling of sulfur. It had just missed the gas tank.",
        "She had only recently bought the car, for $300. A collector's wife paid $25,000 for the wreck, and three dealers bought the stone for $50,000. The car has since been shown in museums around the world.",
        "The videos did more than entertain. They showed the fall from so many angles that scientists could work out its path.",
      ],
      tr: [
        "Bir cuma akşamı yeşilimsi bir ateş topu, ABD'nin doğusunu kuzey-kuzeydoğu yönünde geçti. Liselerin futbol maçı akşamıydı, yani yol boyunca birçok kişi zaten kamerayla çekim yapıyordu. Düşüşün on altı ayrı kaydı var.",
        "Peekskill'de on yedi yaşındaki Michelle Knapp, dışarıdan üç araba çarpışmış gibi bir ses duydu. 1980 model kırmızı Chevrolet Malibu'sunun bagajı delinmişti. Arabanın altında 12 kg'dan ağır, hâlâ ılık ve kükürt kokan bir taş duruyordu. Benzin deposunu kıl payı ıskalamıştı.",
        "Arabayı kısa süre önce 300 dolara almıştı. Bir koleksiyoncunun eşi hurdaya 25.000 dolar verdi, taşı da üç satıcı 50.000 dolara aldı. Araba o günden beri dünyanın dört bir yanında müzelerde sergilendi.",
        "Videolar yalnızca eğlencelik değildi. Düşüşü o kadar çok açıdan gösteriyorlardı ki bilim insanları izlediği yolu hesaplayabildi.",
      ],
    },
    sources: [{ label: "Wikipedia: Peekskill meteorite", url: "https://en.wikipedia.org/wiki/Peekskill_meteorite" }],
  },
  {
    id: 23773, slug: "sylacauga", date: "1954-11-30", pieces: 2,
    title: { en: "Ann Hodges was napping on the couch", tr: "Ann Hodges kanepede uyuyordu" },
    teaser: { en: "Sylacauga, Alabama", tr: "Sylacauga, Alabama" },
    body: {
      en: [
        "Around midday a stone came through the ceiling of a rented house near Sylacauga, bounced off a console radio and hit Ann Hodges on the hip as she slept. She was the first person known to have been injured by a meteorite.",
        "By nightfall some 200 reporters and sightseers were in the yard. Then came the question of whose stone it was. Birdie Guy, who owned the house, sued for it. The public took Ann's side, and the case ended in a modest private settlement before it reached trial.",
        "Her husband turned down the Smithsonian's offer as too low. In the end Ann made a few hundred dollars at most. By 1956 the offers had dried up, and she gave the stone to the Alabama Museum of Natural History, where it still is.",
        "It weighs about 3.9 kg. The 5.56 kg in the catalogue counts everything recovered from this fall.",
      ],
      tr: [
        "Öğle saatlerinde bir taş, Sylacauga yakınındaki kiralık bir evin tavanını delip geçti. Bir radyoya çarpıp sekti ve uyuyan Ann Hodges'ın kalçasına vurdu. Hodges, bir göktaşıyla yaralandığı bilinen ilk insan oldu.",
        "Akşama kadar bahçeyi 200 kadar muhabir ve meraklı doldurdu. Ardından taşın kime ait olduğu tartışması başladı. Evin sahibi Birdie Guy taş için dava açtı. Kamuoyu Ann'in yanında durdu ve iş, mahkeme görülmeden mütevazı bir anlaşmayla kapandı.",
        "Kocası, Smithsonian'ın teklifini düşük bulup geri çevirdi. Sonunda Ann'in eline en fazla birkaç yüz dolar geçti. 1956'ya gelindiğinde teklifler kesilmişti. Ann taşı Alabama Doğa Tarihi Müzesi'ne bağışladı. Taş hâlâ orada.",
        "Ağırlığı yaklaşık 3,9 kg. Katalogdaki 5,56 kg, bu düşüşten toplanan her şeyin toplamı.",
      ],
    },
    sources: [
      { label: "Encyclopedia of Alabama", url: "https://encyclopediaofalabama.org/article/hodges-meteorite-strike-sylacauga-aerolite/" },
    ],
  },
  {
    id: 10039, slug: "ensisheim", date: "1492-11-07", pieces: 1,
    title: { en: "The stone on a chain", tr: "Zincire vurulan taş" },
    teaser: { en: "Ensisheim, Alsace", tr: "Ensisheim, Alsas" },
    body: {
      en: [
        "A stone of about 127 kg fell into a wheat field outside the walls of Ensisheim and dug a hole a metre deep. The fireball was seen up to 150 km away.",
        "Townspeople raised it from its hole and began breaking off pieces, until a magistrate stopped them to save it for King Maximilian.",
        "Maximilian was on his way to fight France. He and his advisors decided the stone was a good omen, and he ordered it kept in the local church, hung on a chain. The poet Sebastian Brant spread the news on printed broadsheets.",
        "It is the oldest recorded stony meteorite fall in Europe from which material survives. You can still see it in the town museum, a good deal smaller than when it landed.",
      ],
      tr: [
        "Yaklaşık 127 kg'lık bir taş, Ensisheim surlarının dışındaki bir buğday tarlasına düştü ve bir metre derinliğinde çukur açtı. Ateş topu 150 km öteden görülmüştü.",
        "Halk taşı çukurdan çıkardı ve parçalar koparmaya başladı. Bir yetkili, taşı Kral Maximilian'a saklamak için onları durdurdu.",
        "Maximilian, Fransa'ya karşı sefere gidiyordu. Danışmanlarıyla birlikte taşı iyiye yordu ve yerel kilisede zincire asılı olarak saklanmasını emretti. Şair Sebastian Brant haberi basılı el ilanlarıyla yaydı.",
        "Bu, Avrupa'da kayda geçen ve parçası günümüze ulaşan en eski taş göktaşı düşüşü. Taş bugün kasabanın müzesinde. Düştüğü günkü hâlinden epeyce küçük.",
      ],
    },
    sources: [{ label: "Wikipedia: Ensisheim meteorite", url: "https://en.wikipedia.org/wiki/Ensisheim_meteorite" }],
  },
  {
    id: 12434, slug: "laigle", date: "1803-04-26", pieces: 12,
    title: { en: "The day science believed the witnesses", tr: "Bilimin tanıklara inandığı gün" },
    teaser: { en: "L'Aigle, France", tr: "L'Aigle, Fransa" },
    body: {
      en: [
        "In the early afternoon more than 3,000 stones rained down on the town of L'Aigle in Normandy.",
        "Until then, most scholars treated stones from the sky as superstition. Ernst Chladni had argued in 1794 that they came from beyond Earth, but few were convinced.",
        "The French Academy of Sciences sent a young scientist, Jean-Baptiste Biot, to look into it. He came back with two kinds of evidence: many identical stones that had appeared all at once, and many witnesses who had seen a rain of stones thrown by the meteor.",
        "His report settled the matter. The study of meteorites as a science begins here.",
      ],
      tr: [
        "Öğleden sonranın ilk saatlerinde, Normandiya'daki L'Aigle kasabasının üzerine 3.000'den fazla taş yağdı.",
        "O güne kadar bilginlerin çoğu, gökten taş düşmesini batıl inanç sayıyordu. Ernst Chladni 1794'te bu taşların Dünya dışından geldiğini savunmuştu ama pek az kişiyi ikna edebilmişti.",
        "Fransız Bilimler Akademisi, olayı araştırması için genç bilim insanı Jean-Baptiste Biot'yu gönderdi. Biot iki tür kanıtla döndü: Birdenbire ortaya çıkmış, birbirinin aynısı çok sayıda taş ve meteorun saçtığı taş yağmurunu gören çok sayıda tanık.",
        "Raporu tartışmayı bitirdi. Göktaşlarını inceleyen bilim dalı burada başlıyor.",
      ],
    },
    sources: [{ label: "Wikipedia: L'Aigle (meteorite)", url: "https://en.wikipedia.org/wiki/L%27Aigle_(meteorite)" }],
  },
  {
    id: 48915, slug: "almahata-sitta", date: "2008-10-07", from: 281, pieces: 8,
    title: { en: "The one we saw coming", tr: "Geleceğini bildiğimiz taş" },
    teaser: { en: "Nubian Desert, Sudan", tr: "Nübye Çölü, Sudan" },
    body: {
      en: [
        "On 6 October 2008 Richard Kowalski, observing from Arizona, picked up a small asteroid. It was 20 hours from hitting Earth. Nobody had ever caught one before it arrived.",
        "Observers made 586 position measurements before the asteroid, 4 metres across, slipped into Earth's shadow. It entered over northern Sudan before dawn and exploded about 37 km up. An airline crew 1,400 km away, who had been warned, saw the flashes.",
        "That December, students and staff from the University of Khartoum searched the desert. In three days they had 15 pieces. Later searches brought the count to about 600, weighing 10.5 kg.",
        "The stones are named Almahata Sitta, Arabic for Station Six, after a stop on the railway across the desert. The catalogue lists 3.95 kg.",
      ],
      tr: [
        "6 Ekim 2008'de Arizona'dan gökyüzünü gözleyen Richard Kowalski küçük bir asteroit yakaladı. Dünya'ya çarpmasına 20 saat vardı. O güne dek hiçbiri gelmeden önce fark edilmemişti.",
        "Gözlemciler, 4 metre genişliğindeki asteroit Dünya'nın gölgesine girmeden önce 586 konum ölçümü yaptı. Asteroit, gün doğmadan Sudan'ın kuzeyinde atmosfere girdi ve yaklaşık 37 km yükseklikte patladı. Önceden uyarılan bir uçağın pilotları, 1.400 km öteden parlamaları gördü.",
        "Aralık ayında Hartum Üniversitesi'nin öğrencileri ve çalışanları çölü taradı. Üç günde 15 parça buldular. Sonraki aramalarla sayı 600'e, toplam ağırlık 10,5 kg'a ulaştı.",
        "Taşların adı Almahata Sitta. Arapçada Altıncı İstasyon demek ve çölü geçen demiryolundaki bir duraktan geliyor. Katalogda 3,95 kg yazıyor.",
      ],
    },
    sources: [{ label: "Wikipedia: 2008 TC3", url: "https://en.wikipedia.org/wiki/2008_TC3" }],
  },
  {
    id: 57165, slug: "chelyabinsk", date: "2013-02-15", pieces: 9,
    title: { en: "First the light, then the windows", tr: "Önce ışık, sonra camlar" },
    teaser: { en: "Chelyabinsk, Russia", tr: "Çelyabinsk, Rusya" },
    body: {
      en: [
        "At about 09:20 in the morning an asteroid some 18 metres wide crossed the sky over the southern Urals at 19 km per second. For a moment it was brighter than the Sun. Nobody had seen it coming: it approached from close to the Sun's direction.",
        "It exploded about 30 km up, with the energy of roughly 400 to 500 kilotons of TNT. The shock wave took minutes to arrive.",
        "When it did, windows blew in. 1,491 people sought medical treatment, mostly for cuts from broken glass, and around 7,200 buildings were damaged. Nobody died.",
        "One piece punched a hole in the ice of Lake Chebarkul. The 654 kg stone raised from the lake that October broke the scales, and itself, while being weighed.",
      ],
      tr: [
        "Sabah 09.20 sularında, 18 metre genişliğinde bir asteroit saniyede 19 km hızla Güney Ural göğünü boydan boya geçti. Bir an Güneş'ten bile parlaktı. Geldiğini kimse görmemişti, çünkü Güneş'e yakın bir yönden yaklaşmıştı.",
        "Yaklaşık 30 km yükseklikte, kabaca 400-500 kiloton TNT enerjisiyle patladı. Şok dalgasının yere ulaşması dakikalar sürdü.",
        "Dalga ulaştığında camlar içeri patladı. Çoğu cam kesikleri yüzünden 1.491 kişi tedavi için başvurdu, 7.200 kadar bina hasar gördü. Ölen olmadı.",
        "Bir parça, Çebarkul Gölü'nün buzunda delik açtı. Ekim ayında gölden çıkarılan 654 kg'lık taş, tartılırken hem tartıyı kırdı hem de kendisi parçalandı.",
      ],
    },
    sources: [{ label: "Wikipedia: Chelyabinsk meteor", url: "https://en.wikipedia.org/wiki/Chelyabinsk_meteor" }],
  },
  {
    id: 74388, slug: "winchcombe", date: "2021-02-28", pieces: 3,
    title: { en: "A pile of soot on the driveway", tr: "Garaj yolundaki kara toz" },
    teaser: { en: "Winchcombe, England", tr: "Winchcombe, İngiltere" },
    body: {
      en: [
        "At 21:54 a green fireball lit up Gloucestershire. Six camera networks and a good many doorbells recorded it, and more than 1,000 people reported it.",
        "The Wilcock family heard a sound but did not go out until morning. On their driveway lay a pile of dark stones and powder. They put it in a bag, and it went to London for study.",
        "It had not been rained on and was safely stored within 12 hours of landing. For a carbonaceous chondrite, that makes it about as fresh as samples brought back from asteroids by spacecraft.",
        "It was the first meteorite found in Britain since 1991. The Natural History Museum also took a square metre of the driveway, dent included.",
      ],
      tr: [
        "Saat 21.54'te yeşil bir ateş topu Gloucestershire'ı aydınlattı. Altı kamera ağı ve pek çok kapı zili kamerası onu kaydetti, 1.000'den fazla kişi gördüğünü bildirdi.",
        "Wilcock ailesi bir ses duydu ama sabaha kadar dışarı bakmadı. Garaj yollarında bir yığın koyu renkli taş ve toz duruyordu. Bir torbaya koydular, torba incelenmek üzere Londra'ya gitti.",
        "Üzerine yağmur yağmamış, düştükten sonraki 12 saat içinde koruma altına alınmıştı. Bu da onu, uzay araçlarının asteroitlerden getirdiği örnekler kadar taze bir karbonlu kondrit yapıyor.",
        "1991'den beri Britanya'da bulunan ilk göktaşıydı. Doğa Tarihi Müzesi, garaj yolunun çökmüş bir metrekaresini de aldı.",
      ],
    },
    sources: [{ label: "Wikipedia: Winchcombe meteorite", url: "https://en.wikipedia.org/wiki/Winchcombe_meteorite" }],
  },
  {
    id: 900002, slug: "koblenz", date: "2026-03-08", from: 225, pieces: 4,
    title: { en: "A hole the size of a football", tr: "Futbol topu büyüklüğünde bir delik" },
    teaser: { en: "Koblenz, Germany", tr: "Koblenz, Almanya" },
    body: {
      en: [
        "At 18:55 on a Sunday evening a fireball crossed western Europe from the southwest. More than 3,000 people reported it.",
        "Minutes later a stone broke through the roof of a house in Güls, a district of Koblenz, and ended up in a bedroom. People were home. Nobody was hurt.",
        "Early reports called it a probable chondrite. Researchers in Münster who examined tiny fragments found something rarer: a eucrite. That puts it in the same family as the stones of Sarıçiçek, the family linked to the asteroid Vesta.",
        "It has no official name yet. Registering a meteorite takes 20 grams placed in a scientific collection, and the main pieces are in private hands.",
      ],
      tr: [
        "Bir pazar akşamı saat 18.55'te, güneybatıdan gelen bir ateş topu Batı Avrupa göğünü geçti. 3.000'den fazla kişi gördüğünü bildirdi.",
        "Dakikalar sonra bir taş, Koblenz'in Güls semtinde bir evin çatısını deldi ve yatak odasında durdu. Evde insanlar vardı. Yaralanan olmadı.",
        "İlk haberler taşın muhtemelen kondrit olduğunu yazdı. Minik parçaları inceleyen Münsterli araştırmacılar daha nadir bir şey buldu: ökrit. Yani Sarıçiçek taşlarıyla aynı aileden, asteroit Vesta ile ilişkilendirilen aileden.",
        "Henüz resmî bir adı yok. Kayıt için 20 gramının bilimsel bir koleksiyona verilmesi gerekiyor. Büyük parçalar ise özel mülkiyette.",
      ],
    },
    sources: [
      { label: "Arbeitskreis Meteore", url: "https://www.meteoros.de/themen/meteore/meteoriten/der-meteoritenfall-von-koblenz-am-8-maerz-2026" },
      { label: "Wikipedia: Koblenz (Meteorit)", url: "https://de.wikipedia.org/wiki/Koblenz_(Meteorit)" },
      { label: "Wikipedia: 2026 Koblenz meteor", url: "https://en.wikipedia.org/wiki/2026_Koblenz_meteor" },
    ],
  },
];

/** Address of the page that gives a shared story its own preview. */
export const storyPath = (s: Story, lang: Lang) => `story/${s.slug}/${lang === "en" ? "" : `${lang}/`}`;
export const storyOf = (id: number) => STORIES.find((s) => s.id === id);
