// Generates src/data/data.json. Run from the project root: node scripts/generate-mock-data.mjs
import { writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";

const DEMO_PASSWORD = "demo1234";
const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
const id = (prefix, n) => prefix + String(n).padStart(24 - prefix.length, "0");
const img = (seed) => ({ url: `https://picsum.photos/seed/${seed}/800/800`, publicId: `mock/${seed}` });
const gel = (v) => Math.round(v * 100);
let day = 0;
const date = () => new Date(Date.UTC(2026, 10, 1 + day++)).toISOString();

const users = [
  { _id: id("64a", 1), name: "ადმინი", email: "admin@pirveli.test", role: "admin", emailVerified: true },
  { _id: id("64a", 2), name: "ნინო ბერიძე", email: "nino@pirveli.test", role: "seller", emailVerified: true },
  { _id: id("64a", 3), name: "გიორგი კაპანაძე", email: "giorgi@pirveli.test", role: "seller", emailVerified: true },
  { _id: id("64a", 4), name: "მარიამ ლომიძე", email: "mariam@pirveli.test", role: "seller", emailVerified: true },
  { _id: id("64a", 5), name: "დავით ჯაფარიძე", email: "davit@pirveli.test", role: "buyer", emailVerified: true },
  { _id: id("64a", 6), name: "ანა გელაშვილი", email: "ana@pirveli.test", role: "buyer", emailVerified: false },
  { _id: id("64a", 7), name: "ლევან ხუციშვილი", email: "levan@pirveli.test", role: "seller", emailVerified: true },
  { _id: id("64a", 8), name: "თამარ ჩხეიძე", email: "tamar@pirveli.test", role: "seller", emailVerified: true },
  { _id: id("64a", 9), name: "ნიკა მესხი", email: "nika@pirveli.test", role: "seller", emailVerified: true },
].map((u) => ({ ...u, passwordHash: hash, status: "active", createdAt: date() }));

const cat = (n, name, slug) => ({ _id: id("64b", n), name, slug, parent: null, order: n, isActive: true });
const categories = [
  cat(1, "სამკაულები", "jewelry"),
  cat(2, "კერამიკა", "ceramics"),
  cat(3, "თექა", "felt"),
  cat(4, "ტექსტილი", "textiles"),
  cat(5, "ხის ნაკეთობები", "wood"),
  cat(6, "ტყავის ნაწარმი", "leather"),
  cat(7, "ხელოვნება", "art"),
  cat(8, "სახლი და დეკორი", "home-decor"),
];
const C = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

const shop = (n, owner, name, slug, bio, tbilisi, regions, status = "approved") => ({
  _id: id("64c", n),
  owner: id("64a", owner),
  name,
  slug,
  bio,
  logo: img(`${slug}-logo`),
  banner: img(`${slug}-banner`),
  status,
  shipping: { tbilisi: gel(tbilisi), regions: gel(regions), processingDays: 3 },
  payout: { bankName: "საქართველოს ბანკი", iban: `GE00BG00000000000000000${n}`, accountHolder: "" },
  approvedAt: status === "approved" ? date() : null,
  createdAt: date(),
});
const shops = [
  shop(1, 2, "მინანქრის სახლი", "minankris-sakhli", "ტიხრული მინანქრის სამკაულები, ხელით შექმნილი თბილისში.", 5, 10),
  shop(2, 3, "თიხის ფერები", "tikhis-perebi", "კერამიკა და ჭურჭელი ქართული ორნამენტებით.", 7, 12),
  shop(3, 4, "თექის სამყარო", "tekis-samkaro", "ბუნებრივი მატყლის თექის ნაწარმი თუშეთიდან.", 6, 10),
  shop(4, 6, "ანას ხის სახელოსნო", "anas-khis-saxelosno", "ხის სათამაშოები და სამზარეულოს ნივთები.", 5, 10, "pending"),
  shop(5, 7, "კაკლის სახელოსნო", "kaklis-saxelosno", "კაკლის ხის ჭურჭელი და დეკორი, ხელით გამოთლილი კახეთში.", 6, 12),
  shop(6, 8, "ტყავის ოსტატი", "tyavis-ostati", "ნატურალური ტყავის ჩანთები და აქსესუარები ქუთაისიდან.", 5, 10),
  shop(7, 9, "ხალიჩის ძაფი", "khalichis-dzapi", "ხელით ნაქსოვი ფარდაგები და ტექსტილი ძველი ქართული ორნამენტებით.", 8, 15),
];
for (const s of shops) s.payout.accountHolder = users.find((u) => u._id === s.owner).name;

let pn = 0;
let vn = 0;
const product = (shopN, category, title, slug, price, description, extra = {}) => ({
  _id: id("64d", ++pn),
  shop: id("64c", shopN),
  category: C[category],
  title,
  slug,
  description,
  tags: extra.tags ?? [],
  images: [img(slug), img(`${slug}-2`)],
  price: gel(price),
  stock: extra.stock === undefined ? 10 : extra.stock,
  options: extra.options ?? [],
  variants: (extra.variants ?? []).map((v) => ({ _id: id("64e", ++vn), sku: null, ...v, price: gel(v.price) })),
  personalization: extra.personalization ?? { enabled: false, label: null, maxLength: 100, required: false },
  status: "active",
  salesCount: extra.sales ?? 0,
  createdAt: date(),
});

const sizes = (name, values, prices, stock = 5) => ({
  options: [{ name, values }],
  variants: values.map((v, i) => ({ optionValues: { [name]: v }, price: prices[i], stock })),
});

const products = [
  product(1, "jewelry", "მინანქრის საყურეები „ვაზი“", "minankris-sayureebi-vazi", 120, "ვერცხლის საყურეები ტიხრული მინანქრით, ვაზის მოტივით.", { tags: ["მინანქარი", "ვერცხლი", "საყურე"], sales: 24 }),
  product(1, "jewelry", "მინანქრის გულსაკიდი „ბორჯღალი“", "minankris-gulsakidi-borjgali", 95, "ბორჯღალის ორნამენტი, ვერცხლის ჯაჭვით.", { tags: ["ბორჯღალი", "გულსაკიდი"], sales: 31, ...sizes("ჯაჭვის სიგრძე", ["40 სმ", "45 სმ", "50 სმ"], [95, 100, 105]) }),
  product(1, "jewelry", "ბეჭედი მინანქრით", "bechedi-minanqrit", 150, "ვერცხლის ბეჭედი ცისფერი მინანქრით.", { tags: ["ბეჭედი"], ...sizes("ზომა", ["16", "17", "18", "19"], [150, 150, 150, 160], 3) }),
  product(1, "jewelry", "სამაჯური სახელით", "samaji-saxelit", 80, "მინანქრის სამაჯური შენი არჩეული სახელით ან ინიციალებით.", { tags: ["პერსონალური", "საჩუქარი"], stock: null, personalization: { enabled: true, label: "სახელი ან ინიციალები", maxLength: 12, required: true } }),
  product(2, "ceramics", "ხელით მოხატული ჯამი", "khelit-moxatuli-jami", 45, "კერამიკული ჯამი ქართული ორნამენტით, მიკროტალღურისთვის უსაფრთხო.", { tags: ["ჯამი", "ჭურჭელი"], sales: 40 }),
  product(2, "ceramics", "ღვინის დოქი", "gvinis-doqi", 70, "ტრადიციული ფორმის თიხის დოქი, 1 ლიტრი.", { tags: ["ღვინო", "დოქი"], sales: 18 }),
  product(2, "ceramics", "ყავის ფინჯნების ნაკრები", "yavis-finjnebis-nakrebi", 85, "ორი ფინჯანი და ლამბაქი, მინანქრის ჭიქურით.", { tags: ["ყავა", "ნაკრები"], ...{ options: [{ name: "ფერი", values: ["ლურჯი", "მწვანე", "თეთრი"] }], variants: [{ optionValues: { "ფერი": "ლურჯი" }, price: 85, stock: 4 }, { optionValues: { "ფერი": "მწვანე" }, price: 85, stock: 2 }, { optionValues: { "ფერი": "თეთრი" }, price: 80, stock: 6 }] } }),
  product(2, "home-decor", "კერამიკული ვაზა", "keramikuli-vaza", 110, "მაღალი ვაზა რელიეფური ზედაპირით.", { tags: ["ვაზა", "დეკორი"], stock: 3 }),
  product(2, "ceramics", "თეფში წარწერით", "tefshi-tsartserit", 60, "მოხატული თეფში შენი არჩეული წარწერით — საუკეთესო საჩუქარი.", { stock: null, personalization: { enabled: true, label: "წარწერა", maxLength: 30, required: true }, tags: ["საჩუქარი"] }),
  product(3, "felt", "თექის ჩუსტები", "tekis-chustebi", 55, "თბილი თექის ჩუსტები ნატურალური მატყლისგან.", { tags: ["ჩუსტები", "მატყლი"], sales: 52, ...sizes("ზომა", ["36-37", "38-39", "40-41", "42-43"], [55, 55, 60, 60], 6) }),
  product(3, "felt", "თექის ქუდი", "tekis-qudi", 65, "ტრადიციული ფორმის თექის ქუდი.", { tags: ["ქუდი"], sales: 12 }),
  product(3, "home-decor", "თექის ხალიჩა", "tekis-xalicha", 320, "ხელნაკეთი თექის ხალიჩა, 120×80 სმ.", { tags: ["ხალიჩა", "ინტერიერი"], stock: 2 }),
  product(3, "felt", "თექის სათამაშო ცხვარი", "tekis-satamasho-cxvari", 30, "რბილი სათამაშო ბავშვებისთვის.", { tags: ["სათამაშო", "ბავშვები"], sales: 33 }),
  product(3, "textiles", "მატყლის შარფი", "matylis-sharfi", 75, "ხელით ნაქსოვი შარფი ბუნებრივი ფერებით.", { tags: ["შარფი"], ...{ options: [{ name: "ფერი", values: ["ნაცრისფერი", "ყავისფერი"] }], variants: [{ optionValues: { "ფერი": "ნაცრისფერი" }, price: 75, stock: 5 }, { optionValues: { "ფერი": "ყავისფერი" }, price: 75, stock: 0 }] } }),
  product(1, "art", "მინანქრის ხატი", "minankris-xati", 450, "ტიხრული მინანქრის ხატი, ხის ჩარჩოში.", { tags: ["ხატი", "ხელოვნება"], stock: 1 }),
  product(2, "art", "კედლის კერამიკული პანო", "kedlis-panno", 280, "კერამიკული ფილებისგან აწყობილი პანო.", { tags: ["პანო", "ინტერიერი"], stock: 2 }),
  product(5, "wood", "კაკლის საჭრელი დაფა", "kaklis-sachreli-dafa", 65, "მყარი კაკლის დაფა, დამუშავებული სელის ზეთით.", { tags: ["სამზარეულო", "დაფა"], sales: 21 }),
  product(5, "wood", "ხის კოვზების ნაკრები", "khis-kovzebis-nakrebi", 40, "სამი ხელით გამოთლილი კოვზი სხვადასხვა ზომის.", { tags: ["კოვზი", "ნაკრები"], sales: 15 }),
  product(5, "home-decor", "ხის სასანთლე", "khis-sasantle", 35, "კაკლის ხის სასანთლე ჩაღრმავებული ორნამენტით.", { tags: ["სანთელი", "დეკორი"] }),
  product(6, "leather", "ტყავის ჩანთა", "tyavis-chanta", 220, "ნატურალური ტყავის მხრის ჩანთა, ხელით ნაკერი.", { tags: ["ჩანთა"], stock: 4, ...{ options: [{ name: "ფერი", values: ["ყავისფერი", "შავი"] }], variants: [{ optionValues: { "ფერი": "ყავისფერი" }, price: 220, stock: 2 }, { optionValues: { "ფერი": "შავი" }, price: 230, stock: 2 }] } }),
  product(6, "leather", "ტყავის საფულე ინიციალებით", "tyavis-safule", 70, "კომპაქტური საფულე, შენი ინიციალების ამოტვიფრით.", { stock: null, tags: ["საფულე", "საჩუქარი"], personalization: { enabled: true, label: "ინიციალები", maxLength: 3, required: false } }),
  product(6, "leather", "ტყავის ქამარი", "tyavis-qamari", 90, "სქელი ტყავის ქამარი სპილენძის ბალთით.", { tags: ["ქამარი"], ...sizes("სიგრძე", ["90 სმ", "100 სმ", "110 სმ"], [90, 90, 95], 4) }),
  product(7, "textiles", "ხელნაქსოვი ფარდაგი", "khelnaqsovi-pardagi", 380, "შალის ფარდაგი ძველი ქართული ორნამენტით, 150×100 სმ.", { tags: ["ფარდაგი", "ინტერიერი"], stock: 1 }),
  product(7, "textiles", "ბალიშის პირი ორნამენტით", "balishis-piri", 45, "ნაქსოვი ბალიშის პირი, 45×45 სმ.", { tags: ["ბალიში", "დეკორი"], sales: 9 }),
  product(7, "art", "ნაქსოვი კედლის ხალიჩა", "naqsovi-kedlis-khalicha", 160, "პატარა კედლის ხალიჩა მთის მოტივით.", { tags: ["კედელი", "ხელოვნება"], stock: 2 }),
];

const data = {
  _readme: [
    "Mock data used when MONGODB_URI is not set, and seeded into MongoDB by `npm run seed`.",
    `Every demo account's password is: ${DEMO_PASSWORD}`,
    "Prices are in tetri (1 GEL = 100 tetri). Images are placeholders from picsum.photos.",
    "Regenerate hashes with bcrypt if you change the password.",
  ],
  users,
  categories,
  shops,
  products,
};

writeFileSync("src/data/data.json", JSON.stringify(data, null, 2) + "\n");
console.log(`users ${users.length}, categories ${categories.length}, shops ${shops.length}, products ${products.length}`);
