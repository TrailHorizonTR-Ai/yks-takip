// Hazır YKS 2027 sayısal planı (mezun öğrenci, kademeli başlangıç).
// Koç panelindeki "Hazır YKS planını yükle" düğmesi bu görevleri öğrencinin hesabına ekler.
// Her hafta Pazartesi başlar. Görevler, günlük ders düzenine göre haftanın günlerine dağıtılır
// (day: 0 = Pazartesi … 6 = Pazar, null = haftalık görev).

export const PLAN_START = '2026-12-21';
export const EXAM_DATE = '2027-06-19'; // TYT

// Günlük ders düzeni: Matematik ve Geometri her gün (Pzt–Cmt), diğer dersler belirli günlerde.
const SUBJECT_DAYS = {
  Matematik: [0, 1, 2, 3, 4, 5],
  Geometri: [0, 1, 2, 3, 4, 5],
  Fizik: [0, 3, 4],
  Kimya: [1, 3, 4],
  Biyoloji: [1, 2, 5],
  Türkçe: [0, 2],
  Sosyal: [5],
};

const W = [
  // 1 — 21 Aralık
  [['Genel', 'Alışma haftası: günde yaklaşık 5 saat'],
   ['Matematik', 'TYT: Temel kavramlar'], ['Matematik', 'TYT: Sayı basamakları'], ['Matematik', 'TYT: Bölünebilme, EBOB-EKOK'],
   ['Geometri', 'TYT: Doğruda ve üçgende açılar'], ['Geometri', 'TYT: Dik üçgen'],
   ['Fizik', 'TYT: Fizik bilimine giriş'], ['Fizik', 'TYT: Madde ve özellikleri'], ['Fizik', 'TYT: Hareket'],
   ['Kimya', 'TYT: Kimya bilimi'], ['Kimya', 'TYT: Atom modelleri'], ['Kimya', 'TYT: Periyodik sistem'],
   ['Biyoloji', 'TYT: Canlıların ortak özellikleri'], ['Biyoloji', 'TYT: Temel bileşenler'],
   ['Türkçe', 'TYT: Sözcükte anlam'],
   ['Deneme', 'Seviye belirleme: 1 TYT denemesi'], ['Deneme', 'Seviye belirleme: 1 AYT denemesi']],
  // 2 — 28 Aralık
  [['Genel', 'Alışma haftası: günde yaklaşık 6 saat'],
   ['Matematik', 'TYT: Rasyonel ve ondalık sayılar'], ['Matematik', 'TYT: Basit eşitsizlikler'], ['Matematik', 'TYT: Mutlak değer'],
   ['Matematik', 'AYT: Fonksiyonlar (bileşke, ters)'],
   ['Geometri', 'TYT: İkizkenar ve eşkenar üçgen'], ['Geometri', 'TYT: Açıortay, kenarortay'],
   ['Fizik', 'TYT: Kuvvet ve Newton yasaları'], ['Fizik', 'TYT: Enerji'],
   ['Kimya', 'TYT: Kimyasal türler arası etkileşimler'], ['Kimya', 'TYT: Maddenin halleri'],
   ['Biyoloji', 'TYT: Hücre'], ['Biyoloji', 'TYT: Madde geçişleri'],
   ['Türkçe', 'TYT: Cümlede anlam']],
  // 3 — 4 Ocak
  [['Genel', 'Alışma haftası: günde yaklaşık 7 saat'],
   ['Matematik', 'TYT: Üslü sayılar'], ['Matematik', 'TYT: Köklü sayılar'], ['Matematik', 'TYT: Çarpanlara ayırma'], ['Matematik', 'TYT: Oran-orantı'],
   ['Matematik', 'AYT: Polinomlar'],
   ['Geometri', 'TYT: Eşlik ve benzerlik'], ['Geometri', 'TYT: Üçgende alan'],
   ['Fizik', 'TYT: Isı, sıcaklık, genleşme'], ['Fizik', 'TYT: Basınç'], ['Fizik', 'TYT: Kaldırma kuvveti'],
   ['Fizik', 'AYT: Vektörler, bağıl hareket'],
   ['Kimya', 'TYT: Kimyanın temel kanunları'], ['Kimya', 'TYT: Mol'], ['Kimya', 'TYT: Kimyasal tepkimeler'],
   ['Biyoloji', 'TYT: Canlıların sınıflandırılması'], ['Biyoloji', 'TYT: Hücre bölünmeleri'],
   ['Türkçe', 'TYT: Ses bilgisi'], ['Türkçe', 'TYT: Yazım kuralları'], ['Türkçe', 'TYT: Noktalama']],
  // 4 — 11 Ocak
  [['Genel', 'Alışma haftası: günde yaklaşık 8 saat'],
   ['Matematik', 'TYT: Denklem çözme'], ['Matematik', 'TYT: Sayı, kesir, yaş problemleri'], ['Matematik', 'TYT: Yüzde, kâr-zarar problemleri'],
   ['Matematik', 'AYT: 2. dereceden denklemler'], ['Matematik', 'AYT: Parabol'],
   ['Geometri', 'TYT: Çokgenler'], ['Geometri', 'TYT: Dörtgenler'],
   ['Fizik', 'TYT: Elektrostatik'], ['Fizik', 'TYT: Elektrik akımı'], ['Fizik', 'AYT: Newton yasaları, sürtünme'],
   ['Kimya', 'TYT: Karışımlar'], ['Kimya', 'TYT: Asitler, bazlar, tuzlar'],
   ['Biyoloji', 'TYT: Kalıtım'],
   ['Türkçe', 'TYT: Sözcük türleri'], ['Türkçe', 'TYT: Ekler']],
  // 5 — 18 Ocak
  [['Genel', 'Tam program başlıyor: günde yaklaşık 9 saat'],
   ['Matematik', 'TYT: Karışım, hareket, işçi problemleri'], ['Matematik', 'TYT: Grafik problemleri'], ['Matematik', 'TYT: Kümeler'], ['Matematik', 'TYT: Mantık'],
   ['Matematik', 'AYT: Eşitsizlikler'],
   ['Geometri', 'TYT: Çember ve daire'], ['Geometri', 'TYT: Katı cisimler'],
   ['Fizik', 'TYT: Manyetizma'], ['Fizik', 'TYT: Dalgalar'], ['Fizik', 'AYT: Atışlar'],
   ['Kimya', 'TYT: Kimya her yerde'], ['Kimya', 'TYT Kimya genel tekrarı'], ['Kimya', 'AYT: Modern atom teorisi'],
   ['Biyoloji', 'TYT: Ekosistem ekolojisi'], ['Biyoloji', 'TYT Biyoloji genel tekrarı'],
   ['Türkçe', 'TYT: Cümlenin öğeleri'], ['Türkçe', 'TYT: Cümle türleri']],
  // 6 — 25 Ocak
  [['Matematik', 'TYT: Permütasyon, kombinasyon'], ['Matematik', 'TYT: Olasılık'], ['Matematik', 'TYT: Veri ve istatistik'],
   ['Matematik', 'AYT: Trigonometri I'],
   ['Geometri', 'TYT: Analitik geometriye giriş'],
   ['Fizik', 'TYT: Optik'], ['Fizik', 'AYT: İş, güç, enerji'], ['Fizik', 'AYT: İtme ve momentum'],
   ['Kimya', 'AYT: Gazlar'],
   ['Biyoloji', 'AYT: Sinir sistemi'],
   ['Türkçe', 'TYT: Anlatım bozuklukları'],
   ['Deneme', 'TYT denemesi']],
  // 7 — 1 Şubat
  [['Genel', 'YKS başvurusunu yap (son gün 2 Mart)'],
   ['Matematik', 'AYT: Trigonometri II'],
   ['Geometri', 'AYT: Çemberde açı, teğet, kiriş'],
   ['Fizik', 'AYT: Tork ve denge'], ['Fizik', 'AYT: Kütle merkezi'], ['Fizik', 'AYT: Basit makineler'],
   ['Kimya', 'AYT: Sıvı çözeltiler, çözünürlük'],
   ['Biyoloji', 'AYT: Endokrin sistem'], ['Biyoloji', 'AYT: Duyu organları'],
   ['Sosyal', 'TYT: Tarih'],
   ['Deneme', 'Cumartesi: TYT denemesi']],
  // 8 — 8 Şubat
  [['Matematik', 'AYT: Üstel ve logaritmik fonksiyonlar'],
   ['Fizik', 'AYT: Elektrik alan ve potansiyel'], ['Fizik', 'AYT: Kondansatör'],
   ['Kimya', 'AYT: Tepkimelerde enerji'], ['Kimya', 'AYT: Tepkime hızı'],
   ['Biyoloji', 'AYT: Destek ve hareket sistemi'], ['Biyoloji', 'AYT: Sindirim sistemi'],
   ['Sosyal', 'TYT: Tarih'],
   ['Deneme', 'Cumartesi: TYT denemesi']],
  // 9 — 15 Şubat
  [['Matematik', 'AYT: Diziler'],
   ['Geometri', 'AYT: Doğrunun analitiği'],
   ['Fizik', 'AYT: Manyetik alan ve indüksiyon'],
   ['Kimya', 'AYT: Kimyasal denge'],
   ['Biyoloji', 'AYT: Dolaşım sistemi'], ['Biyoloji', 'AYT: Bağışıklık'],
   ['Sosyal', 'TYT: Coğrafya'],
   ['Deneme', 'Cumartesi: TYT denemesi']],
  // 10 — 22 Şubat
  [['Genel', 'YKS başvurusu yapıldı mı kontrol et (son gün 2 Mart)'],
   ['Matematik', 'AYT: Limit ve süreklilik'],
   ['Fizik', 'AYT: Alternatif akım, transformatör'],
   ['Kimya', 'AYT: Asit-baz dengesi'], ['Kimya', 'AYT: Çözünürlük dengesi'],
   ['Biyoloji', 'AYT: Solunum sistemi'], ['Biyoloji', 'AYT: Boşaltım sistemi'],
   ['Sosyal', 'TYT: Coğrafya'],
   ['Deneme', 'Cumartesi: TYT denemesi']],
  // 11 — 1 Mart
  [['Matematik', 'AYT: Türev I (kurallar)'],
   ['Fizik', 'AYT: Çembersel hareket'], ['Fizik', 'AYT: Kütle çekim, Kepler yasaları'],
   ['Kimya', 'AYT: Elektrokimya'],
   ['Biyoloji', 'AYT: Üreme sistemi'], ['Biyoloji', 'AYT: Büyüme ve gelişme'],
   ['Sosyal', 'TYT: Felsefe'],
   ['Deneme', 'Cumartesi: TYT denemesi']],
  // 12 — 8 Mart
  [['Matematik', 'AYT: Türev II (grafik, maksimum-minimum)'],
   ['Fizik', 'AYT: Basit harmonik hareket'], ['Fizik', 'AYT: Dalga mekaniği'],
   ['Kimya', 'AYT: Karbon kimyasına giriş'],
   ['Biyoloji', 'AYT: Komünite ve popülasyon ekolojisi'],
   ['Sosyal', 'TYT: Din kültürü'],
   ['Deneme', 'Cumartesi: TYT denemesi'], ['Deneme', 'Pazar: ilk AYT denemesi']],
  // 13 — 15 Mart
  [['Matematik', 'AYT: Belirsiz integral'],
   ['Fizik', 'AYT: Atom fiziği'],
   ['Kimya', 'AYT: Organik bileşikler'],
   ['Biyoloji', 'AYT: Genden proteine'],
   ['Deneme', 'Cumartesi: TYT denemesi'], ['Deneme', 'Pazar: AYT denemesi']],
  // 14 — 22 Mart
  [['Matematik', 'AYT: Belirli integral, alan hesabı'],
   ['Fizik', 'AYT: Modern fizik ve uygulamaları'],
   ['Kimya', 'AYT: Fonksiyonel gruplar'], ['Kimya', 'AYT: Enerji kaynakları'],
   ['Biyoloji', 'AYT: Fotosentez ve kemosentez'], ['Biyoloji', 'AYT: Hücresel solunum'],
   ['Deneme', 'Cumartesi: TYT denemesi'], ['Deneme', 'Pazar: AYT denemesi']],
  // 15 — 29 Mart
  [['Matematik', 'AYT: Olasılık ve binom tekrarı'],
   ['Geometri', 'AYT: Çemberin analitiği'], ['Geometri', 'AYT: Dönüşüm geometrisi'],
   ['Biyoloji', 'AYT: Bitki biyolojisi'],
   ['Deneme', 'Cumartesi: TYT denemesi'], ['Deneme', 'Pazar: AYT denemesi']],
  // 16 — 5 Nisan
  [['Geometri', 'AYT: Katı cisimler'], ['Geometri', 'Genel geometri tekrarı'],
   ['Biyoloji', 'AYT: Canlılar ve çevre'],
   ['Genel', 'Bitmeyen konuların listesini çıkar'],
   ['Deneme', 'Cumartesi: TYT denemesi'], ['Deneme', 'Pazar: AYT denemesi']],
  // 17 — 12 Nisan
  [['Genel', 'Eksik kapatma: denemelerde en çok yanlış çıkan 5–6 konu'],
   ['Deneme', 'Cumartesi: TYT denemesi'], ['Deneme', 'Pazar: AYT denemesi']],
];

const CAMP = [
  ['Deneme', '1. TYT denemesi'], ['Deneme', '2. TYT denemesi'],
  ['Deneme', '1. AYT denemesi'], ['Deneme', '2. AYT denemesi'],
  ['Genel', 'Her denemenin analizini aynı gün yap'],
  ['Genel', 'Sabah blokları: zayıf konu çalışması'],
  ['Genel', 'Öğleden sonra: branş denemeleri'],
];
// 18–21 (19 Nisan – 16 Mayıs)
for (let i = 0; i < 4; i++) W.push([...CAMP]);
// 22–24 (17 Mayıs – 6 Haziran)
for (let i = 0; i < 3; i++) W.push([
  ['Deneme', '1. TYT denemesi (sınav saatinde, gerçek sürede)'], ['Deneme', '2. TYT denemesi (sınav saatinde, gerçek sürede)'],
  ['Deneme', '1. AYT denemesi (sınav saatinde, gerçek sürede)'], ['Deneme', '2. AYT denemesi (sınav saatinde, gerçek sürede)'],
  ['Genel', 'Her denemenin analizini aynı gün yap'],
  ['Genel', `Yanlış defterinin ${i + 1}. üçte birini oku`],
]);
// 25 — 7 Haziran
W.push([
  ['Deneme', 'Son tam TYT denemesi'], ['Deneme', 'Son tam AYT denemesi'],
  ['Matematik', 'Formül listesi tekrarı'], ['Fizik', 'Formül listesi tekrarı'],
  ['Kimya', 'Özet tekrarı'], ['Biyoloji', 'Özet tekrarı'],
]);
// 26 — 14 Haziran (sınav haftası)
W.push([
  ['Genel', 'Yeni konu yok, yalnızca hafif tekrar'],
  ['Genel', 'Sınava giriş belgesini ve kimliği hazırla'],
  ['Genel', 'Erken yat; 18 Haziran akşamı ders yok'],
]);

