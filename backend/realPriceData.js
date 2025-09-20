// Real-time Price Data Fetcher
// Gets live crypto prices for accurate gas cost calculations

const axios = require('axios');

class RealPriceDataFetcher {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 30000; // 30 seconds
  }

  /**
   * Fetch ETH price from multiple sources
   */
  async fetchETHPrice() {
    try {
      // Try CoinGecko first (most reliable)
      const response = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
        params: {
          ids: 'ethereum',
          vs_currencies: 'usd'
        },
        timeout: 5000
      });

      const price = response.data.ethereum.usd;
      console.log(`💰 ETH Price: $${price}`);
      return price;

    } catch (error) {
      console.log('⚠️ CoinGecko price failed, trying CoinMarketCap...');

      try {
        // Fallback to CoinMarketCap
        const response = await axios.get('https://api.coinmarketcap.com/v1/ticker/ethereum/', {
          timeout: 5000
        });

        const price = parseFloat(response.data[0].price_usd);
        console.log(`💰 ETH Price: $${price} (CoinMarketCap)`);
        return price;

      } catch (cmcError) {
        console.log('⚠️ All price APIs failed, using fallback');
        return 2000; // Reasonable fallback
      }
    }
  }

  /**
   * Fetch multiple crypto prices
   */
  async fetchMultiplePrices() {
    try {
      const response = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
        params: {
          ids: 'ethereum,matic-network,flare-networks',
          vs_currencies: 'usd'
        },
        timeout: 5000
      });

      const prices = {
        eth: response.data.ethereum?.usd || 2000,
        matic: response.data['matic-network']?.usd || 0.8,
        flr: response.data['flare-networks']?.usd || 0.02
      };

      console.log('💰 Crypto Prices:', prices);
      return prices;

    } catch (error) {
      console.log('⚠️ Price fetch failed:', error.message);
      return {
        eth: 2000,
        matic: 0.8,
        flr: 0.02
      };
    }
  }

  /**
   * Get cached or fresh prices
   */
  async getPrices() {
    const cacheKey = 'crypto-prices';
    const now = Date.now();

    // Check cache
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (now - cached.timestamp < this.cacheTimeout) {
        console.log('📦 Using cached crypto prices');
        return cached.data;
      }
    }

    // Fetch fresh prices
    const prices = await this.fetchMultiplePrices();

    // Cache results
    this.cache.set(cacheKey, {
      data: prices,
      timestamp: now
    });

    return prices;
  }

  /**
   * Calculate real USD costs for transactions
   */
  async calculateRealTransactionCosts(gasPrices) {
    const prices = await this.getPrices();
    const gasLimit = 21000; // Standard transfer

    const costs = {};

    Object.entries(gasPrices).forEach(([network, gasData]) => {
      if (network !== 'lastUpdated') {
        let networkPrice = prices.eth; // Default to ETH price

        // Use appropriate token price for each network
        if (network === 'polygon') networkPrice = prices.matic;
        if (network === 'flare') networkPrice = prices.flr;

        const gasCostToken = (gasData.standard * gasLimit) / 1e9;
        const gasCostUsd = gasCostToken * networkPrice;

        costs[network] = {
          gasPrice: gasData.standard,
          gasCostToken: gasCostToken.toFixed(6),
          gasCostUsd: gasCostUsd.toFixed(2),
          tokenPrice: networkPrice,
          source: gasData.source
        };
      }
    });

    return costs;
  }
}

module.exports = RealPriceDataFetcher;
