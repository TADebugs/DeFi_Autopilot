// Real Gas Price Fetcher
// Fetches live gas prices from multiple networks

const axios = require('axios');
const { ethers } = require('ethers');

class RealGasDataFetcher {
  constructor() {
    this.providers = {
      ethereum: new ethers.providers.JsonRpcProvider('https://eth.public-rpc.com'),
      polygon: new ethers.providers.JsonRpcProvider('https://polygon-rpc.com'),
      arbitrum: new ethers.providers.JsonRpcProvider('https://arb1.arbitrum.io/rpc'),
      flare: new ethers.providers.JsonRpcProvider('https://coston2-api.flare.network/ext/bc/C/rpc')
    };
  }

  /**
   * Fetch real Ethereum gas prices
   */
  async fetchEthereumGas() {
    try {
      // Try EthGasStation API first
      const response = await axios.get('https://ethgasstation.info/api/ethgasAPI.json', {
        timeout: 3000
      });
      
      return {
        slow: response.data.safeLow / 10,
        standard: response.data.average / 10,
        fast: response.data.fast / 10,
        instant: response.data.fastest / 10,
        source: 'ethgasstation'
      };
    } catch (error) {
      // Fallback to provider
      try {
        const gasPrice = await this.providers.ethereum.getGasPrice();
        const gasPriceGwei = parseFloat(ethers.utils.formatUnits(gasPrice, 'gwei'));
        
        return {
          slow: gasPriceGwei * 0.8,
          standard: gasPriceGwei,
          fast: gasPriceGwei * 1.2,
          instant: gasPriceGwei * 1.5,
          source: 'ethereum-rpc'
        };
      } catch (rpcError) {
        console.log('⚠️ Ethereum gas fetch failed:', rpcError.message);
        return this.getFallbackGas('ethereum');
      }
    }
  }

  /**
   * Fetch real Polygon gas prices
   */
  async fetchPolygonGas() {
    try {
      const gasPrice = await this.providers.polygon.getGasPrice();
      const gasPriceGwei = parseFloat(ethers.utils.formatUnits(gasPrice, 'gwei'));
      
      return {
        slow: gasPriceGwei * 0.9,
        standard: gasPriceGwei,
        fast: gasPriceGwei * 1.1,
        instant: gasPriceGwei * 1.3,
        source: 'polygon-rpc'
      };
    } catch (error) {
      console.log('⚠️ Polygon gas fetch failed:', error.message);
      return this.getFallbackGas('polygon');
    }
  }

  /**
   * Fetch real Arbitrum gas prices
   */
  async fetchArbitrumGas() {
    try {
      const gasPrice = await this.providers.arbitrum.getGasPrice();
      const gasPriceGwei = parseFloat(ethers.utils.formatUnits(gasPrice, 'gwei'));
      
      return {
        slow: gasPriceGwei * 0.95,
        standard: gasPriceGwei,
        fast: gasPriceGwei * 1.05,
        instant: gasPriceGwei * 1.15,
        source: 'arbitrum-rpc'
      };
    } catch (error) {
      console.log('⚠️ Arbitrum gas fetch failed:', error.message);
      return this.getFallbackGas('arbitrum');
    }
  }

  /**
   * Fetch real Flare gas prices
   */
  async fetchFlareGas() {
    try {
      const gasPrice = await this.providers.flare.getGasPrice();
      const gasPriceGwei = parseFloat(ethers.utils.formatUnits(gasPrice, 'gwei'));
      
      return {
        slow: gasPriceGwei,
        standard: gasPriceGwei,
        fast: gasPriceGwei,
        instant: gasPriceGwei,
        source: 'flare-rpc'
      };
    } catch (error) {
      console.log('⚠️ Flare gas fetch failed:', error.message);
      return this.getFallbackGas('flare');
    }
  }

  /**
   * Fetch all network gas prices
   */
  async fetchAllGasPrices() {
    console.log('⛽ Fetching real gas prices from all networks...');
    
    const [ethereum, polygon, arbitrum, flare] = await Promise.allSettled([
      this.fetchEthereumGas(),
      this.fetchPolygonGas(),
      this.fetchArbitrumGas(),
      this.fetchFlareGas()
    ]);
    
    const result = {
      ethereum: ethereum.status === 'fulfilled' ? ethereum.value : this.getFallbackGas('ethereum'),
      polygon: polygon.status === 'fulfilled' ? polygon.value : this.getFallbackGas('polygon'),
      arbitrum: arbitrum.status === 'fulfilled' ? arbitrum.value : this.getFallbackGas('arbitrum'),
      flare: flare.status === 'fulfilled' ? flare.value : this.getFallbackGas('flare'),
      lastUpdated: Date.now()
    };
    
    console.log('✅ Gas prices fetched:', {
      ethereum: `${result.ethereum.standard.toFixed(1)} gwei`,
      polygon: `${result.polygon.standard.toFixed(1)} gwei`,
      arbitrum: `${result.arbitrum.standard.toFixed(2)} gwei`,
      flare: `${result.flare.standard.toFixed(1)} gwei`
    });
    
    return result;
  }

  /**
   * Calculate transaction costs in USD
   */
  async calculateTransactionCosts(gasLimit = 21000) {
    const gasPrices = await this.fetchAllGasPrices();
    
    // Rough ETH price (in production, fetch from CoinGecko)
    const ethPrice = 2000; // USD
    
    const costs = {};
    
    Object.entries(gasPrices).forEach(([network, data]) => {
      if (network !== 'lastUpdated') {
        const gasCostEth = (data.standard * gasLimit) / 1e9;
        costs[network] = {
          gasPrice: data.standard,
          gasCostEth,
          gasCostUsd: gasCostEth * ethPrice,
          source: data.source
        };
      }
    });
    
    return costs;
  }

  /**
   * Fallback gas prices when APIs fail
   */
  getFallbackGas(network) {
    const fallbackPrices = {
      ethereum: { slow: 20, standard: 25, fast: 30, instant: 40 },
      polygon: { slow: 30, standard: 35, fast: 40, instant: 50 },
      arbitrum: { slow: 0.1, standard: 0.15, fast: 0.2, instant: 0.3 },
      flare: { slow: 25, standard: 25, fast: 25, instant: 25 }
    };
    
    return {
      ...fallbackPrices[network],
      source: 'fallback'
    };
  }
}

module.exports = RealGasDataFetcher;
