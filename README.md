# OSS

Website for OSS, a one stop solution for paint, painters and supplies. Plain HTML, CSS and JavaScript, no build step. Hosted on GitHub Pages.

- `index.html`, `style.css`: the page
- `service.html`, `js/service.js`: the products for each service (`service.html?s=interior`)
- `js/prices.js`: the starting price list for India, with sources and the date each was read
- `js/market.js`: reads prices, from the Google Sheet when it is connected and from `js/prices.js` until then
- `js/products.js`: the product lists
- `js/cart.js`, `js/lead.js`: the cart and sending leads
- `img/logo.svg`, `img/logo-white.svg`: the OSS logo for light and dark backgrounds. The pages draw it from the `#oss` symbol at the top of their HTML, so change it there too. The home page title in `index.html` is written out by a pen path
- `img/icon.svg`, `img/icon-180.png`: the browser and home screen icon, a simpler house that reads when tiny
- `js/state.js`, `js/scenes.js`: colours, the five houses, and painting the walls in the hero photos
- `js/mixer.js`: the colour mixer
- `js/app.js`: colour picker, calculator and quote form
- `js/tins.js`, `img/tins/`: the buckets in the calculator, rendered in Blender for this site
- `js/motion.js`: scroll motion (GSAP, Lenis)
- `config.js`: where quote requests are sent
- `backend/`: the Google Sheets script and how to connect it

Run it locally with `python3 -m http.server 8000`, then open http://localhost:8000.

Before every publish, run `python3 stamp.py`. It puts a fresh version on every script, style and photo address, so phones never mix old files with new ones.

Never commit lead data. This repository is public.

## Photo credits

Photos are from Unsplash, under the [Unsplash License](https://unsplash.com/license). Some are cropped, recoloured or extended for this site. They are stock photos, not OSS projects.

- Arched villa: https://unsplash.com/photos/SRnulgSckqo
- Balcony villa: https://unsplash.com/photos/3nchTtMbn0s (lamp post removed, new sky)
- Modern duplex: https://unsplash.com/photos/GHlwOXqb8SU (a computer render by its author)
- Tiled-roof house: https://unsplash.com/photos/PWE4ZwPmmd8
- Terrace house: https://unsplash.com/photos/tiK_DGWSDFY (more sky)
- Haveli room: https://unsplash.com/photos/ThfqouCM2EI
- Living room: https://unsplash.com/photos/2dcYhvbHV-M (wall extended)
- Bedroom: https://unsplash.com/photos/KFHsoQGT6uk (wall extended)
- Dining room: https://unsplash.com/photos/u38d5-suSAU (picture removed, wall extended)
- Guest room: https://unsplash.com/photos/G2JwLJM8UCo (wall extended)
- Interior painting: https://unsplash.com/photos/zJdHLa4yGZI
- Exterior painting: https://unsplash.com/photos/ddzrK5r1N6o
- Waterproofing: https://unsplash.com/photos/wBMof4BVMWA
- Wood and metal: https://unsplash.com/photos/UG5M4N0m7W0
- Paint supply: https://unsplash.com/photos/kerFMg52cUA
- Tools: https://unsplash.com/photos/DhmA2xsnQNc
- Homes: https://unsplash.com/photos/15cXFq_G5IU
- Business: https://unsplash.com/photos/04FfOI_aYy4
- Direct: https://unsplash.com/photos/rMVjOX8nm2U
- Bare wall: https://unsplash.com/photos/Ny7UDRl2LZY
- Putty: https://unsplash.com/photos/JH7bA8YaDD4
- Primer: https://unsplash.com/photos/tCm7ZKIt-yE
- Paint coat: https://unsplash.com/photos/hQ3WZnY3yZ0

## Phone and WhatsApp number

The public number is written in `index.html` and `service.html`, in the `tel:` and `wa.me` links and the text beside them. To change it, search both files for `92749`. `js/contact.js` only fills in the WhatsApp message.
