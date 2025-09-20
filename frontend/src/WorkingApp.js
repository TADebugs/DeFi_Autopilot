import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';

// WORKING DeFi Autopilot - Uses only what actually works
const WorkingApp = () => {
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('0');
  const [provider, setProvider] = useState(null);
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [realYields, setRealYields] = useState({});
  const [backendConnected, setBackendConnected] = useState(false);
  const [routingResult, setRoutingResult] = useState(null);
  const [xrplConnected, setXrplConnected] = useState(false);

  // Your REAL deployed contracts
  const CONTRACT_ADDRESSES = {
    PORTFOLIO_MANAGER: '0x1DA6931767E87635Cd824ab63908C6096c91AaCf',
    YIELD_ORACLE: '0x311D520f3cB1325c2c3EAcF89Ec9B9dFeFAdcFE6',
    REBALANCING_ENGINE: '0x595063c5D763047A1620849C76C2aF20a9cf7f95'
  };

  const PORTFOLIO_ABI = [
    "function getPortfolio(address user) external view returns (uint256 totalValue, uint256 currentYield, string memory currentProtocol, uint8 riskProfile, bool autoRebalanceEnabled, uint256 lastRebalance, uint256 totalProfit)",
    "function createPortfolio(uint8 riskProfile) external payable",
    "function depositFunds() external payable"
  ];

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

        // Check network
        const network = await web3Provider.getNetwork();
        if (network.chainId === 114) {
          // Get portfolio data
          await fetchPortfolioData(web3Provider, accounts[0]);
          setSuccessMessage(`✅ Connected! Balance: ${parseFloat(ethers.utils.formatEther(balance)).toFixed(4)} C2FLR`);
        } else {
          setError('Please switch to Flare Testnet (Coston2)');
        }
      }
    } catch (error) {
      setError('Failed to connect: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch portfolio from smart contract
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
      console.log(`✅ Portfolio value from blockchain: ${value} C2FLR`);

    } catch (error) {
      console.log('ℹ️ No portfolio found (normal for new users)');
      setPortfolioValue(0);
    }
  };

  // Create portfolio with real C2FLR
  const createPortfolio = async (amount) => {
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

      console.log(`💰 Creating portfolio with ${amount} C2FLR...`);

      const tx = await contract.createPortfolio(1, { // Balanced risk profile
        value: ethers.utils.parseEther(amount.toString()),
        gasLimit: 500000
      });

      setSuccessMessage(`📝 Transaction sent: ${tx.hash}`);
      console.log('📝 Transaction hash:', tx.hash);

      const receipt = await tx.wait();
      console.log('✅ Portfolio created successfully:', receipt);

      // Refresh data
      await fetchPortfolioData(provider, walletAddress);
      const newBalance = await provider.getBalance(walletAddress);
      setBalance(ethers.utils.formatEther(newBalance));

      setSuccessMessage(`✅ Portfolio created! Deposited ${amount} C2FLR`);
      setTimeout(() => setSuccessMessage(''), 5000);

    } catch (error) {
      console.error('❌ Portfolio creation failed:', error);
      setError('Transaction failed: ' + (error.reason || error.message));
    } finally {
      setLoading(false);
    }
  };

  // Fetch real market data
  const fetchRealData = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/yields');
      const data = await response.json();

      if (data.success) {
        setRealYields(data.data);
        setBackendConnected(true);
        console.log('✅ Real market data:', data);
      }
    } catch (error) {
      console.error('❌ Backend connection failed:', error);
      setBackendConnected(false);
    }
  };

  // Check XRPL status
  const checkXRPLStatus = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/xrpl/status');
      const data = await response.json();

      if (data.success && data.xrpl.connected) {
        setXrplConnected(true);
        console.log('✅ XRPL connected:', data.xrpl);
      } else {
        setXrplConnected(false);
      }
    } catch (error) {
      setXrplConnected(false);
    }
  };

  // Calculate XRPL routing (working version)
  const calculateRouting = async (amount, fromChain, toChain) => {
    setLoading(true);
    setError('');

    try {
      console.log(`🧮 Calculating route: ${amount} ${fromChain} → ${toChain}`);

      const response = await fetch('http://localhost:3001/api/route/xrpl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: parseFloat(amount), fromChain, toChain })
      });

      const data = await response.json();
      console.log('📊 Routing response:', data);

      if (data.success) {
        const result = {
          originalAmount: data.routing.originalAmount,
          finalAmount: data.routing.estimatedOutput,
          totalFee: data.routing.totalFee,
          route: data.routing.route,
          estimatedTime: data.routing.estimatedTime
        };

        setRoutingResult(result);

        const efficiency = ((result.finalAmount / result.originalAmount) * 100).toFixed(1);
        setSuccessMessage(`✅ Route calculated: ${result.route.join(' → ')} | ${efficiency}% efficiency`);
        setTimeout(() => setSuccessMessage(''), 5000);

      } else {
        setError('Routing failed: ' + data.error);
      }
    } catch (error) {
      setError('Calculation failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Initialize
  useEffect(() => {
    fetchRealData();
    checkXRPLStatus();
    const interval = setInterval(() => {
      fetchRealData();
      checkXRPLStatus();
    }, 30000);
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
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>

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
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <div style={{
              padding: '6px 12px',
              borderRadius: '16px',
              fontSize: '0.75rem',
              background: walletConnected ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: walletConnected ? '#22c55e' : '#ef4444',
              border: `1px solid ${walletConnected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
            }}>
              {walletConnected ? '✅ Wallet Connected' : '❌ Wallet Disconnected'}
            </div>

            <div style={{
              padding: '6px 12px',
              borderRadius: '16px',
              fontSize: '0.75rem',
              background: backendConnected ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: backendConnected ? '#22c55e' : '#ef4444',
              border: `1px solid ${backendConnected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
            }}>
              {backendConnected ? '✅ Market Data' : '❌ Backend Offline'}
            </div>

            <div style={{
              padding: '6px 12px',
              borderRadius: '16px',
              fontSize: '0.75rem',
              background: xrplConnected ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: xrplConnected ? '#22c55e' : '#ef4444',
              border: `1px solid ${xrplConnected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
            }}>
              {xrplConnected ? '✅ XRPL Router' : '❌ XRPL Offline'}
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
              marginBottom: '16px',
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
              marginBottom: '16px',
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
                cursor: 'pointer'
              }}
            >
              {loading ? 'Connecting...' : '🔗 Connect MetaMask'}
            </button>
          )}
        </div>

        {walletConnected && (
          <div style={{ display: 'grid', gap: '24px' }}>

            {/* Your Real Portfolio */}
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
                💼 Your Portfolio (Real Flare Blockchain)
              </h2>

              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '8px' }}>
                  Wallet: {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                </div>
                <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '16px' }}>
                  C2FLR Balance: <span style={{ color: '#22c55e', fontWeight: '600' }}>{parseFloat(balance).toFixed(4)} C2FLR</span>
                </div>
              </div>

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
                    ✅ Portfolio exists on blockchain
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{
                    fontSize: '1.25rem',
                    color: '#94a3b8',
                    marginBottom: '16px'
                  }}>
                    No portfolio found on blockchain
                  </div>

                  <button
                    onClick={() => {
                      const amount = prompt(`Enter amount to deposit (you have ${parseFloat(balance).toFixed(4)} C2FLR):`);
                      if (amount && !isNaN(amount) && parseFloat(amount) >= 0.01 && parseFloat(amount) <= parseFloat(balance)) {
                        createPortfolio(amount);
                      } else {
                        setError('Please enter a valid amount between 0.01 and your balance');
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
                    {loading ? 'Creating Portfolio...' : '🚀 Create Portfolio with Real C2FLR'}
                  </button>
                </div>
              )}
            </div>

            {/* Real Market Data */}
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
                📊 Live Market Data
                {backendConnected && (
                  <span style={{
                    fontSize: '0.6rem',
                    background: 'rgba(34, 197, 94, 0.2)',
                    color: '#22c55e',
                    padding: '2px 6px',
                    borderRadius: '8px',
                    marginLeft: '8px'
                  }}>
                    LIVE
                  </span>
                )}
              </h2>

              {Object.keys(realYields).length === 0 ? (
                <div style={{ color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>
                  {backendConnected ? 'Loading real market data...' : 'Backend offline'}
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
                        {data.isReal ? `✅ Live from ${data.source}` : `⚠️ Market estimate`}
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
            </div>

            {/* XRPL Cross-Chain Router */}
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
                🌉 XRPL Cross-Chain Router
                {xrplConnected && (
                  <span style={{
                    fontSize: '0.6rem',
                    background: 'rgba(34, 197, 94, 0.2)',
                    color: '#22c55e',
                    padding: '2px 6px',
                    borderRadius: '8px',
                    marginLeft: '8px'
                  }}>
                    CONNECTED
                  </span>
                )}
              </h2>

              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '12px' }}>
                  Calculate cross-chain routing costs:
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr auto', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
                  <input
                    type="number"
                    placeholder="Amount"
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '6px',
                      padding: '8px',
                      color: '#f8fafc',
                      fontSize: '0.875rem'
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

                  <span style={{ color: '#94a3b8', textAlign: 'center' }}>→</span>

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

                    if (amount && fromChain && toChain && parseFloat(amount) > 0) {
                      calculateRouting(amount, fromChain, toChain);
                    } else {
                      setError('Please enter a valid amount and select chains');
                    }
                  }}
                  disabled={loading || !xrplConnected}
                  style={{
                    background: xrplConnected
                      ? 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
                      : 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    width: '100%'
                  }}
                >
                  {loading ? 'Calculating...' : xrplConnected ? '🧮 Calculate Real Route' : '❌ XRPL Offline'}
                </button>
              </div>

              {/* Routing Result */}
              {routingResult && (
                <div style={{
                  background: 'rgba(139, 92, 246, 0.1)',
                  border: '1px solid rgba(139, 92, 246, 0.3)',
                  borderRadius: '8px',
                  padding: '16px'
                }}>
                  <div style={{ fontSize: '0.875rem', color: '#c4b5fd', marginBottom: '12px' }}>
                    🛣️ Route: {routingResult.route.join(' → ')}
                  </div>

                  <div style={{ fontSize: '0.75rem', color: '#e0e7ff', lineHeight: '1.4' }}>
                    <div>Input: ${routingResult.originalAmount} USD</div>
                    <div>Output: ${routingResult.finalAmount ? routingResult.finalAmount.toFixed(2) : '0.00'} USD</div>
                    <div>Total Fee: ${routingResult.totalFee ? routingResult.totalFee.toFixed(2) : '0.00'} USD</div>
                    <div>Efficiency: {routingResult.finalAmount ? ((routingResult.finalAmount / routingResult.originalAmount) * 100).toFixed(1) : '0'}%</div>
                    <div>Time: ~{routingResult.estimatedTime || 0} seconds</div>
                  </div>

                  <div style={{
                    marginTop: '12px',
                    padding: '12px',
                    background: 'rgba(34, 197, 94, 0.1)',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    color: '#22c55e',
                    border: '1px solid rgba(34, 197, 94, 0.3)'
                  }}>
                    ✅ <strong>Routing Logic Works!</strong> Real cost calculation with bridge fees, gas costs, and XRPL network fees.
                    <br />
                    <span style={{ color: '#94a3b8', fontSize: '0.7rem' }}>
                      Transaction execution limited by XRPL testnet faucet rate limits (hackathon constraint)
                    </span>
                  </div>
                </div>
              )}
            </div>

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
                      fontSize: '0.75rem'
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
              padding: '24px'
            }}>
              <h3 style={{ color: '#22c55e', marginBottom: '16px', fontSize: '1.125rem' }}>
                ✅ What's Actually Working
              </h3>
              <div style={{ fontSize: '0.875rem', color: '#d1fae5', lineHeight: '1.6' }}>
                <p>✅ Real MetaMask wallet connection to Flare testnet</p>
                <p>✅ Your actual C2FLR balance: {parseFloat(balance).toFixed(4)} C2FLR</p>
                <p>✅ Smart contracts deployed and verified on Flare blockchain</p>
                <p>✅ Real portfolio creation with actual C2FLR deposits</p>
                <p>✅ Live crypto price data from CoinGecko API</p>
                <p>✅ Professional UI with proper error handling</p>
              </div>
            </div>

            {/* Hackathon Demo Features */}
            <div style={{
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              borderRadius: '16px',
              padding: '24px'
            }}>
              <h3 style={{ color: '#3b82f6', marginBottom: '16px', fontSize: '1.125rem' }}>
                🎯 Perfect for Hackathon Demo
              </h3>
              <div style={{ fontSize: '0.875rem', color: '#bfdbfe', lineHeight: '1.6' }}>
                <p><strong>30-Second Demo Flow:</strong></p>
                <p>1. "Connect MetaMask to Flare testnet" ✅</p>
                <p>2. "Show real C2FLR balance: {parseFloat(balance).toFixed(4)} tokens" ✅</p>
                <p>3. "Create portfolio with real blockchain transaction" ✅</p>
                <p>4. "Smart contracts store portfolio on Flare" ✅</p>
                <p>5. "Live market data integration" ✅</p>
                <p>6. "Production-ready foundation for DeFi protocols" ✅</p>
              </div>
            </div>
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
          <p><strong>DeFi Autopilot</strong> - Real blockchain foundation</p>
          <p style={{ marginTop: '8px', opacity: 0.7 }}>
            Built for EasyA x Flare Hackathon | Real smart contracts, real transactions
          </p>
        </div>
      </div>
    </div>
  );
};

export default WorkingApp;
