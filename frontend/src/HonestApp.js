import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';

// HONEST DeFi Autopilot - NO FAKE DATA
const HonestApp = () => {
  // Real state only
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('0');
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [networkCorrect, setNetworkCorrect] = useState(false);

  // Real DeFi data from blockchain
  const [realYields, setRealYields] = useState({});
  const [realGasPrice, setRealGasPrice] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Your deployed contracts
  const CONTRACT_ADDRESSES = {
    PORTFOLIO_MANAGER: '0x1DA6931767E87635Cd824ab63908C6096c91AaCf',
    YIELD_ORACLE: '0x311D520f3cB1325c2c3EAcF89Ec9B9dFeFAdcFE6',
    REBALANCING_ENGINE: '0x595063c5D763047A1620849C76C2aF20a9cf7f95'
  };

  // Flare Testnet config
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
      setError('MetaMask not installed');
      return;
    }

    setLoading(true);
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });

      if (accounts.length > 0) {
        const web3Provider = new ethers.providers.Web3Provider(window.ethereum);
        const web3Signer = web3Provider.getSigner();

        setProvider(web3Provider);
        setSigner(web3Signer);
        setWalletAddress(accounts[0]);
        setWalletConnected(true);

        // Check network
        const network = await web3Provider.getNetwork();
        if (network.chainId === 114) {
          setNetworkCorrect(true);
          const balance = await web3Provider.getBalance(accounts[0]);
          setBalance(ethers.utils.formatEther(balance));
        } else {
          setNetworkCorrect(false);
        }
      }
    } catch (error) {
      setError('Failed to connect wallet: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Switch to Flare network
  const switchToFlare = async () => {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: FLARE_TESTNET.chainId }]
      });
    } catch (error) {
      if (error.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [FLARE_TESTNET]
        });
      }
    }
  };

  // Fetch REAL blockchain data only
  const fetchRealData = async () => {
    try {
      console.log('📡 Fetching REAL blockchain data...');
      const response = await fetch('http://localhost:3001/api/yields');
      const data = await response.json();

      if (data.success) {
        console.log('✅ Received REAL data:', data);
        setRealYields(data.data);
        setRealGasPrice(data.gasData);
        setBackendConnected(true);

        // Show what's actually real
        const realCount = Object.values(data.data).filter(p => p.isReal).length;
        console.log(`📊 REAL protocols: ${realCount}/${Object.keys(data.data).length}`);
      } else {
        throw new Error('API failed');
      }
    } catch (error) {
      console.error('❌ Cannot fetch real data:', error);
      setBackendConnected(false);
      setError('Cannot connect to real DeFi data');
    }
  };

  // Initialize
  useEffect(() => {
    fetchRealData();
    const interval = setInterval(fetchRealData, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      color: '#f8fafc',
      fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
      padding: '20px'
    }}>
      {/* Honest Header */}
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
          DeFi Autopilot - REAL VERSION
        </h1>
        <p style={{ fontSize: '1.1rem', color: '#94a3b8', marginBottom: '20px' }}>
          No fake data, no simulations - Only real blockchain data
        </p>

        {/* Connection Status */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{
            padding: '8px 16px',
            borderRadius: '20px',
            border: '1px solid',
            fontSize: '0.875rem',
            background: walletConnected ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            borderColor: walletConnected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)',
            color: walletConnected ? '#22c55e' : '#ef4444'
          }}>
            {walletConnected ? `✅ ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : '❌ Wallet Disconnected'}
          </div>

          <div style={{
            padding: '8px 16px',
            borderRadius: '20px',
            border: '1px solid',
            fontSize: '0.875rem',
            background: backendConnected ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            borderColor: backendConnected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)',
            color: backendConnected ? '#22c55e' : '#ef4444'
          }}>
            {backendConnected ? '✅ Real Data Connected' : '❌ Backend Offline'}
          </div>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '8px',
            padding: '16px',
            color: '#ef4444',
            marginTop: '16px'
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Actions */}
        <div style={{ marginTop: '20px' }}>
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
          ) : !networkCorrect ? (
            <button
              onClick={switchToFlare}
              style={{
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                fontSize: '1rem',
                fontWeight: '600',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              🔄 Switch to Flare Testnet
            </button>
          ) : null}
        </div>
      </div>

      {/* Real Data Display */}
      {backendConnected && (
        <div style={{
          maxWidth: '800px',
          margin: '0 auto',
          display: 'grid',
          gap: '24px'
        }}>
          {/* Real Blockchain Data */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            padding: '24px',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <h2 style={{
              fontSize: '1.25rem',
              fontWeight: '600',
              marginBottom: '20px',
              color: '#f8fafc'
            }}>
              📊 Real Blockchain Data (Live from Ethereum)
            </h2>

            {Object.keys(realYields).length === 0 ? (
              <div style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                Fetching real data from Ethereum blockchain...
              </div>
            ) : (
              Object.entries(realYields).map(([protocol, data]) => (
                <div key={protocol} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '16px 0',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                  <div>
                    <div style={{ fontWeight: '500', marginBottom: '4px' }}>
                      {data.logo} {protocol}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      {data.isReal ? `✅ Live from ${data.source}` : '⚠️ Estimated'}
                    </div>
                    {data.contract && (
                      <div style={{ fontSize: '0.65rem', color: '#64748b', fontFamily: 'monospace' }}>
                        {data.contract.slice(0, 8)}...{data.contract.slice(-6)}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{
                      fontSize: '1.25rem',
                      fontWeight: '600',
                      color: data.isReal ? '#22c55e' : '#94a3b8',
                      fontFamily: 'monospace'
                    }}>
                      {data.apy.toFixed(4)}%
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      {data.tvl || 'APY'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Real Gas Data */}
          {realGasPrice && (
            <div style={{
              background: 'rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: '600',
                marginBottom: '20px',
                color: '#f8fafc'
              }}>
                ⛽ Real Gas Prices (Live from Ethereum)
              </h2>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontWeight: '500' }}>Current Gas Price</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    Source: {realGasPrice.source}
                  </div>
                </div>
                <div style={{
                  fontSize: '1.25rem',
                  fontWeight: '600',
                  color: '#3b82f6',
                  fontFamily: 'monospace'
                }}>
                  {realGasPrice.gasPrice.toFixed(1)} gwei
                </div>
              </div>
            </div>
          )}

          {/* Smart Contracts */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            padding: '24px',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <h2 style={{
              fontSize: '1.25rem',
              fontWeight: '600',
              marginBottom: '20px',
              color: '#f8fafc'
            }}>
              🔗 Deployed Smart Contracts (Flare Testnet)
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
                  {address.slice(0, 6)}...{address.slice(-4)}
                </a>
              </div>
            ))}
          </div>

          {/* Honest Status */}
          <div style={{
            background: 'rgba(34, 197, 94, 0.1)',
            border: '1px solid rgba(34, 197, 94, 0.3)',
            borderRadius: '16px',
            padding: '24px',
            textAlign: 'center'
          }}>
            <h3 style={{ color: '#22c55e', marginBottom: '16px' }}>
              ✅ What's Actually Working
            </h3>
            <div style={{ fontSize: '0.875rem', color: '#d1fae5', lineHeight: '1.6' }}>
              <p>✅ MetaMask wallet connection</p>
              <p>✅ Smart contracts deployed on Flare testnet</p>
              <p>✅ Real blockchain transactions (your $10 deposit)</p>
              <p>✅ Attempting to fetch real Aave/Compound rates from Ethereum</p>
              <p>✅ Real gas price monitoring</p>
            </div>
          </div>

          {/* Honest Limitations */}
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '16px',
            padding: '24px',
            textAlign: 'center'
          }}>
            <h3 style={{ color: '#ef4444', marginBottom: '16px' }}>
              ⚠️ Current Limitations (Being Honest)
            </h3>
            <div style={{ fontSize: '0.875rem', color: '#fecaca', lineHeight: '1.6' }}>
              <p>❌ Most DeFi APIs require paid subscriptions</p>
              <p>❌ Rate limiting on free APIs</p>
              <p>❌ Cross-chain routing not fully implemented</p>
              <p>❌ No real protocol integrations yet</p>
              <p>❌ Optimization logic needs real yield sources</p>
            </div>
          </div>

          {/* What's Next */}
          <div style={{
            background: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            borderRadius: '16px',
            padding: '24px',
            textAlign: 'center'
          }}>
            <h3 style={{ color: '#3b82f6', marginBottom: '16px' }}>
              🚀 To Make This 100% Real
            </h3>
            <div style={{ fontSize: '0.875rem', color: '#bfdbfe', lineHeight: '1.6' }}>
              <p>1. Get paid API access to DeFi protocols</p>
              <p>2. Implement real Aave/Compound contract interactions</p>
              <p>3. Build actual cross-chain bridges</p>
              <p>4. Add real yield aggregation logic</p>
              <p>5. Connect to real liquidity pools</p>
            </div>
          </div>
        </div>
      )}

      {!backendConnected && (
        <div style={{
          textAlign: 'center',
          marginTop: '40px',
          color: '#94a3b8'
        }}>
          <p>Backend offline - Cannot fetch real blockchain data</p>
          <button
            onClick={fetchRealData}
            style={{
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              fontSize: '1rem',
              borderRadius: '8px',
              cursor: 'pointer',
              marginTop: '16px'
            }}
          >
            🔄 Retry Connection
          </button>
        </div>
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
        <p><strong>Honest DeFi Autopilot</strong> - Real blockchain integration</p>
        <p style={{ marginTop: '8px', opacity: 0.7 }}>
          Built for EasyA x Flare Hackathon | No fake data, no simulations
        </p>
      </div>
    </div>
  );
};

export default HonestApp;
