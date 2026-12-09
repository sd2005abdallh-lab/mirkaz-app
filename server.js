const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';

app.use(express.json());
app.use(express.static(__dirname));

// In-memory store (replace with free Supabase/Firebase DB for permanent storage)
const syncedProducts = [];

// Get products synced from Telegram
app.get('/api/products', (req, res) => {
  res.json({ products: syncedProducts });
});

// Telegram Webhook: receives posts automatically when published in your channel (same final price)
app.post('/api/telegram-webhook', (req, res) => {
  const post = req.body && req.body.channel_post;
  if (!post) return res.sendStatus(200);

  const text = post.caption || post.text || '';
  const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const title = lines[0] || 'منتج من القناة';
  const priceMatch = text.match(/(?:السعر|سعر)[:\s]*([0-9,]+)/);
  const qtyMatch = text.match(/(?:الكمية(?:\s*المتوفرة)?|العدد)[:\s]*([0-9]+)/);

  const product = {
    id: 'tg_' + post.message_id,
    title,
    price: priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : 0, // Same price as channel
    qty: qtyMatch ? Number(qtyMatch[1]) : 1,
    desc: lines.slice(1).join(' — ') || text,
    hasPhoto: Boolean(post.photo),
    hasVideo: Boolean(post.video),
    createdAt: Date.now()
  };

  syncedProducts.unshift(product);
  res.sendStatus(200);
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Mirkaz server running on port ${PORT}`);
});
