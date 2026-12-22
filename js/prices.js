// The price list the site starts with. Once the Google Sheet is connected, its Prices tab
// replaces this list. Only products and tools are shown; other services in the sheet are ignored.
// [service, company, item, details, size, lowest, highest, GST, link, checked on]
const D = '17 Dec 2026';
const HR = 'https://home-run.co/pages/price-list/all-paints', NS = 'GST not stated';
const TS = 'Tools and sundries';
const item = (service, by, name, use, size, price, gst, link) => [service, by, name, use, size, price, '', gst, link, D];

const PI = 'Interior paint products', PE = 'Exterior paint products', PW = 'Wood finish products', PD = 'Waterproofing products';
const packs = (group, name, use, ...sizes) => sizes.map(([size, price]) => item(group, 'HomeRun', name, use, size, price, NS, HR));

export const PRICES = [
  ...packs(PI, 'Asian Paints Tractor Sparc', 'Budget interior emulsion. White base.', ['4 L', 480], ['10 L', 1200], ['20 L', 2300]),
  ...packs(PI, 'Asian Paints Tractor Emulsion', 'Everyday interior emulsion. White base.', ['4 L', 740], ['10 L', 1718], ['20 L', 3199]),
  ...packs(PI, 'Asian Paints Apcolite Premium', 'Washable interior emulsion. White base.', ['4 L', 1390], ['10 L', 3360], ['20 L', 6370]),
  ...packs(PI, 'Asian Paints Royale Luxury', 'Stain resistant interior emulsion. White base.', ['4 L', 2469], ['10 L', 5999], ['20 L', 11500]),
  item(PI, 'Moglix', 'Nerolac Beauty Little Master', 'Interior emulsion. White.', '20 L', 3199, 'GST included', 'https://www.moglix.com/nerolac-beauty-little-master-20-litre-white-interior-wall-emulsion-paint-with-fastdrying-low-voc-non-toxic/mp/msnvk1pljny851'),
  item(PI, 'Moglix', 'Birla Opus Style Color Smart', 'Economy interior emulsion. White.', '20 L', 2890, 'GST included', 'https://www.moglix.com/birla-opus-style-color-smart-20-litre-white-economy-interior-emulsion-paint/mp/msn2km1zmjn89v-g'),
  ...packs(PI, 'Asian Paints TruCare Interior Primer', 'Goes on before the first coat.', ['20 L', 3200]),
  ...packs(PI, 'Birla White WallCare Putty', 'Fills and levels the wall before primer.', ['30 kg', 720]),

  ...packs(PE, 'Asian Paints Ace Sparc', 'Budget exterior emulsion. White base.', ['4 L', 590], ['10 L', 1500], ['20 L', 2700]),
  ...packs(PE, 'Asian Paints Ace', 'Everyday exterior emulsion. White base.', ['4 L', 850], ['10 L', 2012], ['20 L', 3740]),
  ...packs(PE, 'Asian Paints Apex Dust Proof', 'Exterior emulsion for dusty roads. White base.', ['4 L', 1400], ['10 L', 3299], ['20 L', 6190]),
  ...packs(PE, 'Asian Paints Apex Ultima', 'Weatherproof exterior emulsion. White base.', ['4 L', 2150], ['10 L', 5127], ['20 L', 9799]),
  ...packs(PE, 'Asian Paints Apex Ultima Protek', 'Top grade exterior emulsion. White base.', ['4 L', 2379], ['10 L', 5380], ['20 L', 10400]),

  ...packs(PW, 'Asian Paints WoodTech Melamyne Matt', 'Clear matt finish for indoor wood.', ['1 L', 390], ['4 L', 1420], ['20 L', 6100]),
  ...packs(PW, 'Asian Paints WoodTech Melamyne Glossy', 'Clear gloss finish for indoor wood.', ['1 L', 370], ['4 L', 1350], ['20 L', 6000]),
  ...packs(PW, 'Asian Paints WoodTech PU Interior Matt', 'Clear PU finish for doors and furniture.', ['1 L', 820], ['4 L', 3080], ['20 L', 14500]),
  ...packs(PW, 'Asian Paints WoodTech PU Exterior Glossy', 'Clear PU finish for outside wood.', ['1 L', 1030], ['4 L', 3400], ['20 L', 16000]),
  ...packs(PW, 'Asian Paints WoodTech Melamyne Sealer', 'Seals bare wood before melamine.', ['1 L', 390], ['4 L', 1450], ['20 L', 6600]),
  ...packs(PW, 'Asian Paints TruCare Wood Primer', 'White primer before enamel.', ['1 L', 249], ['4 L', 999]),

  ...packs(PD, 'Asian Paints SmartCare Dampblock 2K', 'Two part waterproof coating.', ['3 kg', 500]),
  ...packs(PD, 'Asian Paints SmartCare Hydroloc', 'Waterproof coating.', ['1 L', 510]),
  ...packs(PD, 'Asian Paints SmartCare Epoxy Triblock', 'Epoxy damp barrier.', ['1 kg', 550], ['5 kg', 2700]),
  ...packs(PD, 'Asian Paints SmartCare Crackseal', 'Crack filler.', ['360 g', 160], ['900 g', 340]),
  ...packs(PD, 'Birla White WallSeal Putty', 'Waterproof putty.', ['30 kg', 999]),

  item(TS, 'HomeRun', 'TruCare interior roller', 'Walls and ceilings', '9 inch', 170, NS, HR),
  item(TS, 'N.S. Tools', 'Roller set with sleeve, handle and tray', 'Walls and ceilings', '9 inch', 499, NS, 'https://nstoolsindia.com/product-category/paint-roller/'),
  item(TS, 'HomeRun', 'TruCare exterior roller', 'Rough outside walls', '9 inch', 190, NS, HR),
  item(TS, 'HomeRun', 'TruCare brush', 'Edges, doors and grilles', '2 inch', 40, NS, HR),
  item(TS, 'HomeRun', 'TruCare brush', 'Doors and wide trim', '4 inch', 125, NS, HR),
  item(TS, 'HomeRun', 'Roller tray', 'For 9 inch rollers', 'Each', 115, NS, HR),
  item(TS, 'HomeRun', 'Masking tape', 'Clean edges', '3/4 inch', 40, NS, HR),
  item(TS, 'HomeRun', 'Putty blade', 'Filling and scraping', '6 inch', 9, NS, HR),
];

