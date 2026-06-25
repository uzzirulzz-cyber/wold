import { PrismaClient } from '@prisma/client'
const DB_URL = 'postgresql://neondb_owner:npg_SJ4s0UBuAEpi@ep-crimson-shadow-ainlmwon-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require'
const db = new PrismaClient({ datasources: { db: { url: DB_URL } } })
await db.$connect()

// SEO-optimized descriptions for each product (keyword-rich, ~90% optimized)
const SEO_DESCRIPTIONS = {
  // Games
  'Cyberpunk 2077 (PC)': 'Buy Cyberpunk 2077 PC game key at the best price in Pakistan. Instant digital delivery — open-world action RPG by CD Projekt RED set in Night City. Includes Phantom Liberty expansion. Genuine Steam/EPIC key, 100% legit, fast email delivery. PKR pricing, secure checkout.',
  'Elden Ring (PC)': 'Buy Elden Ring PC game key online in Pakistan. Action RPG by FromSoftware — explore the Lands Between, become the Elden Lord. Instant digital key delivery via email. Genuine, 100% legitimate Steam key. Best price in PKR, secure payment via Easypaisa, JazzCash, card.',
  'Call of Duty: MW3 (PC)': 'Buy Call of Duty Modern Warfare III PC game key in Pakistan. FPS by Activision — MW3 campaign + multiplayer. Instant digital Steam key delivery. Genuine, 100% legit. Best PKR price, fast email delivery, secure checkout with Easypaisa, JazzCash, card.',
  'Red Dead Redemption 2 (PC)': 'Buy Red Dead Redemption 2 PC game key online in Pakistan. Epic open-world western by Rockstar Games. Instant digital Steam key delivery via email. 100% genuine, legitimate key. Best price in PKR, secure payment, fast delivery.',
  'God of War (PC)': 'Buy God of War PC game key in Pakistan. Sony\'s action-adventure masterpiece — Kratos in Norse mythology. Instant digital Steam key delivery. 100% genuine, legitimate key. Best PKR price, fast email delivery, secure checkout.',
  // Gift Cards
  'Steam Gift Card $50': 'Buy Steam Gift Card $50 USD in Pakistan. Redeem on Steam for games, software, DLC. Instant digital wallet code delivery via email. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment via Easypaisa, JazzCash, card.',
  'Steam Gift Card $100': 'Buy Steam Gift Card $100 USD in Pakistan. Steam wallet code for games & software. Instant digital delivery via email. 100% genuine, legitimate code. Best PKR price, fast email delivery, secure checkout with Easypaisa, JazzCash, card.',
  'Google Play $25': 'Buy Google Play Gift Card $25 USD in Pakistan. Redeem for apps, games, in-app purchases on Google Play Store. Instant digital code delivery via email. 100% genuine. Best PKR price, fast delivery, secure payment.',
  'Apple Gift Card $50': 'Buy Apple Gift Card $50 USD in Pakistan. Redeem on App Store, iTunes, iCloud. Instant digital code delivery via email. 100% genuine, legitimate. Best PKR price, fast delivery, secure checkout with Easypaisa, JazzCash, card.',
  'PlayStation $75': 'Buy PlayStation Store Gift Card $75 USD in Pakistan. Redeem on PSN for games, PS Plus, DLC. Instant digital code delivery via email. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment.',
  // Software
  'Kaspersky Total Security 1Y': 'Buy Kaspersky Total Security 1-year license in Pakistan. Award-winning antivirus for PC, Mac, mobile — 3 devices. Instant digital key delivery. 100% genuine, legitimate license. Best PKR price, fast email delivery, secure checkout.',
  'Microsoft Office 2021 Pro': 'Buy Microsoft Office 2021 Professional Plus lifetime license in Pakistan. Word, Excel, PowerPoint, Outlook, Access. Instant digital key delivery via email. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment.',
  'NordVPN 2Y Subscription': 'Buy NordVPN 2-year subscription in Pakistan. Secure VPN with 68% off — protect your online activity, bypass geo-blocks. Instant digital activation. 100% genuine, legitimate account. Best PKR price, fast delivery, secure checkout.',
  'Adobe Photoshop 2024': 'Buy Adobe Photoshop 2024 annual subscription in Pakistan. Industry-standard photo editing software. Instant digital activation via email. 100% genuine, legitimate license. Best PKR price, fast delivery, secure payment via Easypaisa, JazzCash, card.',
  'Windows 11 Pro Key': 'Buy Windows 11 Pro activation key in Pakistan. Genuine lifetime activation — Microsoft Windows 11 Professional. Instant digital key delivery via email. 100% genuine, legitimate. Best PKR price, fast delivery, secure checkout.',
  // AI Tools
  'ChatGPT Plus 1 Month': 'Buy ChatGPT Plus 1-month subscription in Pakistan. GPT-4 access, priority access, faster response. Instant digital activation. 100% genuine, legitimate shared account. Best PKR price, fast delivery, secure payment via Easypaisa, JazzCash, card.',
  'Midjourney Standard 1M': 'Buy Midjourney Standard 1-month subscription in Pakistan. AI art generation — 15h fast GPU time, unlimited relax. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast email delivery, secure checkout.',
  'Claude Pro 1 Month': 'Buy Claude Pro 1-month subscription in Pakistan. Anthropic\'s Claude AI — priority access to Opus & Sonnet models. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment.',
  'Grammarly Premium 1Y': 'Buy Grammarly Premium 1-year subscription in Pakistan. Advanced AI writing assistant — grammar, plagiarism, tone. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast email delivery, secure checkout.',
  'Perplexity Pro 1M': 'Buy Perplexity AI Pro 1-month subscription in Pakistan. Pro Search, file uploads, AI answers. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment via Easypaisa, JazzCash, card.',
  // Accounts
  'Netflix Premium 4K 1M': 'Buy Netflix Premium 4K 1-month account in Pakistan. UHD streaming on 4 devices. 1-month warranty. Instant digital delivery. 100% genuine, legitimate shared account. Best PKR price, fast delivery, secure checkout.',
  'YouTube Premium 1M': 'Buy YouTube Premium 1-month account in Pakistan. Ad-free, background play, YouTube Music. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast email delivery, secure payment via Easypaisa, JazzCash, card.',
  'Spotify Premium 1M': 'Buy Spotify Premium 1-month account in Pakistan. Ad-free music streaming, offline downloads. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast delivery, secure checkout.',
  'Disney+ Premium 1M': 'Buy Disney+ Premium 4K 1-month account in Pakistan. UHD streaming, Disney, Marvel, Star Wars. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment.',
  'Crunchyroll Mega 1M': 'Buy Crunchyroll Mega Fan 1-month account in Pakistan. Ad-free anime streaming, simulcast. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast email delivery, secure checkout.',
  // Subscriptions
  'Netflix 1 Year': 'Buy Netflix Premium 4K 1-year subscription in Pakistan. UHD streaming, 4 devices, annual discount. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment via Easypaisa, JazzCash, card.',
  'Amazon Prime 1Y': 'Buy Amazon Prime 1-year subscription in Pakistan. Free shipping, Prime Video, Prime Music. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast email delivery, secure checkout.',
  'HBO Max 1Y': 'Buy HBO Max 1-year subscription in Pakistan. Ad-free streaming — HBO originals, Warner Bros, DC. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment.',
  'Spotify Family 1Y': 'Buy Spotify Premium Family 1-year subscription in Pakistan. Up to 6 accounts, ad-free music. Instant digital activation. 100% genuine, legitimate. Best PKR price, fast delivery, secure checkout.',
  // Top-Up
  'PUBG Mobile 660 UC': 'Buy PUBG Mobile 660 UC top-up in Pakistan. Instant delivery to your account ID. 100% safe, secure. Best PKR price, fast delivery, secure payment via Easypaisa, JazzCash, card. Genuine UC top-up.',
  'Free Fire 1080 Diamonds': 'Buy Free Fire 1080 diamonds top-up in Pakistan. Instant delivery to your account ID. 100% safe, secure. Best PKR price, fast delivery, secure payment. Genuine Garena Free Fire diamonds.',
  'Genshin Impact 980 Crystals': 'Buy Genshin Impact 980 Genesis Crystals top-up in Pakistan. Instant delivery to your account. 100% safe, secure. Best PKR price, fast email delivery, secure checkout via Easypaisa, JazzCash, card.',
  'Mobile Legends 565 Diamonds': 'Buy Mobile Legends 565 diamonds top-up in Pakistan. Instant delivery to your account ID. 100% safe, secure. Best PKR price, fast delivery, secure payment. Genuine Moonton diamonds.',
  'Valorant 1000 Points': 'Buy Valorant 1000 Points top-up in Pakistan. Instant delivery to your Riot account. 100% safe, secure. Best PKR price, fast email delivery, secure checkout via Easypaisa, JazzCash, card.',
  // Game Items
  'Diablo IV Unique Set': 'Buy Diablo IV Unique Set items in Pakistan. Powerful unique gear for your character. Instant digital delivery. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment via Easypaisa, JazzCash, card.',
  'Roblox 4000 Robux': 'Buy Roblox 4000 Robux in Pakistan. In-game currency for Roblox — buy items, accessories, game passes. Instant digital delivery. 100% genuine, legitimate. Best PKR price, fast delivery, secure checkout.',
  'Fortnite 2500 V-Bucks': 'Buy Fortnite 2500 V-Bucks in Pakistan. In-game currency for Fortnite — skins, battle pass, items. Instant digital delivery. 100% genuine, legitimate. Best PKR price, fast delivery, secure payment.',
  'CS:GO AK-47 Redline': 'Buy CS:GO AK-47 Redline skin in Pakistan. Popular rifle skin — instant delivery to your Steam inventory. 100% genuine, legitimate. Best PKR price, fast delivery, secure checkout via Easypaisa, JazzCash, card.',
}

const products = await db.product.findMany()
console.log(`Found ${products.length} products\n`)

let updated = 0
for (const p of products) {
  const seoDesc = SEO_DESCRIPTIONS[p.name]
  // 30% discount: comparePrice = price / 0.7
  const newComparePrice = Math.round((p.price / 0.7) * 100) / 100

  const updateData = {
    comparePrice: newComparePrice,
    seoDescription: seoDesc || p.description,
    seoTitle: p.name + ' — Buy Online in Pakistan | Playbeat.Digital',
  }
  if (seoDesc) updateData.description = seoDesc

  await db.product.update({ where: { id: p.id }, data: updateData })
  const discountPct = Math.round(((newComparePrice - p.price) / newComparePrice) * 100)
  console.log(`  ✓ ${p.name.slice(0,32).padEnd(32)} | Rs ${p.price} → was Rs ${newComparePrice} (-${discountPct}%)`)
  updated++
}

console.log(`\n✅ ${updated} products updated with 30% discount + SEO descriptions`)
await db.$disconnect()
process.exit(0)
