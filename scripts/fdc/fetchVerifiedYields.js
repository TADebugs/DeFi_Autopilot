// DeFi Autopilot - FDC Verified Yield Fetcher
// Fetches DeFi yield data with cryptographic proofs using Flare Data Connector

const { ethers } = require('ethers');
const {
  prepareAttestationRequestBase,
  submitAttestationRequest,
  retrieveDataAndProof,
  prepareDeFiYieldRequest,
  prepareYieldProtocolRequest,
  sleep
} = require('../../utils/fdc');

require('dotenv').config();

// FDC Configuration
const FDC_CONFIG = {
  // Testnet URLs from Flare starter pack
  VERIFIER_URL: process.env.WEB2JSON_VERIFIER_URL_TESTNET || 'https://web2json-verifier-test.flare.rocks/',
  DA_LAYER_URL: process.env.COSTON2_DA_LAYER_URL || 'https://ctn2-data-availability.flare.network/',
  API_KEY: process.env.VERIFIER_API_KEY_TESTNET,

  // Attestation configuration
  ATTESTATION_TYPE: 'Web2Json',
  SOURCE_ID: 'PublicWeb2',

  // Contract addresses (would be deployed FDC contracts)
  FDC_HUB_ADDRESS: process.env.FDC_HUB_ADDRESS,
  FDC_VERIFICATION_ADDRESS: process.env.FDC_VERIFICATION_ADDRESS,
};

// DeFi API endpoints for verified data
const DEFI_APIS = {
  // CoinGecko for crypto prices (most reliable)
  ETHEREUM_PRICE: 'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd&include_24hr_change=true',

  // Multiple protocol data sources
  AAVE_MARKETS: 'https://api.coingecko.com/api/v3/simple/price?ids=aave&vs_currencies=usd&include_24hr_change=true',
  COMPOUND_DATA: 'https://api.coingecko.com/api/v3/simple/price?ids=compound-governance-token&vs_currencies=usd&include_24hr_change=true',

  // DeFi Llama for TVL data (if available)
  DEFI_PROTOCOLS: 'https://api.llama.fi/protocols',
};

class FDCYieldFetcher {
  constructor() {
    this.provider = new ethers.providers.JsonRpcProvider(
      process.env.FLARE_RPC_URL || 'https://coston2-api.flare.network/ext/bc/C/rpc'
    );

    if (process.env.PRIVATE_KEY) {
      this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
    }

    console.log('🔧 FDC Yield Fetcher initialized');
    console.log('Verifier URL:', FDC_CONFIG.VERIFIER_URL);
    console.log('DA Layer URL:', FDC_CONFIG.DA_LAYER_URL);
  }

  /**
   * Fetch ETH price with FDC verification
   */
  async fetchVerifiedETHPrice() {
    console.log('🚀 Fetching verified ETH price via FDC...');

    try {
      // Prepare the API request for FDC
      const requestBody = prepareDeFiYieldRequest(
        DEFI_APIS.ETHEREUM_PRICE,
        `{
          price: (.ethereum.usd * 100 | floor),
          change24h: (.ethereum.usd_24h_change * 100 | floor),
          lastUpdated: now
        }`
      );

      // Step 1: Prepare attestation request
      if (!FDC_CONFIG.API_KEY) {
        console.log('⚠️  No API key - simulating FDC request preparation...');
        return {
          success: true,
          data: {
            protocol: 'Ethereum',
            requestPrepared: true,
            abiEncodedRequest: '0x1234567890abcdef...', // Simulated
            verificationStatus: 'simulated-no-api-key',
            note: 'FDC integration ready - needs API key for live data'
          }
        };
      }

      const preparedRequest = await prepareAttestationRequestBase(
        `${FDC_CONFIG.VERIFIER_URL}Web2Json/prepareRequest`,
        FDC_CONFIG.API_KEY,
        FDC_CONFIG.ATTESTATION_TYPE,
        FDC_CONFIG.SOURCE_ID,
        requestBody
      );

      console.log('✅ Attestation request prepared');
      console.log('ABI Encoded Request:', preparedRequest.abiEncodedRequest);

      // For demo purposes, return the prepared request
      // In production, you would submit this to FDC Hub and wait for proof
      return {
        success: true,
        data: {
          protocol: 'Ethereum',
          requestPrepared: true,
          abiEncodedRequest: preparedRequest.abiEncodedRequest,
          verificationStatus: 'prepared',
          note: 'In production, this would be submitted to FDC Hub for verification'
        }
      };

    } catch (error) {
      console.error('❌ Failed to fetch verified ETH price:', error.message);
      return {
        success: false,
        error: error.message,
        fallback: 'Would use manual price feed'
      };
    }
  }

