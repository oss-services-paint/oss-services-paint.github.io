/**
 * OSS lead inbox and price list. Lives inside a Google Sheet (Extensions > Apps Script).
 * Run setup() once, then deploy as a web app. Full steps: SETUP.md
 * The next line limits the script to this one sheet, not every sheet in the account.
 * @OnlyCurrentDoc
 */
const SHEET = 'Leads';
const STATUS = ['New', 'Contacted', 'Quoted', 'Won', 'Lost'];
const COLUMNS = [
  ['Received', ''], ['Status', ''], ['Assigned to', ''], ['Follow up on', ''], ['Notes', ''],
  ['Type', 'type'], ['Name', 'name'], ['Phone', 'phone'], ['Email', 'email'], ['Company', 'company'], ['City', 'city'],
  ['Needs', 'needs'], ['Size', 'size'], ['When', 'when'], ['Message', 'message'],
  ['Colours tried', 'colours'], ['Paint estimate', 'estimate'],
  ['Cart', 'cart'], ['Cart total', 'cartTotal'], ['Consent', 'consent'], ['Source', 'source'], ['Lead ID', 'id'],
];

const PRICE_SHEET = 'Prices';
const SERVICES = ['Interior painting', 'Exterior painting', 'Waterproofing', 'Wood and metal finishes', 'Tools and sundries',
  'Interior paint products', 'Exterior paint products', 'Wood finish products', 'Waterproofing products'];
const PRICE_COLUMNS = ['Service', 'Company', 'Item', 'Details', 'Size', 'Lowest price', 'Highest price', 'GST', 'Link', 'Checked on', 'Show on website'];

// Added at the end of the Prices tab, so sheets made before it keep their columns where they are.
const IMAGE_COLUMN = 'Image link';

const GUIDE_SHEET = 'Cost guide';
const GUIDE_COLUMNS = ['Grade', 'Paint', 'Material lowest', 'Material highest', 'Labour lowest', 'Labour highest', 'Show on website'];

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(SHEET) || book.insertSheet(SHEET, 0);
  const head = sheet.getRange(1, 1, 1, COLUMNS.length);
  head.setValues([COLUMNS.map(c => c[0])]).setFontWeight('bold').setBackground('#12201F').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
  const rows = sheet.getMaxRows() - 1;
  sheet.getRange(2, 1, rows, 1).setNumberFormat('yyyy-mm-dd hh:mm');
  sheet.getRange(2, 4, rows, 1).setNumberFormat('yyyy-mm-dd');
  const rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).build();
  sheet.getRange(2, 2, rows, 1).setDataValidation(rule);
  if (!sheet.getFilter()) sheet.getRange(1, 1, sheet.getMaxRows(), COLUMNS.length).createFilter();
  setupPrices(book);
  addImageLinks();
  setupGuide(book);
}

// Rates for one sq ft in two coats. The paint calculator on the website multiplies them by the wall area.
function setupGuide(book) {
  if (book.getSheetByName(GUIDE_SHEET)) return;
  const sheet = book.insertSheet(GUIDE_SHEET, 2), wide = GUIDE_COLUMNS.length, rows = sheet.getMaxRows() - 1;
  sheet.getRange(1, 1, 1, wide).setValues([GUIDE_COLUMNS]).setFontWeight('bold').setBackground('#12201F').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
  sheet.getRange(2, 3, rows, 4).setNumberFormat('[$₹]#,##0.##');
  sheet.getRange(2, 7, rows, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).build());
  sheet.getRange(2, 1, FIRST_GUIDE.length, wide).setValues(FIRST_GUIDE.map(r => r.concat('Yes')));
}

