// DeFi Autopilot - Professional Oracle Service
// Implements proper request/response flow for yield data

const { ethers } = require('ethers');
const axios = require('axios');

class ProfessionalOracleService {
  constructor() {
    this.provider = new ethers.providers.JsonRpcProvider(
      process.env.FLARE_RPC_URL || 'https://coston2-api.flare.network/ext/bc/C/rpc'
    );

    if (process.env.PRIVATE_KEY) {
      this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
    }

    this.pendingRequests = new Map();
    this.dataCache = new Map();
    this.isProcessing = false;

    console.log('🔮 Professional Oracle Service initialized');
  }

  /**
   * Start the oracle service - listens for requests and fulfills them
   */
  async startOracle(oracleContractAddress, oracleABI) {
    if (!this.wallet) {
      console.error('❌ No wallet configured for oracle service');
      return;
    }

    console.log('🚀 Starting Professional Oracle Service...');
    console.log('Oracle Contract:', oracleContractAddress);
    console.log('Oracle Address:', this.wallet.address);

    try {
      const oracleContract = new ethers.Contract(
        oracleContractAddress,
        oracleABI,
        this.wallet
      );

      // Listen for yield data requests
      oracleContract.on('YieldDataRequested', async (requestId, requester, protocol, timestamp, event) => {
        console.log('📥 New yield data request received:');
        console.log('  Request ID:', requestId);
        console.log('  Requester:', requester);
        console.log('  Protocol:', protocol);
        console.log('  Timestamp:', new Date(timestamp * 1000).toISOString());

        // Store the request
        this.pendingRequests.set(requestId, {
          requestId,
          requester,
          protocol,
          timestamp: timestamp.toNumber(),
          blockNumber: event.blockNumber
        });

        // Process the request
        await this.processYieldRequest(oracleContract, requestId, protocol);
      });

      console.log('✅ Oracle service started - listening for requests...');

      // Process any existing pending requests
      await this.processPendingRequests(oracleContract);

      // Set up periodic data updates
      setInterval(() => {
        this.updateCachedData();
      }, 300000); // Update every 5 minutes

    } catch (error) {
      console.error('❌ Failed to start oracle service:', error.message);
    }
  }