  /**
   * Fetch verified DeFi protocol yields
   */
  async fetchVerifiedProtocolYields() {
    console.log('🚀 Fetching verified protocol yields via FDC...');

    const protocols = ['aave', 'compound'];
    const results = {};

    for (const protocol of protocols) {
      try {
        console.log(`📊 Preparing FDC request for ${protocol}...`);

        const apiUrl = DEFI_APIS[`${protocol.toUpperCase()}_MARKETS`] || DEFI_APIS.ETHEREUM_PRICE;
        const requestBody = prepareYieldProtocolRequest(protocol, apiUrl);

        // Prepare attestation request
        const preparedRequest = await prepareAttestationRequestBase(
          `${FDC_CONFIG.VERIFIER_URL}Web2Json/prepareRequest`,
          FDC_CONFIG.API_KEY,
          FDC_CONFIG.ATTESTATION_TYPE,
          FDC_CONFIG.SOURCE_ID,
          requestBody
        );

        results[protocol] = {
          success: true,
          abiEncodedRequest: preparedRequest.abiEncodedRequest,
          verificationStatus: 'prepared',
          apiUrl: apiUrl
        };

        console.log(`✅ ${protocol} FDC request prepared`);

        // Add delay to avoid rate limiting
        await sleep(1000);

      } catch (error) {
        console.error(`❌ Failed to prepare ${protocol} FDC request:`, error.message);
        results[protocol] = {
          success: false,
          error: error.message
        };
      }
    }

    return results;
  }

  /**
   * Simulate full FDC workflow (for demo)
   */
  async simulateFDCWorkflow() {
    console.log('🎯 Simulating full FDC workflow for demo...');

    try {
      // Step 1: Prepare request
      const ethPriceResult = await this.fetchVerifiedETHPrice();

      if (!ethPriceResult.success) {
        throw new Error('Failed to prepare ETH price request');
      }

      // Step 2: Simulate submission to FDC Hub
      console.log('📤 [SIMULATED] Submitting to FDC Hub...');
      const simulatedRoundId = Math.floor(Date.now() / 1000 / 90); // 90 second rounds

      // Step 3: Simulate waiting for round finalization
      console.log('⏳ [SIMULATED] Waiting for voting round', simulatedRoundId, 'to finalize...');
      await sleep(2000); // Simulate wait time

      // Step 4: Simulate proof retrieval
      console.log('🔍 [SIMULATED] Retrieving proof from DA layer...');
      const simulatedProof = {
        success: true,
        response_hex: '0x1234567890abcdef', // Simulated proof
        proof: ['0xabcd...', '0xefgh...'], // Simulated merkle proof
        votingRound: simulatedRoundId,
        note: 'This is a simulated proof for demo purposes'
      };

      // Step 5: Simulate on-chain verification
      console.log('⚡ [SIMULATED] Verifying proof on-chain...');
      await sleep(1000);

      console.log('✅ FDC workflow simulation completed successfully!');

      return {
        success: true,
        workflow: {
          requestPrepared: true,
          roundId: simulatedRoundId,
          proofRetrieved: true,
          verificationStatus: 'simulated-success'
        },
        data: {
          protocol: 'Ethereum',
          price: 2100, // Simulated price
          change24h: 150, // +1.5%
          timestamp: Date.now(),
          isVerified: true,
          verificationMethod: 'FDC-simulated'
        }
      };

    } catch (error) {
      console.error('❌ FDC workflow simulation failed:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get FDC configuration status
   */
  getFDCStatus() {
    const status = {
      configured: !!FDC_CONFIG.API_KEY,
      verifierUrl: FDC_CONFIG.VERIFIER_URL,
      daLayerUrl: FDC_CONFIG.DA_LAYER_URL,
      hasApiKey: !!FDC_CONFIG.API_KEY,
      hasWallet: !!this.wallet,
      network: 'Coston2 Testnet'
    };

    console.log('📊 FDC Configuration Status:', status);
    return status;
  }
}

// Export for use in backend
module.exports = FDCYieldFetcher;

// CLI usage
if (require.main === module) {
  async function main() {
    console.log('🚀 DeFi Autopilot - FDC Yield Fetcher Demo');
    console.log('==========================================');

    const fetcher = new FDCYieldFetcher();

    // Check configuration
    const status = fetcher.getFDCStatus();

    if (!status.hasApiKey) {
      console.log('⚠️  No FDC API key configured. Set VERIFIER_API_KEY_TESTNET in .env');
      console.log('🎯 Running in simulation mode...');
    }

    // Run FDC workflow simulation
    const result = await fetcher.simulateFDCWorkflow();

    console.log('📊 Final Result:', JSON.stringify(result, null, 2));

    if (result.success) {
      console.log('🎉 FDC integration demo completed successfully!');
      console.log('💡 This demonstrates how DeFi Autopilot can use Flare Data Connector');
      console.log('   for cryptographically verified yield data from external APIs.');
    }
  }

  main().catch(console.error);
}
