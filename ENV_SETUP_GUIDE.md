# 🔑 Environment Setup Guide - DeFi Autopilot

## Quick Setup Instructions

### 1. Create your `.env` file:
```bash
# Copy the template
cp flare-hardhat-starter/.env.example .env

# OR create manually
touch .env
```

### 2. Add your keys to `.env`:

```bash
# ===========================================
# 🔑 YOUR PRIVATE KEY (REQUIRED)
# ===========================================
PRIVATE_KEY="your_actual_private_key_here"

# ===========================================
# 🌐 FLARE NETWORK (PRE-CONFIGURED)
# ===========================================
FLARE_RPC_URL="https://coston2-api.flare.network/ext/bc/C/rpc"

# Your deployed contracts (already working)
PORTFOLIO_MANAGER_ADDRESS="0x1DA6931767E87635Cd824ab63908C6096c91AaCf"
YIELD_ORACLE_ADDRESS="0x311D520f3cB1325c2c3EAcF89Ec9B9dFeFAdcFE6" 
REBALANCING_ENGINE_ADDRESS="0x595063c5D763047A1620849C76C2aF20a9cf7f95"

# ===========================================
# 🔗 FDC API KEY (FOR ADVANCED FEATURES)
# ===========================================
VERIFIER_API_KEY_TESTNET="get_from_flare_team"
WEB2JSON_VERIFIER_URL_TESTNET="https://web2json-verifier-test.flare.rocks/"
COSTON2_DA_LAYER_URL="https://ctn2-data-availability.flare.network/"

# ===========================================
# 📊 OPTIONAL API KEYS (RECOMMENDED)
# ===========================================
ETHERSCAN_API_KEY="get_from_etherscan.io"
COINGECKO_API_KEY="get_from_coingecko.com"

# ===========================================
# 🔧 DEVELOPMENT SETTINGS
# ===========================================
NODE_ENV="development"
PORT="3001"
```

## 🎯 Priority Keys Needed:

### **1. PRIVATE_KEY (CRITICAL)**
- Your MetaMask private key with C2FLR tokens
- Used for: Smart contract interactions, portfolio management
- **Status**: ⚠️ REQUIRED for wallet connection

### **2. VERIFIER_API_KEY_TESTNET (HACKATHON BONUS)**  
- Flare Data Connector API key
- Used for: Cryptographically verified yield data
- **Status**: 🎁 BONUS feature, works without it

### **3. ETHERSCAN_API_KEY (RECOMMENDED)**
- Free from etherscan.io
- Used for: Real gas price data
- **Status**: ✅ OPTIONAL, has fallbacks

## 🚀 Quick Start Commands:

```bash
# 1. Create .env file
cp flare-hardhat-starter/.env.example .env

# 2. Edit with your keys
nano .env
# or
code .env

# 3. Test the setup
npm run dev
```

## 🎯 What Works Without API Keys:

- ✅ Portfolio management with your C2FLR
- ✅ Smart contract interactions
- ✅ XRPL routing calculations
- ✅ Real crypto prices (basic)
- ✅ Frontend dashboard

## 🏆 What API Keys Unlock:

- 🔗 **FDC API Key**: Cryptographically verified data
- 📊 **Etherscan API**: Real gas prices
- 💎 **CoinGecko API**: Enhanced market data

## 🔧 Testing Your Setup:

```bash
# Test backend
cd backend && npm start

# Test frontend  
cd frontend && npm start

# Test FDC integration
node scripts/fdc/fetchVerifiedYields.js
```

## 🆘 Need Help?

1. **Private Key**: Export from MetaMask (Account Details → Export Private Key)
2. **FDC API Key**: Contact Flare team or hackathon organizers
3. **Other APIs**: Free registration on respective websites

## 🎉 You're Ready!

Once you have at least your `PRIVATE_KEY`, your DeFi Autopilot will be fully functional for the hackathon demo!
