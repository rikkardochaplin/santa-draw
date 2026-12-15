export type GiftCategory =
  | 'desk'
  | 'coffee'
  | 'cozy'
  | 'analog'
  | 'wellness'
  | 'games'

export type BudgetTier = 'under150k' | '150k_350k' | '350k_750k' | 'over750k'

export interface GiftIdea {
  id: string
  category: GiftCategory
  tier: BudgetTier
  title: { en: string; id: string }
  description: { en: string; id: string }
  priceLabel: { en: string; id: string }
}

export const GIFT_CATEGORIES: { id: GiftCategory | 'all'; label: { en: string; id: string } }[] = [
  { id: 'all', label: { en: 'All Ideas', id: 'Semua Ide' } },
  { id: 'coffee', label: { en: 'Coffee & Kitchen', id: 'Kopi & Dapur' } },
  { id: 'desk', label: { en: 'Desk & Everyday', id: 'Meja Kerja' } },
  { id: 'cozy', label: { en: 'Cozy & Home', id: 'Rumah & Nyaman' } },
  { id: 'analog', label: { en: 'Books & Stationery', id: 'Buku & Alat Tulis' } },
  { id: 'wellness', label: { en: 'Wellness & Travel', id: 'Self-Care & Travel' } },
  { id: 'games', label: { en: 'Tabletop & Fun', id: 'Board Game & Seru' } },
]

export const BUDGET_TIERS: { id: BudgetTier | 'all'; label: { en: string; id: string } }[] = [
  { id: 'all', label: { en: 'Any Budget', id: 'Semua Budget' } },
  { id: 'under150k', label: { en: 'Under $15 / Rp 150k', id: '< Rp 150rb' } },
  { id: '150k_350k', label: { en: '$15–$35 / Rp 150k–350k', id: 'Rp 150rb–350rb' } },
  { id: '350k_750k', label: { en: '$35–$75 / Rp 350k–750k', id: 'Rp 350rb–750rb' } },
  { id: 'over750k', label: { en: '$75+ / Rp 750k+', id: 'Rp 750rb+' } },
]