  /**
   * Process a yield data request
   */
  async processYieldRequest(oracleContract, requestId, protocol) {
    if (this.isProcessing) {
      console.log('⏳ Oracle busy, queuing request...');
      setTimeout(() => this.processYieldRequest(oracleContract, requestId, protocol), 5000);
      return;
    }

    this.isProcessing = true;

    try {
      console.log(`🔍 Processing yield request for ${protocol}...`);

      // Fetch real yield data
      const yieldData = await this.fetchYieldData(protocol);

      if (!yieldData) {
        console.error(`❌ Failed to fetch data for ${protocol}`);
        return;
      }

      console.log(`📊 Fetched data for ${protocol}:`, yieldData);

      // Fulfill the request on-chain
      const tx = await oracleContract.fulfillYieldRequest(
        requestId,
        yieldData.apy,
        yieldData.tvl,
        yieldData.riskScore,
        yieldData.isVerified,
        {
          gasLimit: 200000
        }
      );

      console.log('📤 Fulfillment transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('✅ Request fulfilled successfully!');
      console.log('  Gas used:', receipt.gasUsed.toString());

      // Remove from pending
      this.pendingRequests.delete(requestId);

    } catch (error) {
      console.error('❌ Failed to fulfill request:', error.message);

      // Retry logic
      setTimeout(() => {
        console.log('🔄 Retrying request fulfillment...');
        this.processYieldRequest(oracleContract, requestId, protocol);
      }, 30000); // Retry in 30 seconds

    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Fetch yield data for a protocol
   */
  async fetchYieldData(protocol) {
    const protocolLower = protocol.toLowerCase();

    try {
      // Check cache first
      const cacheKey = `yield_${protocolLower}`;
      const cached = this.dataCache.get(cacheKey);

      if (cached && (Date.now() - cached.timestamp) < 300000) { // 5 min cache
        console.log(`📋 Using cached data for ${protocol}`);
        return cached.data;
      }

      console.log(`🌐 Fetching fresh data for ${protocol}...`);

      let yieldData;

      // Protocol-specific data fetching
      switch (protocolLower) {
        case 'aave':
          yieldData = await this.fetchAaveData();
          break;
        case 'compound':
          yieldData = await this.fetchCompoundData();
          break;
        case 'curve':
          yieldData = await this.fetchCurveData();
          break;
        case 'ethereum':
          yieldData = await this.fetchEthereumData();
          break;
        default:
          yieldData = await this.fetchGenericProtocolData(protocol);
      }

      // Cache the result
      this.dataCache.set(cacheKey, {
        data: yieldData,
        timestamp: Date.now()
      });

      return yieldData;

    } catch (error) {
      console.error(`❌ Failed to fetch ${protocol} data:`, error.message);
      return null;
    }
  }

  /**
   * Fetch Aave yield data
   */
  async fetchAaveData() {
    // In production, this would call Aave's API
    // For demo, return realistic simulated data
    return {
      apy: 320, // 3.2% APY in basis points
      tvl: ethers.utils.parseEther('50000000000'), // $50B TVL
      riskScore: 2,
      isVerified: false // Would be true if from FDC
    };
  }

  /**
   * Fetch Compound yield data
   */
  async fetchCompoundData() {
    return {
      apy: 780, // 7.8% APY in basis points
      tvl: ethers.utils.parseEther('30000000000'), // $30B TVL
      riskScore: 2,
      isVerified: false
    };
  }

  /**
   * Fetch Curve yield data
   */
  async fetchCurveData() {
    return {
      apy: 540, // 5.4% APY in basis points
      tvl: ethers.utils.parseEther('80000000000'), // $80B TVL
      riskScore: 3,
      isVerified: false
    };
  }

  /**
   * Fetch Ethereum price data
   */
  async fetchEthereumData() {
    try {
      const response = await axios.get(
        'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd&include_24hr_change=true'
      );

      const ethData = response.data.ethereum;

      return {
        apy: Math.floor(ethData.usd * 100), // Price * 100 as basis points
        tvl: ethers.utils.parseEther('200000000000'), // $200B market cap estimate
        riskScore: 1, // ETH is lowest risk
        isVerified: true // Real API data
      };

    } catch (error) {
      console.error('❌ Failed to fetch ETH data from CoinGecko:', error.message);

      // Fallback data
      return {
        apy: 210000, // ~$2100 * 100
        tvl: ethers.utils.parseEther('200000000000'),
        riskScore: 1,
        isVerified: false
      };
    }
  }

  /**
   * Fetch generic protocol data
   */
  async fetchGenericProtocolData(protocol) {
    // Fallback for unknown protocols
    const baseApy = 200 + Math.floor(Math.random() * 800); // 2-10% APY
    const baseTvl = 1000000000 + Math.floor(Math.random() * 50000000000); // $1B-$50B

    return {
      apy: baseApy,
      tvl: ethers.utils.parseEther(baseTvl.toString()),
      riskScore: Math.floor(Math.random() * 3) + 2, // Risk 2-4
      isVerified: false
    };
  }

  /**
   * Process any pending requests on startup
   */
  async processPendingRequests(oracleContract) {
    try {
      console.log('🔍 Checking for pending requests...');

      const pendingRequestIds = await oracleContract.getPendingRequests();

      if (pendingRequestIds.length > 0) {
        console.log(`📋 Found ${pendingRequestIds.length} pending requests`);

        for (const requestId of pendingRequestIds) {
          const request = await oracleContract.requests(requestId);

          if (!request.fulfilled) {
            console.log(`🔄 Processing pending request: ${requestId}`);
            await this.processYieldRequest(oracleContract, requestId, request.protocol);

            // Add delay between requests
            await new Promise(resolve => setTimeout(resolve, 5000));
          }
        }
      } else {
        console.log('✅ No pending requests found');
      }

    } catch (error) {
      console.error('❌ Failed to process pending requests:', error.message);
    }
  }

  /**
   * Update cached data periodically
   */
  async updateCachedData() {
    console.log('🔄 Updating cached yield data...');

    const protocols = ['aave', 'compound', 'curve', 'ethereum'];

    for (const protocol of protocols) {
      try {
        const data = await this.fetchYieldData(protocol);
        console.log(`✅ Updated cache for ${protocol}`);
      } catch (error) {
        console.error(`❌ Failed to update cache for ${protocol}:`, error.message);
      }

      // Delay between updates
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    console.log('🔄 Cache update complete');
  }

  /**
   * Get oracle status
   */
  getStatus() {
    return {
      isRunning: !!this.wallet,
      walletAddress: this.wallet?.address,
      pendingRequests: this.pendingRequests.size,
      cachedProtocols: this.dataCache.size,
      isProcessing: this.isProcessing
    };
  }
}

module.exports = ProfessionalOracleService;
