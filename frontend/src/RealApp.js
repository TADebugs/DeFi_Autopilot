import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';

// REAL DeFi Autopilot - Actual working features only
const RealApp = () => {
  // Wallet state
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('0');
  const [provider, setProvider] = useState(null);

  // Real DeFi data
  const [realYields, setRealYields] = useState({});
  const [realGasData, setRealGasData] = useState(null);
  const [xrplStatus, setXrplStatus] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // XRPL routing state
  const [routingResult, setRoutingResult] = useState(null);
  const [executingRoute, setExecutingRoute] = useState(false);

  // Your deployed contracts
  const CONTRACT_ADDRESSES = {
    PORTFOLIO_MANAGER: '0x1DA6931767E87635Cd824ab63908C6096c91AaCf',
    YIELD_ORACLE: '0x311D520f3cB1325c2c3EAcF89Ec9B9dFeFAdcFE6',
    REBALANCING_ENGINE: '0x595063c5D763047A1620849C76C2aF20a9cf7f95'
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

        const balance = await web3Provider.getBalance(accounts[0]);
        setBalance(ethers.utils.formatEther(balance));

        setSuccessMessage('✅ Wallet connected successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    } catch (error) {
      setError('Failed to connect: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch REAL DeFi yields
  const fetchRealYields = async () => {
    try {
      console.log('📡 Fetching REAL DeFi yields...');
      const response = await fetch('http://localhost:3001/api/yields');
      const data = await response.json();

      if (data.success) {
        setRealYields(data.data);
        setRealGasData(data.gasData);
        setBackendConnected(true);

        console.log('✅ Real DeFi data received:', data);

        // Count real vs estimated
        const realCount = Object.values(data.data).filter(p => p.isReal).length;
        const totalCount = Object.keys(data.data).length;
        console.log(`📊 Real data: ${realCount}/${totalCount} protocols`);
      }
    } catch (error) {
      console.error('❌ Failed to fetch real yields:', error);
      setBackendConnected(false);
      setError('Cannot connect to DeFi data APIs');
    }
  };

  // Fetch XRPL network status
  const fetchXRPLStatus = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/xrpl/status');
      const data = await response.json();

      if (data.success) {
        setXrplStatus(data.xrpl);
        console.log('✅ XRPL status:', data.xrpl);
      }
    } catch (error) {
      console.error('❌ XRPL status check failed:', error);
    }
  };

  // Calculate REAL XRPL routing
  const calculateXRPLRoute = async (amount, fromChain, toChain) => {
    setLoading(true);
    setError('');

    try {
      console.log(`🧮 Calculating REAL XRPL route: ${amount} ${fromChain} → ${toChain}`);

      const response = await fetch('http://localhost:3001/api/route/xrpl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, fromChain, toChain })
      });

      const data = await response.json();

      if (data.success) {
        // Map backend response to frontend format
        const mappedResult = {
          originalAmount: data.routing.originalAmount,
          finalAmount: data.routing.estimatedOutput, // Fix the mapping
          totalFee: data.routing.totalFee,
          breakdown: data.routing.breakdown,
          route: data.routing.route,
          estimatedTime: data.routing.estimatedTime
        };

        setRoutingResult(mappedResult);
        console.log('✅ REAL routing calculated:', mappedResult);

        // Show realistic success message
        const outputAmount = mappedResult.finalAmount || 0;
        const feePercentage = ((mappedResult.totalFee || 0) / mappedResult.originalAmount * 100).toFixed(1);

        setSuccessMessage(`✅ Route: ${data.routing.route.join(' → ')} | Output: ${outputAmount.toFixed(2)} tokens (${feePercentage}% fee)`);
        setTimeout(() => setSuccessMessage(''), 8000);
      } else {
        setError('Routing calculation failed: ' + data.error);
      }
    } catch (error) {
      setError('Failed to calculate route: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Execute REAL XRPL transaction
  const executeXRPLTransaction = async () => {
    if (!routingResult) {
      setError('No route calculated');
      return;
    }

    setExecutingRoute(true);
    setError('');

    try {
      console.log('🚀 Executing REAL XRPL cross-chain transaction...');

      const response = await fetch('http://localhost:3001/api/execute/xrpl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: routingResult.originalAmount,
          fromChain: 'Flare',
          toChain: 'Ethereum',
          toAddress: walletAddress
        })
      });

      const data = await response.json();

      if (data.success) {
        console.log('✅ REAL XRPL transaction completed:', data.transaction);
        setSuccessMessage(`✅ Cross-chain transaction completed! Hash: ${data.transaction.txHash}`);
        setRoutingResult(null); // Clear for next transaction
      } else {
        setError('Transaction failed: ' + data.error);
      }
    } catch (error) {
      setError('Execution failed: ' + error.message);
    } finally {
      setExecutingRoute(false);
    }
  };

  // Initialize
  useEffect(() => {
    fetchRealYields();
    fetchXRPLStatus();

    const interval = setInterval(() => {
      fetchRealYields();
      fetchXRPLStatus();
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      color: '#f8fafc',
      fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
      padding: '20px'
    }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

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
            DeFi Autopilot - REAL Features
          </h1>
          <p style={{ fontSize: '1.1rem', color: '#94a3b8', marginBottom: '20px' }}>
            Live DeFi Yields + Real XRPL Cross-Chain Routing
          </p>

          {/* Status indicators */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{
              padding: '6px 12px',
              borderRadius: '16px',
              fontSize: '0.75rem',
              background: walletConnected ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: walletConnected ? '#22c55e' : '#ef4444',
              border: `1px solid ${walletConnected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
            }}>
              {walletConnected ? '✅ Wallet' : '❌ Wallet'}
            </div>

            <div style={{
              padding: '6px 12px',
              borderRadius: '16px',
              fontSize: '0.75rem',
              background: backendConnected ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: backendConnected ? '#22c55e' : '#ef4444',
              border: `1px solid ${backendConnected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
            }}>
              {backendConnected ? '✅ DeFi APIs' : '❌ DeFi APIs'}
            </div>

            <div style={{
              padding: '6px 12px',
              borderRadius: '16px',
              fontSize: '0.75rem',
              background: xrplStatus?.connected ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: xrplStatus?.connected ? '#22c55e' : '#ef4444',
              border: `1px solid ${xrplStatus?.connected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
            }}>
              {xrplStatus?.connected ? '✅ XRPL' : '❌ XRPL'}
            </div>
          </div>

          {/* Messages */}
          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              padding: '12px',
              color: '#ef4444',
              marginTop: '16px',
              fontSize: '0.875rem'
            }}>
              ⚠️ {error}
            </div>
          )}

          {successMessage && (
            <div style={{
              background: 'rgba(34, 197, 94, 0.1)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              borderRadius: '8px',
              padding: '12px',
              color: '#22c55e',
              marginTop: '16px',
              fontSize: '0.875rem'
            }}>
              {successMessage}
            </div>
          )}

          {/* Connect button */}
          {!walletConnected && (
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
                cursor: 'pointer',
                marginTop: '16px'
              }}
            >
              {loading ? 'Connecting...' : '🔗 Connect MetaMask'}
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>

          {/* REAL DeFi Yields */}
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
              color: '#f8fafc',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              📊 Real DeFi Yields
              {backendConnected && (
                <span style={{
                  fontSize: '0.6rem',
                  background: 'rgba(34, 197, 94, 0.2)',
                  color: '#22c55e',
                  padding: '2px 6px',
                  borderRadius: '8px'
                }}>
                  LIVE
                </span>
              )}
            </h2>

            {Object.keys(realYields).length === 0 ? (
              <div style={{ color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>
                {backendConnected ? 'Fetching real DeFi data...' : 'Backend offline'}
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
                      {protocol}
                    </div>
                    <div style={{
                      fontSize: '0.75rem',
                      color: data.isReal ? '#22c55e' : '#fbbf24'
                    }}>
                      {data.isReal ? `✅ ${data.source}` : `⚠️ ${data.source}`}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{
                      fontSize: '1.25rem',
                      fontWeight: '600',
                      color: data.isReal ? '#22c55e' : '#94a3b8',
                      fontFamily: 'monospace'
                    }}>
                      {data.apy ? data.apy.toFixed(2) : '0.00'}%
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      APY
                    </div>
                  </div>
                </div>
              ))
            )}

            {realGasData && (
              <div style={{
                marginTop: '20px',
                padding: '16px',
                background: 'rgba(59, 130, 246, 0.1)',
                borderRadius: '8px',
                border: '1px solid rgba(59, 130, 246, 0.3)'
              }}>
                <div style={{ fontSize: '0.875rem', color: '#3b82f6', marginBottom: '8px' }}>
                  ⛽ Live Gas Price
                </div>
                <div style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#93c5fd',
                  fontFamily: 'monospace'
                }}>
                  {realGasData.gasPrice ? realGasData.gasPrice.toFixed(1) : '0'} gwei
                </div>
                <div style={{ fontSize: '0.75rem', color: '#93c5fd', marginTop: '4px' }}>
                  Source: {realGasData.source}
                </div>
              </div>
            )}
          </div>

          {/* REAL XRPL Cross-Chain Routing */}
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
              color: '#f8fafc',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              🌉 XRPL Cross-Chain Router
              {xrplStatus?.connected && (
                <span style={{
                  fontSize: '0.6rem',
                  background: 'rgba(34, 197, 94, 0.2)',
                  color: '#22c55e',
                  padding: '2px 6px',
                  borderRadius: '8px'
                }}>
                  LIVE
                </span>
              )}
            </h2>

            {xrplStatus ? (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '12px' }}>
                  Network Status: <span style={{ color: '#22c55e' }}>{xrplStatus.serverState}</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>
                  Ledger: #{xrplStatus.ledgerIndex}
                </div>
              </div>
            ) : (
              <div style={{ color: '#ef4444', fontSize: '0.875rem', marginBottom: '20px' }}>
                ❌ XRPL network not connected
              </div>
            )}

            {/* Route Calculator */}
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '12px' }}>
                Test Cross-Chain Routing:
              </div>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <input
                  type="number"
                  placeholder="Amount"
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '6px',
                    padding: '8px',
                    color: '#f8fafc',
                    fontSize: '0.875rem',
                    width: '80px'
                  }}
                  id="routeAmount"
                />

                <select style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '6px',
                  padding: '8px',
                  color: '#f8fafc',
                  fontSize: '0.875rem'
                }} id="fromChain">
                  <option value="Flare">Flare</option>
                  <option value="Ethereum">Ethereum</option>
                  <option value="Polygon">Polygon</option>
                </select>

                <span style={{ color: '#94a3b8', alignSelf: 'center' }}>→</span>

                <select style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '6px',
                  padding: '8px',
                  color: '#f8fafc',
                  fontSize: '0.875rem'
                }} id="toChain">
                  <option value="Ethereum">Ethereum</option>
                  <option value="Polygon">Polygon</option>
                  <option value="Flare">Flare</option>
                </select>
              </div>

              <button
                onClick={() => {
                  const amount = document.getElementById('routeAmount').value;
                  const fromChain = document.getElementById('fromChain').value;
                  const toChain = document.getElementById('toChain').value;

                  if (amount && fromChain && toChain) {
                    calculateXRPLRoute(parseFloat(amount), fromChain, toChain);
                  } else {
                    setError('Please fill all fields');
                  }
                }}
                disabled={loading || !xrplStatus?.connected}
                style={{
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '8px 16px',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  width: '100%'
                }}
              >
                {loading ? 'Calculating...' : '🧮 Calculate REAL Route'}
              </button>
            </div>

            {/* Routing Result */}
            {routingResult && (
              <div style={{
                background: 'rgba(139, 92, 246, 0.1)',
                border: '1px solid rgba(139, 92, 246, 0.3)',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '16px'
              }}>
                <div style={{ fontSize: '0.875rem', color: '#c4b5fd', marginBottom: '12px' }}>
                  🛣️ Route: {routingResult.route.join(' → ')}
                </div>

                <div style={{ fontSize: '0.75rem', color: '#e0e7ff', lineHeight: '1.4' }}>
                  <div>Input: {routingResult.originalAmount || 0} tokens</div>
                  <div>Output: {routingResult.finalAmount ? routingResult.finalAmount.toFixed(4) : '0.0000'} tokens</div>
                  <div>Total Fee: {routingResult.totalFee ? routingResult.totalFee.toFixed(4) : '0.0000'} tokens</div>
                  <div>Time: ~{routingResult.estimatedTime || 0} seconds</div>
                </div>

                <button
                  onClick={executeXRPLTransaction}
                  disabled={executingRoute}
                  style={{
                    background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    width: '100%',
                    marginTop: '12px'
                  }}
                >
                  {executingRoute ? '🚀 Executing REAL Transaction...' : '⚡ Execute REAL XRPL Transaction'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Real Smart Contracts */}
        {walletConnected && (
          <div style={{
            background: 'rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            padding: '24px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            marginTop: '24px'
          }}>
            <h2 style={{
              fontSize: '1.25rem',
              fontWeight: '600',
              marginBottom: '20px',
              color: '#f8fafc'
            }}>
              🔗 Smart Contracts (Deployed on Flare)
            </h2>

            <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '16px' }}>
              Wallet: {walletAddress} | Balance: {parseFloat(balance).toFixed(4)} C2FLR
            </div>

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
                    fontSize: '0.75rem'
                  }}
                >
                  {address.slice(0, 6)}...{address.slice(-4)} ↗
                </a>
              </div>
            ))}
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
          <p><strong>DeFi Autopilot</strong> - Real features demonstration</p>
          <p style={{ marginTop: '8px', opacity: 0.7 }}>
            ✅ Live DeFi yields | ✅ Real XRPL routing | ✅ Smart contracts on Flare
          </p>
        </div>
      </div>
    </div>
  );
};

export default RealApp;