// Makes the Prices tab once. Running setup again never touches prices somebody has edited.
function setupPrices(book) {
  if (book.getSheetByName(PRICE_SHEET)) return;
  const sheet = book.insertSheet(PRICE_SHEET, 1), wide = PRICE_COLUMNS.length;
  sheet.getRange(1, 1, 1, wide).setValues([PRICE_COLUMNS]).setFontWeight('bold').setBackground('#12201F').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
  const rows = sheet.getMaxRows() - 1, rule = SpreadsheetApp.newDataValidation;
  // plain text stops Sheets turning "3/4 inch" or "17 Dec 2026" into something else
  sheet.getRange(2, 1, rows, 5).setNumberFormat('@');
  sheet.getRange(2, 8, rows, 3).setNumberFormat('@');
  sheet.getRange(2, 6, rows, 2).setNumberFormat('[$₹]#,##0.##');
  sheet.getRange(2, 1, rows, 1).setDataValidation(rule().requireValueInList(SERVICES, true).build());
  sheet.getRange(2, 11, rows, 1).setDataValidation(rule().requireValueInList(['Yes', 'No'], true).build());
  sheet.getRange(2, 1, FIRST_PRICES.length, wide).setValues(FIRST_PRICES.map(r => r.concat('Yes')));
}

// Finds the Image link column by its heading. 0 when the tab has none yet.
function imageColumn(sheet) {
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(v => String(v).trim().toLowerCase()).indexOf(IMAGE_COLUMN.toLowerCase()) + 1;
}

// Adds the Image link column and fills in the photos we know. Links somebody typed are never replaced.
function addImageLinks() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PRICE_SHEET);
  let col = imageColumn(sheet);
  if (!col) {
    col = sheet.getLastColumn() + 1;
    if (col > sheet.getMaxColumns()) sheet.insertColumnAfter(sheet.getMaxColumns());
    // the column can inherit a Yes/No menu or a price format from the one beside it
    sheet.getRange(1, col, sheet.getMaxRows(), 1).clearDataValidations().setNumberFormat('@');
    sheet.getRange(1, col).setValue(IMAGE_COLUMN).setFontWeight('bold').setBackground('#12201F').setFontColor('#FFFFFF');
    sheet.setColumnWidth(col, 320);
  }
  const rows = sheet.getLastRow() - 1;
  if (rows < 1) return;
  const items = sheet.getRange(2, 3, rows, 3).getValues(), cells = sheet.getRange(2, col, rows, 1), links = cells.getValues();
  cells.setValues(links.map(([old], i) => [old || FIRST_PHOTOS[`${items[i][0]}, ${items[i][2]}`] || FIRST_PHOTOS[items[i][0]] || '']));
}

function guide() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GUIDE_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, GUIDE_COLUMNS.length).getValues()
    .filter(r => r[0] && String(r[6]).trim().toLowerCase() === 'yes').map(r => r.slice(0, 6));
}

// Only the two price tabs can be read from outside, and only rows marked Yes. Leads never leave the sheet.
function prices() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PRICE_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const zone = Session.getScriptTimeZone(), col = imageColumn(sheet);
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(PRICE_COLUMNS.length, col)).getValues()
    .filter(r => r[0] && r[1] && String(r[10]).trim().toLowerCase() === 'yes')
    .map(r => r.slice(0, 10).concat(col ? String(r[col - 1]).trim() : '').map(v => (v instanceof Date ? Utilities.formatDate(v, zone, 'd MMM yyyy') : v)));
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    // Bots fill the hidden field. Answer ok so they do not try again.
    if (d.website) return reply({ ok: true });
    if (!/^OSS-[A-Z0-9]{7}$/.test(d.id || '')) return reply({ ok: false, error: 'invalid' });
    if (d.update === true) {
      lock.waitLock(15000);
      return reply(updateCart(d));
    }
    if (!['B2C', 'B2B', 'D2C'].includes(d.type)) return reply({ ok: false, error: 'invalid' });
    if (!d.name || String(d.phone || '').replace(/\D/g, '').length < 7 || d.consent !== true) return reply({ ok: false, error: 'incomplete' });

    lock.waitLock(15000);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
    if (!sheet) return reply({ ok: false, error: 'run setup' });

    const last = lastLeadRow(sheet);
    if (last > 1) {
      const ids = sheet.getRange(2, COLUMNS.length, last - 1, 1).getValues();
      if (ids.some(r => r[0] === d.id)) return reply({ ok: true, duplicate: true });
    }
    const row = COLUMNS.map(([title, key]) => {
      if (title === 'Received') return new Date();
      if (title === 'Status') return 'New';
      if (title === 'Consent') return 'Yes';
      return key ? text(d[key], key === 'cart' ? 5000 : 1000) : '';
    });
    if (last + 1 > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 200);
    sheet.getRange(last + 1, 1, 1, COLUMNS.length).setValues([row]);
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'server' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

