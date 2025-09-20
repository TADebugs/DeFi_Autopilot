import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';

// SIMPLE, HONEST DeFi Platform - Only what actually works
const SimpleApp = () => {
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('0');
  const [provider, setProvider] = useState(null);
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Your REAL deployed contracts
  const CONTRACT_ADDRESSES = {
    PORTFOLIO_MANAGER: '0x1DA6931767E87635Cd824ab63908C6096c91AaCf',
    YIELD_ORACLE: '0x311D520f3cB1325c2c3EAcF89Ec9B9dFeFAdcFE6',
    REBALANCING_ENGINE: '0x595063c5D763047A1620849C76C2aF20a9cf7f95'
  };

  const PORTFOLIO_ABI = [
    "function getPortfolio(address user) external view returns (uint256 totalValue, uint256 currentYield, string memory currentProtocol, uint8 riskProfile, bool autoRebalanceEnabled, uint256 lastRebalance, uint256 totalProfit)",
    "function createPortfolio(uint8 riskProfile) external payable",
    "function depositFunds() external payable",
    "function toggleAutoRebalance() external"
  ];

  // Flare network config
  const FLARE_TESTNET = {
    chainId: '0x72',
    chainName: 'Flare Testnet Coston2',
    nativeCurrency: { name: 'Coston2 Flare', symbol: 'C2FLR', decimals: 18 },
    rpcUrls: ['https://coston2-api.flare.network/ext/bc/C/rpc'],
    blockExplorerUrls: ['https://coston2-explorer.flare.network/']
  };

  // Connect wallet
  const connectWallet = async () => {
    if (typeof window.ethereum === 'undefined') {
      setError('Please install MetaMask');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });

      if (accounts.length > 0) {
        const web3Provider = new ethers.providers.Web3Provider(window.ethereum);
        setProvider(web3Provider);
        setWalletAddress(accounts[0]);
        setWalletConnected(true);

        // Get balance
        const balance = await web3Provider.getBalance(accounts[0]);
        setBalance(ethers.utils.formatEther(balance));

        // Check if on Flare network
        const network = await web3Provider.getNetwork();
        if (network.chainId !== 114) {
          setError('Please switch to Flare Testnet (Coston2)');
        } else {
          // Try to get portfolio data
          await fetchPortfolioData(web3Provider, accounts[0]);
        }
      }
    } catch (error) {
      setError('Failed to connect: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch real portfolio data from your smart contract
  const fetchPortfolioData = async (provider, address) => {
    try {
      const contract = new ethers.Contract(
        CONTRACT_ADDRESSES.PORTFOLIO_MANAGER,
        PORTFOLIO_ABI,
        provider
      );

      const portfolioData = await contract.getPortfolio(address);
      const value = parseFloat(ethers.utils.formatEther(portfolioData.totalValue));

      setPortfolioValue(value);
      console.log(`✅ Real portfolio value from blockchain: ${value} C2FLR`);

    } catch (error) {
      console.log('ℹ️ No portfolio found on blockchain (this is normal for new users)');
      setPortfolioValue(0);
    }
  };

  // Create portfolio
  const createPortfolio = async (amount, riskProfile) => {
    if (!provider) {
      setError('Wallet not connected');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const signer = provider.getSigner();
      const contract = new ethers.Contract(
        CONTRACT_ADDRESSES.PORTFOLIO_MANAGER,
        PORTFOLIO_ABI,
        signer
      );

      const tx = await contract.createPortfolio(riskProfile, {
        value: ethers.utils.parseEther(amount.toString()),
        gasLimit: 500000
      });

      console.log('📝 Transaction sent:', tx.hash);
      setError('Transaction sent! Waiting for confirmation...');

      const receipt = await tx.wait();
      console.log('✅ Portfolio created:', receipt);

      // Refresh data
      await fetchPortfolioData(provider, walletAddress);
      const newBalance = await provider.getBalance(walletAddress);
      setBalance(ethers.utils.formatEther(newBalance));

      setError('✅ Portfolio created successfully!');
      setTimeout(() => setError(''), 3000);

    } catch (error) {
      console.error('❌ Transaction failed:', error);
      setError('Transaction failed: ' + (error.reason || error.message));
    } finally {
      setLoading(false);
    }
  };

  // Switch to Flare
  const switchToFlare = async () => {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: FLARE_TESTNET.chainId }]
      });
      window.location.reload(); // Refresh to re-check network
    } catch (error) {
      if (error.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [FLARE_TESTNET]
        });
      }
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      color: '#f8fafc',
      fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
      padding: '20px'
    }}>
      <div style={{
        maxWidth: '800px',
        margin: '0 auto'
      }}>
        {/* Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '40px',
          background: 'rgba(255, 255, 255, 0.05)',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          <h1 style={{
            fontSize: '2.5rem',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '8px'
          }}>
            DeFi Autopilot
          </h1>
          <p style={{ fontSize: '1.1rem', color: '#94a3b8', marginBottom: '20px' }}>
            Real Smart Contract Portfolio Management
          </p>

          {/* Status */}
          {walletConnected ? (
            <div style={{
              background: 'rgba(34, 197, 94, 0.1)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              borderRadius: '8px',
              padding: '12px',
              color: '#22c55e',
              marginBottom: '16px'
            }}>
              ✅ Connected: {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)} | Balance: {parseFloat(balance).toFixed(4)} C2FLR
            </div>
          ) : (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              padding: '12px',
              color: '#ef4444',
              marginBottom: '16px'
            }}>
              ❌ Wallet not connected
            </div>
          )}

          {error && (
            <div style={{
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              borderRadius: '8px',
              padding: '12px',
              color: '#3b82f6',
              marginBottom: '16px',
              fontSize: '0.875rem'
            }}>
              {error}
            </div>
          )}

          {/* Actions */}
          {!walletConnected ? (
            <button
              onClick={connectWallet}
              disabled={loading}
              style={{
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                fontSize: '1rem',
                fontWeight: '600',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              {loading ? 'Connecting...' : '🔗 Connect MetaMask'}
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={switchToFlare}
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '8px 16px',
                  fontSize: '0.875rem',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                🔄 Switch to Flare
              </button>
            </div>
          )}
        </div>

        {walletConnected && (
          <>
            {/* Portfolio Status */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              marginBottom: '24px'
            }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: '600',
                marginBottom: '20px',
                color: '#f8fafc'
              }}>
                💼 Your Portfolio (On Flare Blockchain)
              </h2>

              {portfolioValue > 0 ? (
                <div>
                  <div style={{
                    fontSize: '2rem',
                    fontWeight: '700',
                    color: '#22c55e',
                    marginBottom: '8px',
                    fontFamily: 'monospace'
                  }}>
                    {portfolioValue.toFixed(4)} C2FLR
                  </div>
                  <div style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
                    Portfolio exists on blockchain ✅
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{
                    fontSize: '1.5rem',
                    color: '#94a3b8',
                    marginBottom: '16px'
                  }}>
                    No portfolio found
                  </div>

                  <button
                    onClick={() => {
                      const amount = prompt('Enter amount to deposit (C2FLR):');
                      if (amount && !isNaN(amount) && parseFloat(amount) >= 0.01) {
                        createPortfolio(amount, 1); // Balanced risk profile
                      } else {
                        setError('Please enter a valid amount (minimum 0.01 C2FLR)');
                      }
                    }}
                    disabled={loading}
                    style={{
                      background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 24px',
                      fontSize: '1rem',
                      fontWeight: '600',
                      borderRadius: '8px',
                      cursor: 'pointer'
                    }}
                  >
                    {loading ? 'Creating...' : '🚀 Create Portfolio'}
                  </button>
                </div>
              )}
            </div>

            {/* Smart Contracts */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              marginBottom: '24px'
            }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: '600',
                marginBottom: '20px',
                color: '#f8fafc'
              }}>
                🔗 Smart Contracts (Live on Flare Testnet)
              </h2>

              {Object.entries(CONTRACT_ADDRESSES).map(([name, address]) => (
                <div key={name} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                  <div style={{ fontWeight: '500' }}>
                    {name.replace('_', ' ')}
                  </div>
                  <a
                    href={`https://coston2-explorer.flare.network/address/${address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: '#3b82f6',
                      textDecoration: 'none',
                      fontFamily: 'monospace',
                      fontSize: '0.875rem'
                    }}
                  >
                    {address.slice(0, 6)}...{address.slice(-4)} ↗
                  </a>
                </div>
              ))}
            </div>

            {/* What Actually Works */}
            <div style={{
              background: 'rgba(34, 197, 94, 0.1)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '24px'
            }}>
              <h3 style={{ color: '#22c55e', marginBottom: '16px', fontSize: '1.125rem' }}>
                ✅ What's Actually Working
              </h3>
              <div style={{ fontSize: '0.875rem', color: '#d1fae5', lineHeight: '1.6' }}>
                <p>✅ MetaMask wallet connection to Flare testnet</p>
                <p>✅ Smart contracts deployed and verified on blockchain</p>
                <p>✅ Real portfolio creation with actual C2FLR deposits</p>
                <p>✅ On-chain portfolio value reading from smart contract</p>
                <p>✅ Real blockchain transactions with gas costs</p>
              </div>
            </div>

            {/* Current Limitations */}
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '16px',
              padding: '24px'
            }}>
              <h3 style={{ color: '#ef4444', marginBottom: '16px', fontSize: '1.125rem' }}>
                🚧 What's Not Ready Yet (Being Honest)
              </h3>
              <div style={{ fontSize: '0.875rem', color: '#fecaca', lineHeight: '1.6' }}>
                <p>❌ Real DeFi yield data (APIs require paid subscriptions)</p>
                <p>❌ Cross-chain routing implementation</p>
                <p>❌ Actual protocol integrations (Aave, Compound, etc.)</p>
                <p>❌ AI optimization logic with real yield sources</p>
                <p>❌ Automated rebalancing execution</p>
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div style={{
          textAlign: 'center',
          marginTop: '40px',
          padding: '20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          color: '#64748b',
          fontSize: '0.875rem'
        }}>
          <p><strong>Honest DeFi Autopilot</strong> - Real blockchain foundation</p>
          <p style={{ marginTop: '8px', opacity: 0.7 }}>
            Built for EasyA x Flare Hackathon | No fake data, only real smart contracts
          </p>
        </div>
      </div>
    </div>
  );
};

export default SimpleApp;