// Product photos on the sellers' own sites, used until the sheet's Image link column has one.
// The key is the item name, or the item name and size when each size looks different.
export const PHOTOS = {
  "Asian Paints Tractor Sparc": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/2_5996f975-7976-4e2e-b565-4f19134573ba.webp",
  "Asian Paints Tractor Emulsion": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at12.07.25.webp",
  "Asian Paints Apcolite Premium": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-14at11.15.18_de2a9a08-d282-4c6d-90c0-d9ea9e0d4aa8.webp",
  "Asian Paints Royale Luxury": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at12.14.30.webp",
  "Nerolac Beauty Little Master": "https://cdn.moglix.com/p/xzfRAqT3kITi3-xxlarge.jpg",
  "Birla Opus Style Color Smart": "https://cdn.moglix.com/p/Poj3sp4f7KPSF-xxlarge.jpg",
  "Asian Paints TruCare Interior Primer": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/Group68.webp",
  "Birla White WallCare Putty": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at17.18.56.webp",
  "Asian Paints Ace Sparc": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at15.49.54.webp",
  "Asian Paints Ace": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at15.21.50.webp",
  "Asian Paints Apex Dust Proof": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at14.57.06.webp",
  "Asian Paints Apex Ultima": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at15.17.49.webp",
  "Asian Paints Apex Ultima Protek": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at12.49.56.webp",
  "Asian Paints WoodTech Melamyne Matt": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at19.21.14.webp",
  "Asian Paints WoodTech Melamyne Glossy": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at19.20.32.webp",
  "Asian Paints WoodTech PU Interior Matt": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at19.17.35.webp",
  "Asian Paints WoodTech PU Exterior Glossy": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at19.12.53.webp",
  "Asian Paints WoodTech Melamyne Sealer": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at19.18.42.webp",
  "Asian Paints TruCare Wood Primer": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at17.52.51.webp",
  "Asian Paints SmartCare Dampblock 2K": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-17at11.24.44.webp",
  "Asian Paints SmartCare Hydroloc": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-17at10.51.34.webp",
  "Asian Paints SmartCare Epoxy Triblock": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-17at10.49.46.webp",
  "Asian Paints SmartCare Crackseal": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-17at12.46.04.webp",
  "Birla White WallSeal Putty": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/OpenAIPlayground2026-12-16at17.39.01.webp",
  "TruCare interior roller": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/9_inch_interior.webp",
  "TruCare exterior roller": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/9_inch_exterior.webp",
  "TruCare brush, 2 inch": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/TruCare_Brush_2_inch_430x_c3f629f6-b82a-4757-b1bd-1c7d74c6a176.webp",
  "TruCare brush, 4 inch": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/TruCare_Brush_4_inch_430x_95554b54-8238-4746-b895-e7543bda7306.webp",
  "Roller set with sleeve, handle and tray": "https://nstoolsindia.com/wp-content/uploads/2023/01/71WHsIGW7uS._SY741_.jpg",
  "Roller tray": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/cso_1As.webp",
  "Masking tape": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/Group107.webp",
  "Putty blade": "https://cdn.shopify.com/s/files/1/0872/6095/4939/files/1_Putty_Blade_Stainless_Steel_main_image_6_inch.webp",
};

// What one sq ft of wall costs in two coats, for the calculator.
// [grade, paint, material lowest, material highest, labour lowest, labour highest]
// Read on 17 Dec 2026 from the Vishwas Homes rate table, https://vishwaspaints.com/blog/complete-house-painting-costing/
export const GUIDE = [
  ["Economy", "Paint such as Asian Paints Tractor", 5, 7, 7, 9],
  ["Premium", "Washable paint such as Apcolite Premium", 11, 15, 11, 14],
  ["Luxury", "Stain resistant paint such as Royale Luxury", 18, 24, 14, 19],
];
