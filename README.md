# Vellmont — 3D Footwear Experience

An immersive luxury footwear storefront featuring cinematic scroll-driven product storytelling and an integrated shopping experience.

![Vellmont homepage](docs/media/homepage.png)

## Demo

![Scroll animation and product collection](docs/media/demo.gif)



https://github.com/user-attachments/assets/698fb703-92a6-4c0b-800a-34b69ca2dd65



## Features

- 240-frame scroll-driven 3D-style shoe animation (lossless bundled frames)
- Filterable 15-product collection, search and stock indicators
- Sign-in, order placement and order tracking with Supabase
- Luxury dark-and-gold interface

## Tech Stack

HTML · CSS · JavaScript · Canvas · GSAP · ScrollTrigger · Lenis · Supabase (PostgreSQL)

## Run Locally

```bash
python -m http.server 8000
```

Open `http://localhost:8000`. For backend features, configure your own Supabase URL and anon key in `config.js` and run the supplied SQL setup and migrations.

Asset credits: [CREDITS.md](CREDITS.md).