export const GIFT_IDEAS: GiftIdea[] = [
  {
    id: 'single-origin-beans',
    category: 'coffee',
    tier: 'under150k',
    title: { en: 'Single-Origin Specialty Coffee Beans (250g)', id: 'Biji Kopi Single-Origin Nusantara (250g)' },
    description: {
      en: 'Freshly roasted Gayo or Flores beans paired with tasting notes from a local roastery.',
      id: 'Roasting segar dari roastery lokal seperti Gayo, Flores, atau Kintamani lengkap dengan tasting notes.',
    },
    priceLabel: { en: '~$10 · Rp 110k', id: 'Rp 110rb' },
  },
  {
    id: 'brass-pen',
    category: 'analog',
    tier: '150k_350k',
    title: { en: 'Weighted Metal Rollerball Pen + Dotted Notebook', id: 'Pulpen Metal + Buku Catatan Dotted' },
    description: {
      en: 'Smooth fountain-feel ink paired with thick 120gsm cream paper for daily notes.',
      id: 'Pulpen berbobot nyaman dipakai dengan kertas krem 120gsm anti tembus tinta.',
    },
    priceLabel: { en: '~$22 · Rp 260k', id: 'Rp 260rb' },
  },
  {
    id: 'ceramic-pour-over',
    category: 'coffee',
    tier: '150k_350k',
    title: { en: 'Ceramic V60 Dripper & Glass Server', id: 'Dripper V60 Keramik & Server Kaca' },
    description: {
      en: 'Minimal matte stoneware pour-over kit for slow weekend mornings.',
      id: 'Set seduh manual bergaya minimalis untuk ritual ngopi santai di akhir pekan.',
    },
    priceLabel: { en: '~$25 · Rp 295k', id: 'Rp 295rb' },
  },
  {
    id: 'insulated-tumbler',
    category: 'wellness',
    tier: '350k_750k',
    title: { en: 'Ceramic-Lined Insulated Tumbler', id: 'Tumbler Insulated Lapis Keramik' },
    description: {
      en: 'Keeps iced matcha or hot americano fresh for 8 hours without metallic aftertaste.',
      id: 'Menjaga kopi panas atau dingin sampai 8 jam tanpa rasa logam.',
    },
    priceLabel: { en: '~$42 · Rp 480k', id: 'Rp 480rb' },
  },
  {
    id: 'soy-candle-cedar',
    category: 'cozy',
    tier: '150k_350k',
    title: { en: 'Hand-Poured Soy Wax Candle (Cedar & Fig)', id: 'Lilin Aromaterapi Soy Wax (Cedar & Fig)' },
    description: {
      en: 'Subtle woody-warm scent in a reusable amber apothecary jar.',
      id: 'Aroma hangat kayu & buah ara dalam gelas amber yang rapi untuk meja kamar.',
    },
    priceLabel: { en: '~$18 · Rp 210k', id: 'Rp 210rb' },
  },
  {
    id: 'felt-desk-mat',
    category: 'desk',
    tier: '150k_350k',
    title: { en: 'Merino Wool Felt Desk Mat', id: 'Alas Meja Kerja Wool Felt' },
    description: {
      en: 'Instantly warms up a home office setup and cushions wrists while typing.',
      id: 'Bikin meja kerja terasa lebih hangat, rapi, dan nyaman untuk keyboard & mouse.',
    },
    priceLabel: { en: '~$24 · Rp 275k', id: 'Rp 275rb' },
  },
  {
    id: 'card-game-pack',
    category: 'games',
    tier: 'under150k',
    title: { en: 'Compact Party Card Game (Scout / Codenames)', id: 'Permainan Kartu Grup (Scout / Codenames)' },
    description: {
      en: 'Easy to learn in two minutes and instantly playable at the gift exchange itself.',
      id: 'Bisa dipelajari dalam 2 menit dan langsung dimainkan bareng pas acara tukar kado.',
    },
    priceLabel: { en: '~$14 · Rp 145k', id: 'Rp 145rb' },
  },
  {
    id: 'gan-charger',
    category: 'desk',
    tier: '350k_750k',
    title: { en: 'Compact 65W GaN Multi-Port Charger', id: 'Charger GaN 65W Multi-Port Ringkas' },
    description: {
      en: 'One pocket-sized brick that charges laptop, phone, and earbuds at once.',
      id: 'Satu kepala charger mungil untuk laptop, HP, dan TWS sekaligus saat bepergian.',
    },
    priceLabel: { en: '~$38 · Rp 420k', id: 'Rp 420rb' },
  },
  {
    id: 'matcha-whisk-set',
    category: 'coffee',
    tier: '350k_750k',
    title: { en: 'Ceremonial Matcha Tin + Bamboo Whisk', id: 'Set Matcha Ceremonial + Chasen Bambu' },
    description: {
      en: 'Everything needed to whisk smooth café-grade iced matcha lattes at home.',
      id: 'Lengkap untuk bikin iced matcha latte halus ala kafe langsung di rumah.',
    },
    priceLabel: { en: '~$45 · Rp 520k', id: 'Rp 520rb' },
  },
  {
    id: 'linen-throw',
    category: 'cozy',
    tier: '350k_750k',
    title: { en: 'Waffle-Weave Cotton Throw Blanket', id: 'Selimut Sofa Katun Waffle-Weave' },
    description: {
      en: 'Breathable textured throw ideal for movie nights or chilly AC rooms.',
      id: 'Tekstur katun adem dan empuk, cocok buat ruangan ber-AC atau santai di sofa.',
    },
    priceLabel: { en: '~$40 · Rp 460k', id: 'Rp 460rb' },
  },
  {
    id: 'artisan-tea-sampler',
    category: 'cozy',
    tier: 'under150k',
    title: { en: 'Artisan Loose-Leaf Tea Tasting Flight', id: 'Set Sampel Teh Artisan Nusantara' },
    description: {
      en: 'Four curated loose-leaf tins (oolong, jasmine, spiced chai, chamomile) with infuser.',
      id: 'Empat varian teh daun pilihan lengkap dengan saringan stainless praktis.',
    },
    priceLabel: { en: '~$12 · Rp 135k', id: 'Rp 135rb' },
  },
  {
    id: 'packing-cubes',
    category: 'wellness',
    tier: '150k_350k',
    title: { en: 'Compression Travel Packing Cube Set', id: 'Set Packing Cube Kompresi Travel' },
    description: {
      en: 'Lightweight ripstop organizers that keep weekend bags effortlessly neat.',
      id: 'Bikin koper dan tas weekend trip jauh lebih teratur dan hemat tempat.',
    },
    priceLabel: { en: '~$20 · Rp 230k', id: 'Rp 230rb' },
  },
  {
    id: 'mini-bluetooth-speaker',
    category: 'desk',
    tier: 'over750k',
    title: { en: 'Portable Acoustic Bluetooth Speaker', id: 'Speaker Bluetooth Portabel Berkualitas' },
    description: {
      en: 'Clean tactile hardware with rich warm audio for desks, kitchens, and trips.',
      id: 'Desain ringkas dengan suara hangat jernih untuk kerja maupun kumpul keluarga.',
    },
    priceLabel: { en: '~$85 · Rp 950k', id: 'Rp 950rb' },
  },
  {
    id: 'instant-film-camera',
    category: 'analog',
    tier: 'over750k',
    title: { en: 'Instant Analog Camera + Film Pack', id: 'Kamera Instan Analog + Isi Film' },
    description: {
      en: 'Print physical holiday memories on the spot with a classic point-and-shoot.',
      id: 'Langsung cetak kenangan acara tukar kado dalam bentuk foto fisik.',
    },
    priceLabel: { en: '~$95 · Rp 1.1jt', id: 'Rp 1.1jt' },
  },
  {
    id: 'hand-cream-duo',
    category: 'wellness',
    tier: 'under150k',
    title: { en: 'Botanical Hand Cream & Lip Balm Set', id: 'Paket Hand Cream & Lip Balm Botanikal' },
    description: {
      en: 'Non-greasy shea butter & bergamot daily desk essentials.',
      id: 'Formula ringan tidak lengket, pas disimpan di tas atau meja kantor.',
    },
    priceLabel: { en: '~$11 · Rp 125k', id: 'Rp 125rb' },
  },
  {
    id: 'wooden-puzzle',
    category: 'games',
    tier: '150k_350k',
    title: { en: '500-Piece Illustrated Art Jigsaw Puzzle', id: 'Puzzle Ilustrasi 500 Keping' },
    description: {
      en: 'Matte-finish museum print puzzle for screen-free holiday evenings.',
      id: 'Aktivitas santai bebas layar dengan ilustrasi estetik yang bisa dipajang.',
    },
    priceLabel: { en: '~$22 · Rp 250k', id: 'Rp 250rb' },
  },
]
