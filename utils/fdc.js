// DeFi Autopilot - Flare Data Connector Utilities
// Adapted from Flare Hardhat Starter Pack for yield data verification

const axios = require('axios');

/**
 * Convert string to UTF-8 hex representation
 */
function toUtf8HexString(str) {
  return '0x' + Buffer.from(str, 'utf8').toString('hex');
}

/**
 * Sleep utility for waiting between requests
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Prepare attestation request for Web2Json (adapted for DeFi data)
 */
async function prepareAttestationRequestBase(url, apiKey, attestationTypeBase, sourceIdBase, requestBody) {
  console.log('🔧 Preparing FDC attestation request...');
  console.log('Verifier URL:', url);

  const attestationType = toUtf8HexString(attestationTypeBase);
  const sourceId = toUtf8HexString(sourceIdBase);

  const request = {
    attestationType: attestationType,
    sourceId: sourceId,
    requestBody: requestBody,
  };

  console.log('📋 Prepared FDC request:', JSON.stringify(request, null, 2));

  try {
    const response = await axios.post(url, request, {
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
    });

    if (response.status !== 200) {
      throw new Error(`FDC verifier response not OK: ${response.status} ${response.statusText}`);
    }

    console.log('✅ FDC attestation request prepared successfully');
    return response.data;
  } catch (error) {
    console.error('❌ Failed to prepare FDC attestation request:', error.message);
    throw error;
  }
}

/**
 * Submit attestation request to Flare Data Connector Hub
 */
async function submitAttestationRequest(abiEncodedRequest, fdcHubContract, requestFee) {
  console.log('📤 Submitting attestation request to FDC Hub...');
  console.log('Request fee:', requestFee.toString(), 'wei');

  try {
    const transaction = await fdcHubContract.requestAttestation(abiEncodedRequest, {
      value: requestFee,
    });

    console.log('✅ Attestation request submitted:', transaction.hash);
    return transaction;
  } catch (error) {
    console.error('❌ Failed to submit attestation request:', error.message);
    throw error;
  }
}

/**
 * Retrieve data and proof from Data Availability layer
 */
async function retrieveDataAndProof(url, abiEncodedRequest, roundId, maxRetries = 10) {
  console.log('🔍 Retrieving proof from DA layer...');
  console.log('DA Layer URL:', url);
  console.log('Round ID:', roundId);

  const request = {
    votingRoundId: roundId,
    requestBytes: abiEncodedRequest,
  };

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`📡 Attempt ${attempt}/${maxRetries} - Requesting proof...`);

      const response = await axios.post(url, request, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.data.response_hex) {
        console.log('✅ Proof retrieved successfully!');
        console.log('Proof data:', response.data);
        return response.data;
      } else {
        console.log('⏳ Proof not ready yet, waiting...');
        await sleep(10000); // Wait 10 seconds
      }
    } catch (error) {
      console.error(`❌ Attempt ${attempt} failed:`, error.message);
      if (attempt === maxRetries) {
        throw new Error(`Failed to retrieve proof after ${maxRetries} attempts`);
      }
      await sleep(15000); // Wait 15 seconds before retry
    }
  }
}

/**
 * Prepare DeFi yield data request for FDC verification
 */
function prepareDeFiYieldRequest(apiUrl, dataProcessor = null) {
  // Default processor for CoinGecko price data
  const defaultProcessor = `{
    price: .ethereum.usd,
    change24h: .ethereum.usd_24h_change,
    lastUpdated: (.ethereum.last_updated_at // now)
  }`;

  return {
    url: apiUrl,
    httpMethod: 'GET',
    headers: '{}',
    queryParams: '{}',
    body: '{}',
    postProcessJq: dataProcessor || defaultProcessor,
    abiSignature: `{
      "components": [
        {"internalType": "uint256", "name": "price", "type": "uint256"},
        {"internalType": "int256", "name": "change24h", "type": "int256"},
        {"internalType": "uint256", "name": "lastUpdated", "type": "uint256"}
      ],
      "name": "priceData",
      "type": "tuple"
    }`
  };
}

/**
 * Prepare yield protocol data request
 */
function prepareYieldProtocolRequest(protocolName, apiUrl) {
  const processors = {
    'aave': `{
      protocol: "aave",
      apy: (.reserve.liquidityRate | tonumber),
      tvl: (.reserve.totalLiquidity | tonumber),
      riskScore: 2
    }`,
    'compound': `{
      protocol: "compound", 
      apy: (.supply_rate.value | tonumber),
      tvl: (.total_supply.value | tonumber),
      riskScore: 2
    }`,
    'coingecko': `{
      protocol: "${protocolName}",
      price: .${protocolName.toLowerCase()}.usd,
      change24h: .${protocolName.toLowerCase()}.usd_24h_change,
      marketCap: .${protocolName.toLowerCase()}.usd_market_cap
    }`
  };

  const processor = processors[protocolName.toLowerCase()] || processors['coingecko'];

  return {
    url: apiUrl,
    httpMethod: 'GET',
    headers: '{}',
    queryParams: '{}',
    body: '{}',
    postProcessJq: processor,
    abiSignature: `{
      "components": [
        {"internalType": "string", "name": "protocol", "type": "string"},
        {"internalType": "uint256", "name": "value", "type": "uint256"},
        {"internalType": "int256", "name": "change24h", "type": "int256"},
        {"internalType": "uint256", "name": "timestamp", "type": "uint256"}
      ],
      "name": "protocolData", 
      "type": "tuple"
    }`
  };
}

module.exports = {
  toUtf8HexString,
  sleep,
  prepareAttestationRequestBase,
  submitAttestationRequest,
  retrieveDataAndProof,
  prepareDeFiYieldRequest,
  prepareYieldProtocolRequest
};