// A visitor changed a cart they already sent. Only the two cart cells are touched.
function updateCart(d) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  const last = sheet ? lastLeadRow(sheet) : 1;
  if (last < 2) return { ok: false, error: 'unknown' };
  const ids = sheet.getRange(2, COLUMNS.length, last - 1, 1).getValues();
  const at = ids.findIndex(r => r[0] === d.id);
  if (at < 0) return { ok: false, error: 'unknown' };
  const col = COLUMNS.findIndex(c => c[1] === 'cart') + 1;
  sheet.getRange(at + 2, col, 1, 2).setValues([[text(d.cart, 5000), text(d.cartTotal)]]);
  SpreadsheetApp.flush();
  return { ok: true };
}

// Counts real leads only, so a status picked on an empty row does not push new leads down.
function lastLeadRow(sheet) {
  const ids = sheet.getRange(1, COLUMNS.length, sheet.getMaxRows(), 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (ids[i][0] !== '') return i + 1;
  return 1;
}

// A leading apostrophe keeps "+44..." and "=..." as plain text instead of a formula.
function text(v, max) {
  const s = String(v == null ? '' : v).slice(0, max || 1000);
  return /^[=+\-@\t\r']/.test(s) ? "'" + s : s;
}

function doGet(e) {
  if (!e || !e.parameter || !e.parameter.prices) return reply({ ok: true, service: 'OSS' });
  try { return reply({ ok: true, prices: prices(), guide: guide() }); } catch (err) { console.error(err); return reply({ ok: false }); }
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Product photos on the sellers' own sites, by item name, or item name and size.
const FIRST_PHOTOS = {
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

// What the Cost guide tab starts with.
const FIRST_GUIDE = [
  ["Economy", "Paint such as Asian Paints Tractor", 5, 7, 7, 9],
  ["Premium", "Washable paint such as Apcolite Premium", 11, 15, 11, 14],
  ["Luxury", "Stain resistant paint such as Royale Luxury", 18, 24, 14, 19],
];

// What the Prices tab starts with. After setup, edit the tab, not this list.
const FIRST_PRICES = [
  ["Interior painting", "AapkaPainter", "Economy repaint", "Cleaning, primer, putty, two coats and labour.", "1 BHK", 18000, 25000, "GST not stated", "https://aapkapainter.com/resources/painting-cost-calculator", "17 Dec 2026"],
  ["Interior painting", "AapkaPainter", "Economy repaint", "Cleaning, primer, putty, two coats and labour.", "2 BHK", 25000, 38000, "GST not stated", "https://aapkapainter.com/resources/painting-cost-calculator", "17 Dec 2026"],
  ["Interior painting", "AapkaPainter", "Economy repaint", "Cleaning, primer, putty, two coats and labour.", "3 BHK", 38000, 55000, "GST not stated", "https://aapkapainter.com/resources/painting-cost-calculator", "17 Dec 2026"],
  ["Interior painting", "AapkaPainter", "Premium repaint", "Cleaning, primer, putty, two coats and labour.", "1 BHK", 30000, 40000, "GST not stated", "https://aapkapainter.com/resources/painting-cost-calculator", "17 Dec 2026"],
  ["Interior painting", "AapkaPainter", "Premium repaint", "Cleaning, primer, putty, two coats and labour.", "2 BHK", 45000, 60000, "GST not stated", "https://aapkapainter.com/resources/painting-cost-calculator", "17 Dec 2026"],
  ["Interior painting", "AapkaPainter", "Premium repaint", "Cleaning, primer, putty, two coats and labour.", "3 BHK", 65000, 85000, "GST not stated", "https://aapkapainter.com/resources/painting-cost-calculator", "17 Dec 2026"],
  ["Interior painting", "Vishwas Homes", "Economy repaint", "Indore. Typical rates from the company guide, not a quote.", "1 BHK", 22000, 28000, "GST not stated", "https://vishwaspaints.com/blog/complete-house-painting-costing/", "17 Dec 2026"],
  ["Interior painting", "Vishwas Homes", "Economy repaint", "Indore. Typical rates from the company guide, not a quote.", "2 BHK", 38000, 48000, "GST not stated", "https://vishwaspaints.com/blog/complete-house-painting-costing/", "17 Dec 2026"],
  ["Interior painting", "Vishwas Homes", "Economy repaint", "Indore. Typical rates from the company guide, not a quote.", "3 BHK", 58000, 72000, "GST not stated", "https://vishwaspaints.com/blog/complete-house-painting-costing/", "17 Dec 2026"],
  ["Interior painting", "Vishwas Homes", "Premium repaint", "Indore. Typical rates from the company guide, not a quote.", "1 BHK", 36000, 46000, "GST not stated", "https://vishwaspaints.com/blog/complete-house-painting-costing/", "17 Dec 2026"],
  ["Interior painting", "Vishwas Homes", "Premium repaint", "Indore. Typical rates from the company guide, not a quote.", "2 BHK", 62000, 78000, "GST not stated", "https://vishwaspaints.com/blog/complete-house-painting-costing/", "17 Dec 2026"],
  ["Interior painting", "Vishwas Homes", "Premium repaint", "Indore. Typical rates from the company guide, not a quote.", "3 BHK", 92000, 118000, "GST not stated", "https://vishwaspaints.com/blog/complete-house-painting-costing/", "17 Dec 2026"],
  ["Interior painting", "Delhi Painting Company", "Standard repaint", "Delhi NCR. Typical rates from the company guide, not a quote.", "1 BHK", 15400, 23400, "GST not stated", "https://delhipaintingcompany.com/house-painting-cost-delhi/", "17 Dec 2026"],
  ["Interior painting", "Delhi Painting Company", "Standard repaint", "Delhi NCR. Typical rates from the company guide, not a quote.", "2 BHK", 21000, 30000, "GST not stated", "https://delhipaintingcompany.com/house-painting-cost-delhi/", "17 Dec 2026"],
  ["Interior painting", "Delhi Painting Company", "Standard repaint", "Delhi NCR. Typical rates from the company guide, not a quote.", "3 BHK", 46000, 58000, "GST not stated", "https://delhipaintingcompany.com/house-painting-cost-delhi/", "17 Dec 2026"],
  ["Interior painting", "Delhi Painting Company", "Premium repaint", "Delhi NCR. Typical rates from the company guide, not a quote.", "1 BHK", 22000, 32500, "GST not stated", "https://delhipaintingcompany.com/house-painting-cost-delhi/", "17 Dec 2026"],
  ["Interior painting", "Delhi Painting Company", "Premium repaint", "Delhi NCR. Typical rates from the company guide, not a quote.", "2 BHK", 32000, 45000, "GST not stated", "https://delhipaintingcompany.com/house-painting-cost-delhi/", "17 Dec 2026"],
  ["Interior painting", "Delhi Painting Company", "Premium repaint", "Delhi NCR. Typical rates from the company guide, not a quote.", "3 BHK", 65000, 80000, "GST not stated", "https://delhipaintingcompany.com/house-painting-cost-delhi/", "17 Dec 2026"],
  ["Interior painting", "BestPainters", "Standard repaint", "Typical rates from the company guide, not a quote.", "1 BHK", 10000, 14000, "GST not stated", "https://bestpainters.in/house-painting-cost", "17 Dec 2026"],
  ["Interior painting", "BestPainters", "Standard repaint", "Typical rates from the company guide, not a quote.", "2 BHK", 14000, 20000, "GST not stated", "https://bestpainters.in/house-painting-cost", "17 Dec 2026"],
  ["Interior painting", "BestPainters", "Standard repaint", "Typical rates from the company guide, not a quote.", "3 BHK", 20000, 28000, "GST not stated", "https://bestpainters.in/house-painting-cost", "17 Dec 2026"],
  ["Exterior painting", "HamaraPainter", "Acrylic exterior paint", "Delhi NCR rate card.", "per sq ft", 16, 25, "GST not stated", "https://www.hamarapainter.com/painting-cost-per-sqft-delhi-price-list", "17 Dec 2026"],
  ["Exterior painting", "HamaraPainter", "Apex or Ultima weatherproof", "Delhi NCR rate card. Scaffolding is extra.", "per sq ft", 26, 45, "GST not stated", "https://www.hamarapainter.com/painting-cost-per-sqft-delhi-price-list", "17 Dec 2026"],
  ["Exterior painting", "AapkaPainter", "Exterior paint, Delhi", "Paint and labour.", "per sq ft", 14, 25, "GST included", "https://aapkapainter.com/blog/painting-cost-in-delhi/", "17 Dec 2026"],
  ["Exterior painting", "AapkaPainter", "Exterior paint, Mumbai", "Paint and labour.", "per sq ft", 18.5, 32, "GST included", "https://aapkapainter.com/blog/painting-cost-in-mumbai/", "17 Dec 2026"],
  ["Exterior painting", "Wallpainters", "Economy exterior", "From the company calculator.", "per sq ft", 15, 22, "GST not stated", "https://wallpainters.in/painting-cost-calculator", "17 Dec 2026"],
  ["Exterior painting", "Wallpainters", "Premium exterior", "From the company calculator.", "per sq ft", 22, 35, "GST not stated", "https://wallpainters.in/painting-cost-calculator", "17 Dec 2026"],
  ["Exterior painting", "Delhi Painting Company", "Weather resistant paint", "Delhi NCR. Typical rates from the company guide, not a quote.", "per sq ft", 18, 27, "GST not stated", "https://delhipaintingcompany.com/blog/exterior-painting-cost-delhi/", "17 Dec 2026"],
  ["Exterior painting", "Vishwas Homes", "Standard exterior", "Indore. Typical rates from the company guide, not a quote.", "per sq ft", 18, 26, "GST not stated", "https://vishwaspaints.com/blog/complete-house-painting-costing/", "17 Dec 2026"],
  ["Waterproofing", "HamaraPainter", "Terrace waterproofing", "Delhi NCR rate card.", "per sq ft", 35, 65, "GST not stated", "https://www.hamarapainter.com/painting-cost-per-sqft-delhi-price-list", "17 Dec 2026"],
  ["Waterproofing", "Delhi Painting Company", "Terrace waterproofing", "Delhi NCR. Typical rates from the company guide, not a quote.", "per sq ft", 50, 80, "GST not stated", "https://delhipaintingcompany.com/house-painting-cost-delhi/", "17 Dec 2026"],
  ["Waterproofing", "Houseyog", "Chemical coating", "Typical market rate from its guide.", "per sq ft", 25, 60, "GST not stated", "https://www.houseyog.com/blog/waterproofing-cost-per-sq-ft-india/", "17 Dec 2026"],
  ["Waterproofing", "HomeTriangle", "Brick bat coba", "Typical market rate from its guide.", "per sq ft", 80, 120, "GST not stated", "https://hometriangle.com/blogs/terrace-waterproofing-cost-in-india-2026-per-sq-ft-rates-by-method-city/", "17 Dec 2026"],
  ["Waterproofing", "HomeTriangle", "PU membrane", "Typical market rate from its guide.", "per sq ft", 120, 220, "GST not stated", "https://hometriangle.com/blogs/terrace-waterproofing-cost-in-india-2026-per-sq-ft-rates-by-method-city/", "17 Dec 2026"],
  ["Wood and metal finishes", "HamaraPainter", "Enamel on gates and grilles", "Delhi NCR rate card.", "per sq ft", 22, 38, "GST not stated", "https://www.hamarapainter.com/painting-cost-per-sqft-delhi-price-list", "17 Dec 2026"],
  ["Wood and metal finishes", "HamaraPainter", "Melamine polish on wood", "Delhi NCR rate card.", "per sq ft", 110, 170, "GST not stated", "https://www.hamarapainter.com/painting-cost-per-sqft-delhi-price-list", "17 Dec 2026"],
  ["Wood and metal finishes", "HamaraPainter", "PU polish on wood", "Delhi NCR rate card.", "per sq ft", 250, 420, "GST not stated", "https://www.hamarapainter.com/painting-cost-per-sqft-delhi-price-list", "17 Dec 2026"],
  ["Wood and metal finishes", "Delhi Painting Company", "Melamine polish on wood", "Material and labour. Typical rates from the company guide, not a quote.", "per sq ft", 100, 160, "GST not stated", "https://delhipaintingcompany.com/blog/wood-polishing-cost-delhi/", "17 Dec 2026"],
  ["Wood and metal finishes", "Delhi Painting Company", "PU polish on wood", "Material and labour. Typical rates from the company guide, not a quote.", "per sq ft", 250, 350, "GST not stated", "https://delhipaintingcompany.com/blog/wood-polishing-cost-delhi/", "17 Dec 2026"],
  ["Wood and metal finishes", "Vishwas Homes", "Melamine polish on wood", "Indore. Typical rates from the company guide, not a quote.", "per sq ft", 35, 65, "GST not stated", "https://vishwaspaints.com/blog/complete-house-painting-costing/", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Tractor Sparc", "Budget interior emulsion. White base.", "4 L", 480, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Tractor Sparc", "Budget interior emulsion. White base.", "10 L", 1200, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Tractor Sparc", "Budget interior emulsion. White base.", "20 L", 2300, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Tractor Emulsion", "Everyday interior emulsion. White base.", "4 L", 740, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Tractor Emulsion", "Everyday interior emulsion. White base.", "10 L", 1718, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Tractor Emulsion", "Everyday interior emulsion. White base.", "20 L", 3199, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Apcolite Premium", "Washable interior emulsion. White base.", "4 L", 1390, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Apcolite Premium", "Washable interior emulsion. White base.", "10 L", 3360, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Apcolite Premium", "Washable interior emulsion. White base.", "20 L", 6370, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Royale Luxury", "Stain resistant interior emulsion. White base.", "4 L", 2469, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Royale Luxury", "Stain resistant interior emulsion. White base.", "10 L", 5999, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints Royale Luxury", "Stain resistant interior emulsion. White base.", "20 L", 11500, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "Moglix", "Nerolac Beauty Little Master", "Interior emulsion. White.", "20 L", 3199, "", "GST included", "https://www.moglix.com/nerolac-beauty-little-master-20-litre-white-interior-wall-emulsion-paint-with-fastdrying-low-voc-non-toxic/mp/msnvk1pljny851", "17 Dec 2026"],
  ["Interior paint products", "Moglix", "Birla Opus Style Color Smart", "Economy interior emulsion. White.", "20 L", 2890, "", "GST included", "https://www.moglix.com/birla-opus-style-color-smart-20-litre-white-economy-interior-emulsion-paint/mp/msn2km1zmjn89v-g", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Asian Paints TruCare Interior Primer", "Goes on before the first coat.", "20 L", 3200, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Interior paint products", "HomeRun", "Birla White WallCare Putty", "Fills and levels the wall before primer.", "30 kg", 720, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Ace Sparc", "Budget exterior emulsion. White base.", "4 L", 590, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Ace Sparc", "Budget exterior emulsion. White base.", "10 L", 1500, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Ace Sparc", "Budget exterior emulsion. White base.", "20 L", 2700, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Ace", "Everyday exterior emulsion. White base.", "4 L", 850, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Ace", "Everyday exterior emulsion. White base.", "10 L", 2012, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Ace", "Everyday exterior emulsion. White base.", "20 L", 3740, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Dust Proof", "Exterior emulsion for dusty roads. White base.", "4 L", 1400, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Dust Proof", "Exterior emulsion for dusty roads. White base.", "10 L", 3299, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Dust Proof", "Exterior emulsion for dusty roads. White base.", "20 L", 6190, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Ultima", "Weatherproof exterior emulsion. White base.", "4 L", 2150, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Ultima", "Weatherproof exterior emulsion. White base.", "10 L", 5127, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Ultima", "Weatherproof exterior emulsion. White base.", "20 L", 9799, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Ultima Protek", "Top grade exterior emulsion. White base.", "4 L", 2379, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Ultima Protek", "Top grade exterior emulsion. White base.", "10 L", 5380, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Exterior paint products", "HomeRun", "Asian Paints Apex Ultima Protek", "Top grade exterior emulsion. White base.", "20 L", 10400, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Matt", "Clear matt finish for indoor wood.", "1 L", 390, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Matt", "Clear matt finish for indoor wood.", "4 L", 1420, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Matt", "Clear matt finish for indoor wood.", "20 L", 6100, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Glossy", "Clear gloss finish for indoor wood.", "1 L", 370, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Glossy", "Clear gloss finish for indoor wood.", "4 L", 1350, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Glossy", "Clear gloss finish for indoor wood.", "20 L", 6000, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech PU Interior Matt", "Clear PU finish for doors and furniture.", "1 L", 820, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech PU Interior Matt", "Clear PU finish for doors and furniture.", "4 L", 3080, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech PU Interior Matt", "Clear PU finish for doors and furniture.", "20 L", 14500, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech PU Exterior Glossy", "Clear PU finish for outside wood.", "1 L", 1030, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech PU Exterior Glossy", "Clear PU finish for outside wood.", "4 L", 3400, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech PU Exterior Glossy", "Clear PU finish for outside wood.", "20 L", 16000, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Sealer", "Seals bare wood before melamine.", "1 L", 390, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Sealer", "Seals bare wood before melamine.", "4 L", 1450, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints WoodTech Melamyne Sealer", "Seals bare wood before melamine.", "20 L", 6600, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints TruCare Wood Primer", "White primer before enamel.", "1 L", 249, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Wood finish products", "HomeRun", "Asian Paints TruCare Wood Primer", "White primer before enamel.", "4 L", 999, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Waterproofing products", "HomeRun", "Asian Paints SmartCare Dampblock 2K", "Two part waterproof coating.", "3 kg", 500, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Waterproofing products", "HomeRun", "Asian Paints SmartCare Hydroloc", "Waterproof coating.", "1 L", 510, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Waterproofing products", "HomeRun", "Asian Paints SmartCare Epoxy Triblock", "Epoxy damp barrier.", "1 kg", 550, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Waterproofing products", "HomeRun", "Asian Paints SmartCare Epoxy Triblock", "Epoxy damp barrier.", "5 kg", 2700, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Waterproofing products", "HomeRun", "Asian Paints SmartCare Crackseal", "Crack filler.", "360 g", 160, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Waterproofing products", "HomeRun", "Asian Paints SmartCare Crackseal", "Crack filler.", "900 g", 340, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Waterproofing products", "HomeRun", "Birla White WallSeal Putty", "Waterproof putty.", "30 kg", 999, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Tools and sundries", "HomeRun", "TruCare interior roller", "Walls and ceilings", "9 inch", 170, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Tools and sundries", "N.S. Tools", "Roller set with sleeve, handle and tray", "Walls and ceilings", "9 inch", 499, "", "GST not stated", "https://nstoolsindia.com/product-category/paint-roller/", "17 Dec 2026"],
  ["Tools and sundries", "HomeRun", "TruCare exterior roller", "Rough outside walls", "9 inch", 190, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Tools and sundries", "HomeRun", "TruCare brush", "Edges, doors and grilles", "2 inch", 40, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Tools and sundries", "HomeRun", "TruCare brush", "Doors and wide trim", "4 inch", 125, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Tools and sundries", "HomeRun", "Roller tray", "For 9 inch rollers", "Each", 115, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Tools and sundries", "HomeRun", "Masking tape", "Clean edges", "3/4 inch", 40, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
  ["Tools and sundries", "HomeRun", "Putty blade", "Filling and scraping", "6 inch", 9, "", "GST not stated", "https://home-run.co/pages/price-list/all-paints", "17 Dec 2026"],
];
