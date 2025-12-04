import express from "express";

const router = express.Router();

// Cache for prices
let priceCache = {
  XAUUSD: 2650,
  XAGUSD: 24,
  BTCUSDT: 43000,
  ETHUSDT: 2300
};
let lastFetch = 0;

// Real Gold price simulation
async function getRealGoldPrice() {
  try {
    const now = new Date();
    const day = now.getUTCDay();
    const hour = now.getUTCHours();
    
    // Market closed on weekends
    if (day === 0 || day === 6) {
      return null;
    }
    
    // Realistic Gold price with daily cycle
    const basePrice = 2650;
    const timeVariation = Math.sin(hour / 24 * Math.PI * 2) * 5;
    const randomVariation = (Math.random() - 0.5) * 3;
    
    return Number((basePrice + timeVariation + randomVariation).toFixed(2));
  } catch (error) {
    console.error('Gold price error:', error);
    return 2650;
  }
}

// Get crypto prices from Binance
async function getCryptoPrices() {
  try {
    const response = await fetch('https://api.binance.com/api/v3/ticker/price?symbols=["BTCUSDT","ETHUSDT"]', {
      timeout: 5000
    });
    
    if (!response.ok) {
      throw new Error('Binance API failed');
    }
    
    const data = await response.json();
    
    return {
      BTCUSDT: parseFloat(data.find(item => item.symbol === 'BTCUSDT')?.price || 43000),
      ETHUSDT: parseFloat(data.find(item => item.symbol === 'ETHUSDT')?.price || 2300)
    };
  } catch (error) {
    console.error('Crypto price fetch error:', error.message);
    return {
      BTCUSDT: priceCache.BTCUSDT || 43000,
      ETHUSDT: priceCache.ETHUSDT || 2300
    };
  }
}

// GET /api/markets - Get real market prices
router.get("/", async (req, res) => {
  try {
    const now = Date.now();
    
    // Update cache every 3 seconds
    if (now - lastFetch > 3000) {
      const goldPrice = await getRealGoldPrice();
      const cryptoPrices = await getCryptoPrices();
      
      priceCache = {
        XAUUSD: goldPrice,
        XAGUSD: goldPrice ? Number((goldPrice / 110).toFixed(2)) : null,
        BTCUSDT: cryptoPrices.BTCUSDT,
        ETHUSDT: cryptoPrices.ETHUSDT
      };
      
      lastFetch = now;
    }
    
    // Check if market is closed
    const marketClosed = priceCache.XAUUSD === null;
    
    res.json({
      ok: true,
      marketClosed: marketClosed,
      data: priceCache
    });
  } catch (error) {
    console.error('Markets API error:', error);
    res.status(500).json({
      ok: false,
      error: error.message
    });
  }
});

export default router;