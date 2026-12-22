# Connect the website to your Google Sheet

One sheet does two jobs. The `Leads` tab collects quote requests and carts. The `Prices` tab holds the product prices shown on the website. The `Cost guide` tab holds the rates behind the paint calculator.

Takes about five minutes, once. You need a Google account. It is free.

1. Go to https://sheets.new and name the file `OSS`.
2. Open **Extensions > Apps Script**. Delete what is there and paste in all of [`Code.gs`](Code.gs). Save.
3. Choose `setup` in the function list at the top and press **Run**. Google asks for permission. The script is your own code, so Google shows an "unverified app" screen: choose **Advanced**, then continue. Three tabs appear: `Leads`, `Prices` and `Cost guide`. The two price tabs are already filled with the sample prices from the website.
4. Press **Deploy > New deployment**, choose the type **Web app**, and set:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Press **Deploy** and copy the web app URL. It ends in `/exec`.
6. Paste it into `leadEndpoint` in [`config.js`](../config.js) and push the change.

"Anyone" means any visitor can send a lead in and see the rows marked `Yes` in the two price tabs. Nobody can read the `Leads` tab through it. Keep the sheet itself private.

## Sharing it with the person who runs it

1. Open the sheet and press **Share**.
2. Type their Google account email, choose **Editor**, and press **Send**.

They open it in a browser or in the Google Sheets app and can edit at once. You stay the owner. Do not turn on "Anyone with the link", because the sheet holds customer phone numbers.

You can make them the owner later from the same **Share** box. Keep yourself as an editor if you do, because the script runs under the account that deployed it and stops working if that account loses access.

## Changing prices on the website

Edit the `Prices` tab. The website picks up the change the next time a page is opened. A page that is already open updates within about a minute.

- **Service**: pick one from the list. The website shows the four product groups (`Interior paint products`, `Exterior paint products`, `Wood finish products`, `Waterproofing products`) and `Tools and sundries`. Rows for a painting service, such as `Interior painting`, stay in the sheet for your own reference and are not shown.
- **Size**: the pack size, such as `20 L`.
- **Lowest price** and **Highest price**: numbers in rupees. Fill in only the lowest price unless the product has a price range.
- **Image link**: the web address of the product photo, starting with `https://`. Paste a new one to change the photo on the website. To copy an address, right-click a photo on the seller's page and choose **Copy image address**. Leave it empty for the photo that comes with the website, if there is one.
- **Show on website**: `Yes` or `No`. `No` hides the row without deleting it.

To add a row, type in the next empty row and set the last column to `Yes`. A row without a company, an item name or a lowest price stays off the website until it is complete. To add your own OSS price, use `OSS` as the company and leave the link empty.

## Adding the Image link column to a sheet made earlier

1. Open **Extensions > Apps Script** and replace everything there with the new [`Code.gs`](Code.gs). Save.
2. Choose `addImageLinks` in the function list and press **Run**. The column appears at the end of the `Prices` tab with the known photos filled in. Nothing else in the sheet changes.
3. Choose **Deploy > Manage deployments > Edit > New version > Deploy**. The web address stays the same.

## Using the sheet

New leads arrive at the bottom with the status `New`. Work in the first five columns: Status, Assigned to, Follow up on and Notes are yours to fill in. Leave the `Lead ID` column alone, because the script uses it to find the next empty row and to skip duplicates.

For an Excel file, use **File > Download > Microsoft Excel (.xlsx)**. That is a copy from that moment, and new leads keep arriving in the Google Sheet.

To list a product in several sizes, add one row for each size with the same item name and company. The website shows them as one product with a size menu.

## Changing the cost in the paint calculator

The `Cost guide` tab has one row for each grade: Economy, Premium and Luxury. The numbers are rupees for one sq ft of wall in two coats, with material and labour apart. Change them to your own rates and the calculator follows. Each coat above or below two changes the result by a quarter.

Visitors do not see this cost. The calculator shows a **Get price** button that opens the quote request, and the cost arrives in the `Paint estimate` column of the lead. The rates are hidden from the page, not secret: the website still reads them, so someone technical could find them.

## Carts

Someone who sends a cart from a service page gets a row like any other lead, with the `Cart` and `Cart total` columns filled in. If they change the cart later, the script updates those two cells in the same row and leaves your own columns alone. Cart totals use the sample prices on the website, so treat them as a guide to what the person wants, not a price you agreed.

## Changing the script later

After editing `Code.gs` in Apps Script, use **Deploy > Manage deployments > Edit > New version**. The URL stays the same.