function addDays(isoDate, n) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const x = new Date(y, m - 1, d + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

function pickDay(subject, title, used) {
  const t = title.toLowerCase();
  if (t.startsWith('cumartesi')) return 5;
  if (t.startsWith('pazar')) return 6;
  if (subject === 'Deneme') {
    // TYT denemeleri Salı ve Cumartesi, AYT denemeleri Perşembe ve Pazar (tek deneme varsa hafta sonu)
    const opts = title.includes('AYT') ? [3, 6] : [1, 5];
    const key = title.includes('AYT') ? 'AYT' : 'TYT';
    used[key] = (used[key] || 0) + 1;
    return opts[(used[key] - 1) % opts.length];
  }
  if (subject === 'Genel') {
    if (/listesini|yanlış defterinin/i.test(title)) return 6;
    if (/giriş belgesini/i.test(title)) return 3;
    if (/18 haziran/i.test(title)) return 4;
    if (/başvurusunu yap/i.test(title)) return 3;       // 4 Şubat Perşembe
    if (/kontrol et \(son gün/i.test(title)) return 4;  // 26 Şubat Cuma
    if (/^Eksik kapatma/i.test(title)) return 0;
    return null; // bilgi notu: plana görev olarak eklenmez
  }
  return undefined; // derse göre dağıtılacak
}

function distribute(items, weekIndex, isLastWeek) {
  const out = [];
  const used = {};
  const nT = items.filter(([s, t]) => s === 'Deneme' && !t.includes('AYT')).length;
  const nA = items.filter(([s, t]) => s === 'Deneme' && t.includes('AYT')).length;
  if (nT === 1) used.TYT = 1; // tek TYT denemesi → Cumartesi
  if (nA === 1) used.AYT = 1; // tek AYT denemesi → Pazar
  const bySubject = {};
  for (const [subject, title] of items) {
    const d = pickDay(subject, title, used);
    if (d === undefined) (bySubject[subject] = bySubject[subject] || []).push(title);
    else if (d !== null) out.push([subject, title, d]);
  }
  // Konuları dersin günlerine eşit aralıklarla yay
  for (const [subject, titles] of Object.entries(bySubject)) {
    const days = SUBJECT_DAYS[subject] || [0, 1, 2, 3, 4, 5];
    const offset = subject === 'Geometri' ? 1 : 0;
    titles.forEach((title, i) => {
      const slot = Math.floor((i * days.length) / titles.length);
      out.push([subject, title, days[(slot + offset) % days.length]]);
    });
  }
  // Her gün: 20 paragraf sorusu ve 10 sayfa kitap okuma (sınav haftasında 14–18 Haziran)
  const routineDays = isLastWeek ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6];
  for (const d of routineDays) {
    out.push(['Türkçe', '20 paragraf sorusu', d]);
    out.push(['Kitap', '10 sayfa kitap okuma', d]);
  }
  if (!isLastWeek) out.push(['Genel', 'Haftalık tekrar ve yanlış defteri', 6]);
  // Gün sırasına, sonra derse göre sırala
  const ORDER = ['Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe', 'Sosyal', 'Kitap', 'Deneme', 'Genel'];
  out.sort((a, b) => (a[2] ?? 7) - (b[2] ?? 7) || ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));
  return out;
}

