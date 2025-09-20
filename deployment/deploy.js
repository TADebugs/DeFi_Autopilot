const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Starting DeFi Autopilot contract deployment to Flare Testnet...");
  
  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);
  
  // Check balance
  const balance = await deployer.getBalance();
  console.log("💰 Account balance:", ethers.utils.formatEther(balance), "C2FLR");
  
  if (balance.lt(ethers.utils.parseEther("1"))) {
    console.log("⚠️  Warning: Low balance. Make sure you have enough C2FLR for deployment.");
  }

  console.log("\n📋 Deployment Plan:");
  console.log("1. Deploy YieldOracle");
  console.log("2. Deploy PortfolioManager");
  console.log("3. Deploy RebalancingEngine");
  console.log("4. Initialize contracts");
  console.log("5. Verify deployment");

  // Deploy YieldOracle first
  console.log("\n🔮 Deploying YieldOracle...");
  const YieldOracle = await ethers.getContractFactory("YieldOracle");
  const yieldOracle = await YieldOracle.deploy();
  await yieldOracle.deployed();
  console.log("✅ YieldOracle deployed to:", yieldOracle.address);

  // Deploy PortfolioManager
  console.log("\n💼 Deploying PortfolioManager...");
  const PortfolioManager = await ethers.getContractFactory("PortfolioManager");
  const portfolioManager = await PortfolioManager.deploy();
  await portfolioManager.deployed();
  console.log("✅ PortfolioManager deployed to:", portfolioManager.address);

  // Deploy RebalancingEngine
  console.log("\n⚖️  Deploying RebalancingEngine...");
  const RebalancingEngine = await ethers.getContractFactory("RebalancingEngine");
  const rebalancingEngine = await RebalancingEngine.deploy(
    portfolioManager.address,
    yieldOracle.address
  );
  await rebalancingEngine.deployed();
  console.log("✅ RebalancingEngine deployed to:", rebalancingEngine.address);

  // Initialize YieldOracle with some demo protocols
  console.log("\n🔧 Initializing YieldOracle with demo protocols...");
  try {
    await yieldOracle.updateYield("Aave", 320, ethers.utils.parseEther("12400000000"), 2); // 3.2% APY, 12.4B TVL, Risk 2
    await yieldOracle.updateYield("Compound", 780, ethers.utils.parseEther("8700000000"), 2); // 7.8% APY, 8.7B TVL, Risk 2
    await yieldOracle.updateYield("Curve", 540, ethers.utils.parseEther("15200000000"), 3); // 5.4% APY, 15.2B TVL, Risk 3
    await yieldOracle.updateYield("Yearn", 640, ethers.utils.parseEther("2100000000"), 3); // 6.4% APY, 2.1B TVL, Risk 3
    await yieldOracle.updateYield("Uniswap", 420, ethers.utils.parseEther("6800000000"), 4); // 4.2% APY, 6.8B TVL, Risk 4
    console.log("✅ YieldOracle initialized with demo protocols");
  } catch (error) {
    console.log("⚠️  YieldOracle initialization failed (might need owner permissions):", error.message);
  }

  // Set up RebalancingEngine permissions
  console.log("\n🔐 Setting up contract permissions...");
  try {
    await portfolioManager.setRebalancingEngine(rebalancingEngine.address);
    console.log("✅ RebalancingEngine authorized in PortfolioManager");
  } catch (error) {
    console.log("⚠️  Permission setup failed:", error.message);
  }

  // Verify deployments
  console.log("\n🔍 Verifying deployments...");
  const network = await ethers.provider.getNetwork();
  console.log("📡 Network:", network.name, "(Chain ID:", network.chainId + ")");
  
  // Test a simple function call
  try {
    const totalProtocols = await yieldOracle.getProtocolCount();
    console.log("✅ YieldOracle functional - Protocol count:", totalProtocols.toString());
  } catch (error) {
    console.log("⚠️  YieldOracle test failed:", error.message);
  }

  // Final summary
  console.log("\n🎉 Deployment Complete!");
  console.log("=" .repeat(50));
  console.log("📋 Contract Addresses:");
  console.log("YieldOracle:      ", yieldOracle.address);
  console.log("PortfolioManager: ", portfolioManager.address);
  console.log("RebalancingEngine:", rebalancingEngine.address);
  console.log("=" .repeat(50));
  console.log("🔗 Network: Flare Testnet (Coston2)");
  console.log("🌐 Explorer: https://coston2-explorer.flare.network/");
  console.log("💰 Deployer:", deployer.address);
  console.log("=" .repeat(50));

  // Save addresses to file for frontend
  const fs = require('fs');
  const deploymentInfo = {
    network: "Flare Testnet Coston2",
    chainId: network.chainId,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      YieldOracle: yieldOracle.address,
      PortfolioManager: portfolioManager.address,
      RebalancingEngine: rebalancingEngine.address
    },
    explorer: "https://coston2-explorer.flare.network/",
    rpc: "https://coston2-api.flare.network/ext/bc/C/rpc"
  };

  fs.writeFileSync(
    './deployment/deployed-addresses.json',
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log("📄 Contract addresses saved to deployment/deployed-addresses.json");

  // Generate frontend environment variables
  const envVars = `# DeFi Autopilot - Deployed Contract Addresses
# Generated on ${new Date().toISOString()}

REACT_APP_PORTFOLIO_MANAGER_ADDRESS=${portfolioManager.address}
REACT_APP_YIELD_ORACLE_ADDRESS=${yieldOracle.address}
REACT_APP_REBALANCING_ENGINE_ADDRESS=${rebalancingEngine.address}
REACT_APP_NETWORK_CHAIN_ID=${network.chainId}
REACT_APP_DEPLOYER_ADDRESS=${deployer.address}
`;

  fs.writeFileSync('./deployment/frontend-env.txt', envVars);
  console.log("📄 Frontend environment variables saved to deployment/frontend-env.txt");
  
  console.log("\n🎯 Next Steps:");
  console.log("1. Update frontend with these contract addresses");
  console.log("2. Get C2FLR testnet tokens for testing");
  console.log("3. Connect MetaMask to interact with contracts");
  console.log("4. Test portfolio deposits and yield optimization");
  
  return {
    yieldOracle: yieldOracle.address,
    portfolioManager: portfolioManager.address,
    rebalancingEngine: rebalancingEngine.address
  };
}

main()
  .then((addresses) => {
    console.log("\n✅ Deployment successful!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });