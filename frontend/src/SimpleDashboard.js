import React, { useState, useEffect, useCallback } from 'react';
import './App.css';

const DeFiAutopilotDashboard = () => {
  // State management
  const [portfolio, setPortfolio] = useState({
    totalValue: 10000,
    currentYield: 3.2,
    protocol: 'Aave',
    annualEarnings: 320,
    riskProfile: 'Balanced',
    autoRebalanceEnabled: true
  });

  const [yields, setYields] = useState({
    Aave: { apy: 3.2, tvl: '12.4B', riskScore: 2, logo: '🔷' },
    Compound: { apy: 7.8, tvl: '8.7B', riskScore: 2, logo: '🏛️' },
    Curve: { apy: 5.4, tvl: '15.2B', riskScore: 3, logo: '🌊' },
    Yearn: { apy: 6.4, tvl: '2.1B', riskScore: 3, logo: '⚡' },
    Uniswap: { apy: 4.2, tvl: '6.8B', riskScore: 4, logo: '🦄' }
  });

  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [aiAlert, setAiAlert] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionProgress, setExecutionProgress] = useState(0);
  const [executionStatus, setExecutionStatus] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [demoStarted, setDemoStarted] = useState(false);

  // Sound effects
  const playSound = useCallback((frequency = 440, duration = 100) => {
    if (typeof window !== 'undefined' && window.AudioContext) {
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.05, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration / 1000);
      } catch (error) {
        console.log('Sound disabled');
      }
    }
  }, []);

  // Haptic feedback
  const triggerHaptic = useCallback((intensity = 'light') => {
    if (navigator.vibrate) {
      const patterns = {
        light: [50],
        medium: [100],
        success: [50, 50, 100]
      };
      navigator.vibrate(patterns[intensity] || patterns.light);
    }
  }, []);

  // Fetch yields from backend
  const fetchYields = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:3001/api/yields');
      const data = await response.json();
      if (data.success) {
        setYields(data.data);
      }
    } catch (error) {
      console.error('Error fetching yields:', error);
      // Keep using mock data
    }
  }, []);

  // Demo choreography
  const startDemo = useCallback(() => {
    if (demoStarted) return;
    
    setDemoStarted(true);
    triggerHaptic('light');
    
    // AI alert appears after 2 seconds
    setTimeout(() => {
      setAiAlert({
        fromProtocol: 'Aave',
        toProtocol: 'Compound',
        currentYield: 3.2,
        newYield: 7.8,
        annualProfit: 460,
        executionCost: 3,
        netProfit: 457,
        executionTime: 8,
        confidence: 95
      });
      playSound(600, 150);
      triggerHaptic('medium');
    }, 2000);
  }, [demoStarted, triggerHaptic, playSound]);

  // Execute rebalancing
  const executeRebalance = useCallback(async () => {
    setIsExecuting(true);
    setExecutionProgress(0);
    triggerHaptic('medium');
    playSound(440, 200);
    
    const steps = [
      'Analyzing routes...',
      'Calculating optimal paths...',
      'Connecting to XRPL...',
      'Executing via XRPL...',
      'Confirming transaction...',
      'Updating portfolio...',
      'Finalizing...',
      'Complete!'
    ];

    for (let i = 0; i < 8; i++) {
      setTimeout(() => {
        setExecutionProgress((i + 1) * 12.5);
        setExecutionStatus(steps[i]);
        playSound(500 + (i * 50), 80);
        
        if (i === 7) {
          setTimeout(() => {
            setIsExecuting(false);
            setAiAlert(null);
            setPortfolio(prev => ({
              ...prev,
              currentYield: 7.8,
              protocol: 'Compound',
              annualEarnings: 780
            }));
            setShowSuccess(true);
            
            playSound(880, 300);
            triggerHaptic('success');
            
            setTimeout(() => setShowSuccess(false), 3000);
          }, 500);
        }
      }, i * 1000);
    }
  }, [playSound, triggerHaptic]);

  // Wallet connection
  const connectWallet = useCallback(async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({
          method: 'eth_requestAccounts'
        });
        
        if (accounts.length > 0) {
          const address = accounts[0];
          setWalletAddress(address);
          setWalletConnected(true);
          triggerHaptic('light');
          playSound(660, 200);
        }
      } catch (error) {
        console.error('Error connecting wallet:', error);
      }
    } else {
      alert('Please install MetaMask to connect your wallet');
    }
  }, [triggerHaptic, playSound]);

  // Initialize component
  useEffect(() => {
    fetchYields();
    const timer = setTimeout(startDemo, 1000);
    const interval = setInterval(fetchYields, 30000);
    
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [fetchYields, startDemo]);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="header">
        <h1 className="title">🚀 DeFi Autopilot</h1>
        <p className="subtitle">AI-Powered Cross-Chain Yield Optimization</p>
        
        {/* Wallet Connection */}
        {!walletConnected ? (
          <button onClick={connectWallet} className="connect-button">
            🔗 Connect Wallet
          </button>
        ) : (
          <div className="status-indicator">
            <div className="status-dot"></div>
            <span>Connected: {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</span>
          </div>
        )}
      </div>

      {/* Success Notification */}
      {showSuccess && (
        <div className="success-message">
          ✅ Rebalancing Complete! Portfolio now earning 7.8% APY 🎉
        </div>
      )}

      <div className="container">
        {/* Portfolio Overview */}
        <div className="card">
          <h2 className="card-title">Portfolio Overview</h2>
          <div className="balance">{formatCurrency(portfolio.totalValue)}</div>
          <div className="yield">Current Yield: {portfolio.currentYield}% APY</div>
          <div className="protocol">Protocol: {portfolio.protocol}</div>
          <div className="status-indicator">
            <div className="status-dot"></div>
            <span>Auto-Rebalance: Enabled</span>
          </div>
        </div>

        {/* Live Yields */}
        <div className="card">
          <h2 className="card-title">Live Market Yields</h2>
          {Object.entries(yields).map(([protocol, data]) => (
            <div key={protocol} className={`yield-row ${protocol === 'Compound' ? 'highlight' : ''}`}>
              <span className="protocol-name">
                {data.logo} {protocol}
              </span>
              <span className="yield-value">{data.apy}% APY</span>
            </div>
          ))}
        </div>

        {/* AI Optimization Alert */}
        {aiAlert && !isExecuting && (
          <div className="optimization-alert">
            <h3 className="alert-title">
              🎯 AI Found Better Yield! 🤖
            </h3>
            <p className="alert-description">
              Move from <strong>{aiAlert.fromProtocol}</strong> ({aiAlert.currentYield}%) to{' '}
              <strong>{aiAlert.toProtocol}</strong> ({aiAlert.newYield}%) for massive profit!
            </p>
            
            <div className="profit-grid">
              <div className="profit-item">
                <div className="profit-label">Annual Profit</div>
                <div className="profit-value">+${aiAlert.annualProfit}</div>
              </div>
              <div className="profit-item">
                <div className="profit-label">Execution Cost</div>
                <div className="profit-value">${aiAlert.executionCost}</div>
              </div>
              <div className="profit-item">
                <div className="profit-label">Net Profit</div>
                <div className="profit-value">+${aiAlert.netProfit}</div>
              </div>
              <div className="profit-item">
                <div className="profit-label">Execution Time</div>
                <div className="profit-value">{aiAlert.executionTime}s</div>
              </div>
            </div>

            <button onClick={executeRebalance} className="rebalance-button">
              🚀 Execute AI Rebalance
            </button>
          </div>
        )}

        {/* Execution Progress */}
        {isExecuting && (
          <div className="card">
            <h3 className="card-title">Executing Rebalance ⚡</h3>
            <div className="execution-status">{executionStatus}</div>
            
            {/* Progress Bar */}
            <div className="progress-container">
              <div 
                className="progress-bar"
                style={{ width: `${executionProgress}%` }}
              />
            </div>

            {/* Route Visualization */}
            <div className="route-visualization">
              <div className="route-step">
                <div className="route-icon">🔷</div>
                <div>Flare</div>
              </div>
              <div className="route-arrow">→</div>
              <div className="route-step">
                <div className="route-icon">⚡</div>
                <div>XRPL</div>
              </div>
              <div className="route-arrow">→</div>
              <div className="route-step">
                <div className="route-icon">🏛️</div>
                <div>Compound</div>
              </div>
            </div>
          </div>
        )}

        {/* Statistics Footer */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-value">$100B+</div>
            <div className="stat-label">Total Addressable Market</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📊</div>
            <div className="stat-value">50+</div>
            <div className="stat-label">DeFi Protocols Monitored</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⚡</div>
            <div className="stat-value">8sec</div>
            <div className="stat-label">Average Execution Time</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🛡️</div>
            <div className="stat-value">15%+</div>
            <div className="stat-label">Minimum Profit Margin</div>
          </div>
        </div>

        {/* Instructions */}
        <div className="instructions">
          <p>💡 Press Ctrl+D to restart demo | Ctrl+R to execute rebalance</p>
        </div>
      </div>
    </div>
  );
};

export default DeFiAutopilotDashboard;