export const PLAN_WEEKS = W.map((items, i) => {
  const week_start = addDays(PLAN_START, i * 7);
  const tasks = distribute(items, i, i === W.length - 1).map(([subject, title, day]) => ({
    subject, title, due_date: day == null ? null : addDays(week_start, day),
    // Hedefler: konu görevleri 50 soru, "20 paragraf sorusu" 20 soru, "10 sayfa kitap okuma" 10 sayfa
    target_questions: /^(TYT|AYT): /.test(title) ? 50 : /^(\d+) /.test(title) ? parseInt(title, 10) : null,
    unit: /sayfa/.test(title) ? 'sayfa' : 'soru',
  }));
  return { week: i + 1, week_start, tasks };
});

// Çalışma kaydındaki konu listesi: plandaki konular (sırasıyla) + her ders için ek seçenekler
const EXTRA_TOPICS = {
  Matematik: ['TYT: Problemler (karışık)', 'Karışık soru çözümü'],
  Geometri: ['Karışık soru çözümü'],
  Fizik: ['Karışık soru çözümü'], Kimya: ['Karışık soru çözümü'], Biyoloji: ['Karışık soru çözümü'],
  Türkçe: ['TYT: Paragraf', 'TYT: Dil bilgisi (karışık)'],
  Sosyal: ['TYT: Tarih', 'TYT: Coğrafya', 'TYT: Felsefe', 'TYT: Din kültürü'],
  Deneme: ['TYT denemesi', 'AYT denemesi', 'Branş denemesi', 'Deneme analizi'],
  Tekrar: ['Yanlış defteri', 'Haftalık tekrar', 'Formül tekrarı'],
};
export const TOPICS = (() => {
  const t = {};
  for (const items of W) for (const [subject, title] of items) {
    if (!/^(TYT|AYT): /.test(title)) continue;
    (t[subject] = t[subject] || []);
    if (!t[subject].includes(title)) t[subject].push(title);
  }
  for (const [s, extra] of Object.entries(EXTRA_TOPICS)) {
    t[s] = t[s] || [];
    for (const x of extra) if (!t[s].includes(x)) t[s].push(x);
  }
  return t;
})();
