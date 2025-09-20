# DeFi Autopilot - Flare Data Connector Integration

## 🎯 Overview

This document outlines the integration of **Flare Data Connector (FDC)** into our DeFi Autopilot project, based on the [Flare Hardhat Starter Pack](https://github.com/flare-foundation/flare-hardhat-starter.git).

## 🏗️ Project Structure Integration

### New Files Added:
```
DeFi_Autopilot/
├── utils/fdc.js                          # 🆕 FDC utility functions
├── contracts/fdc/FDCYieldOracle.sol      # 🆕 Verified yield storage
├── scripts/fdc/fetchVerifiedYields.js    # 🆕 FDC yield fetcher
└── FDC_INTEGRATION.md                    # 🆕 This documentation
```

### Environment Variables Required:
```bash
# Add to your .env file:
VERIFIER_API_KEY_TESTNET="your-api-key-here"
WEB2JSON_VERIFIER_URL_TESTNET="https://web2json-verifier-test.flare.rocks/"
COSTON2_DA_LAYER_URL="https://ctn2-data-availability.flare.network/"
```

## 🔧 How FDC Integration Works

### 1. **Web2Json Attestation Pattern**
```javascript
// Example: Fetch ETH price with cryptographic proof
const apiUrl = "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd";
const postProcessJq = `{
  price: (.ethereum.usd * 100 | floor),
  change24h: (.ethereum.usd_24h_change * 100 | floor),
  lastUpdated: now
}`;
```

### 2. **FDC Workflow**
1. **Prepare Request**: Format API call for FDC verification
2. **Submit to Hub**: Send request to Flare Data Connector Hub
3. **Wait for Round**: Wait for voting round to finalize
4. **Retrieve Proof**: Get cryptographic proof from DA layer
5. **Verify On-Chain**: Verify proof and store data in smart contract

### 3. **Smart Contract Verification**
```solidity
function updateYieldDataWithProof(
    IWeb2JsonVerification.Proof calldata _proof
) external {
    // Verify FDC proof cryptographically
    bool isValid = IFdcVerification(fdcVerificationContract).verifyWeb2Json(_proof);
    require(isValid, "Invalid FDC proof");
    
    // Store verified data
    // ...
}
```

## 🚀 Usage Examples

### Test FDC Integration:
```bash
# Run the FDC demo
node scripts/fdc/fetchVerifiedYields.js
```

### Expected Output:
```
🚀 DeFi Autopilot - FDC Yield Fetcher Demo
==========================================
🔧 FDC Yield Fetcher initialized
📊 FDC Configuration Status: { configured: true, ... }
🚀 Fetching verified ETH price via FDC...
✅ Attestation request prepared
🎯 Simulating full FDC workflow for demo...
✅ FDC workflow simulation completed successfully!
```

## 🎯 Integration with Existing DeFi Autopilot

### Backend Integration:
```javascript
// In backend/server.js
const FDCYieldFetcher = require('../scripts/fdc/fetchVerifiedYields');

const fdcFetcher = new FDCYieldFetcher();

// New endpoint for verified yields
app.get('/api/yields/verified', async (req, res) => {
  const verifiedData = await fdcFetcher.fetchVerifiedETHPrice();
  res.json(verifiedData);
});
```

### Frontend Display:
```javascript
// Show verification status in UI
{data.isVerified && (
  <span className="verification-badge">
    ✅ Cryptographically Verified via FDC
  </span>
)}
```

## 🏆 Hackathon Demo Value

### What This Adds:
1. **🔒 Trustless Data**: No need to trust our backend for yield data
2. **🎯 Flare-Native**: Uses Flare's unique Data Connector feature
3. **🏅 Judge Appeal**: Shows deep ecosystem integration
4. **🚀 Production-Ready**: Real projects use FDC for reliable external data

### Demo Script:
1. "Here's our standard yield data from APIs"
2. "But watch this - we can get cryptographically verified data"
3. "This uses Flare's Data Connector to prove data authenticity"
4. "No trust needed - the blockchain verifies it's real"

## 🔧 Current Status

### ✅ Completed:
- FDC utility functions adapted from Flare starter pack
- Smart contract for verified yield storage
- Demo script showing FDC workflow
- Integration documentation

### 🔄 Next Steps:
1. Get FDC API key from Flare team
2. Deploy FDCYieldOracle contract
3. Integrate with existing backend endpoints
4. Add verification badges to frontend
5. Test full workflow on Coston2

### ⚠️ Demo Mode:
Currently runs in simulation mode since we need:
- FDC API key from Flare
- Deployed FDC contracts on Coston2
- Network setup for testnet

## 📚 Resources Used

- [Flare Hardhat Starter Pack](https://github.com/flare-foundation/flare-hardhat-starter.git)
- [Flare Developer Hub](https://dev.flare.network/)
- [FDC Getting Started](https://dev.flare.network/fdc/getting-started/)

## 🎉 Impact on Project

This integration transforms our DeFi Autopilot from a "trust-our-backend" model to a **cryptographically verified, trustless** yield optimization platform - exactly what hackathon judges want to see! 🏆
