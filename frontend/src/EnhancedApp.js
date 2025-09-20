import React, { useState, useEffect, useCallback, useReducer } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, TrendingUp, Zap, Shield, Wallet, ChevronRight, CheckCircle, ArrowRight, DollarSign, Activity, Globe, Info } from 'lucide-react';
import Confetti from 'react-confetti';

// Enhanced demo state management
const demoReducer = (state, action) => {
  switch (action.type) {
    case 'START_DEMO':
      return { ...state, phase: 'portfolio-display', step: 1, demoActive: true };
    case 'AI_DETECTION':
      return { ...state, phase: 'ai-discovery', step: 2, aiAlert: action.payload };
    case 'EXECUTE_REBALANCE':
      return { ...state, phase: 'execution', step: 4, executing: true, progress: 0 };
    case 'UPDATE_PROGRESS':
      return { ...state, progress: action.payload.progress, status: action.payload.status };
    case 'EXECUTION_COMPLETE':
      return {
        ...state,
        phase: 'results',
        step: 5,
        executing: false,
        portfolio: action.payload.newPortfolio,
        showSuccess: true
      };
    case 'RESET_DEMO':
      return {
        ...state,
        phase: 'idle',
        step: 0,
        demoActive: false,
        executing: false,
        showSuccess: false,
        aiAlert: null
      };
    default:
      return state;
  }
};

// Sound and haptic feedback
const useSoundEffects = () => {
  const playSound = useCallback((type, frequency = 440, duration = 100) => {
    if (typeof window !== 'undefined' && window.AudioContext) {
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.05, audioContext.currentTime); // Quieter for demo
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration / 1000);
      } catch (error) {
        console.log('Sound disabled or not supported');
      }
    }
  }, []);

  const triggerHaptic = useCallback((intensity = 'light') => {
    if (navigator.vibrate) {
      const patterns = {
        light: [50],
        medium: [100],
        strong: [200],
        success: [50, 50, 100]
      };
      navigator.vibrate(patterns[intensity] || patterns.light);
    }
  }, []);

  return { playSound, triggerHaptic };
};

// Mobile optimization
const useMobileOptimization = () => {
  const [isMobile, setIsMobile] = useState(false);
  const [touchDevice, setTouchDevice] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      setTouchDevice('ontouchstart' in window);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return { isMobile, touchDevice };
};

// Animated number component
const AnimatedNumber = ({ value, prefix = '$', suffix = '', duration = 1500 }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const increment = value / (duration / 50);
    const timer = setInterval(() => {
      setDisplayValue(prev => {
        const next = prev + increment;
        return next >= value ? value : next;
      });
    }, 50);

    return () => clearInterval(timer);
  }, [value, duration]);

  return (
    <span>
      {prefix}{Math.round(displayValue).toLocaleString()}{suffix}
    </span>
  );
};

const DeFiAutopilotDashboard = () => {
  // Enhanced state management
  const [demoState, dispatch] = useReducer(demoReducer, {
    phase: 'idle',
    step: 0,
    demoActive: false,
    executing: false,
    progress: 0,
    status: '',
    showSuccess: false,
    aiAlert: null,
    portfolio: {
      totalValue: 10000,
      currentYield: 3.2,
      protocol: 'Aave',
      annualEarnings: 320,
      riskProfile: 'Balanced',
      autoRebalanceEnabled: true
    }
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
  const [showTechnicalStats, setShowTechnicalStats] = useState(false);
  const [showDemoControls, setShowDemoControls] = useState(false);
  const [error, setError] = useState(null);

  // Enhanced hooks
  const { playSound, triggerHaptic } = useSoundEffects();
  const { isMobile, touchDevice } = useMobileOptimization();

  // Enhanced API integration
  const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  const fetchYields = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/yields`);
      const data = await response.json();
      if (data.success) {
        setYields(data.data);
        setError(null);
      }
    } catch (error) {
      console.error('Error fetching yields:', error);
      setError('Using demo data');
      setTimeout(() => setError(null), 3000);
    }
  }, [API_BASE]);

  // Enhanced demo choreography
  const startDemo = useCallback(() => {
    if (demoState.demoActive) return;

    dispatch({ type: 'START_DEMO' });
    triggerHaptic('light');

    // Step 2: AI alert appears after 2 seconds
    setTimeout(() => {
      dispatch({
        type: 'AI_DETECTION',
        payload: {
          fromProtocol: 'Aave',
          toProtocol: 'Compound',
          currentYield: 3.2,
          newYield: 7.8,
          annualProfit: 460,
          executionCost: 3,
          netProfit: 457,
          executionTime: 8,
          confidence: 95
        }
      });
      playSound('notification', 600, 150);
      triggerHaptic('medium');
    }, 2000);
  }, [demoState.demoActive, triggerHaptic, playSound]);

  // Enhanced execution with sound and haptics
  const executeRebalance = useCallback(async () => {
    dispatch({ type: 'EXECUTE_REBALANCE' });
    triggerHaptic('medium');
    playSound('start', 440, 200);

    const steps = [
      { status: 'Analyzing routes...', sound: 500 },
      { status: 'Calculating optimal paths...', sound: 550 },
      { status: 'Connecting to XRPL...', sound: 600 },
      { status: 'Executing via XRPL...', sound: 650 },
      { status: 'Confirming transaction...', sound: 700 },
      { status: 'Updating portfolio...', sound: 750 },
      { status: 'Finalizing...', sound: 800 },
      { status: 'Complete!', sound: 880 }
    ];

    for (let i = 0; i < 8; i++) {
      setTimeout(() => {
        const progress = (i + 1) * 12.5;
        dispatch({
          type: 'UPDATE_PROGRESS',
          payload: { progress, status: steps[i].status }
        });

        // Subtle sound feedback
        playSound('progress', steps[i].sound, 80);

        if (i === 7) {
          setTimeout(() => {
            dispatch({
              type: 'EXECUTION_COMPLETE',
              payload: {
                newPortfolio: {
                  ...demoState.portfolio,
                  currentYield: 7.8,
                  protocol: 'Compound',
                  annualEarnings: 780
                }
              }
            });

            playSound('success', 880, 300);
            triggerHaptic('success');

            setTimeout(() => {
              dispatch({ type: 'RESET_DEMO' });
            }, 4000);
          }, 500);
        }
      }, i * 1000);
    }
  }, [demoState.portfolio, playSound, triggerHaptic]);

  // Enhanced wallet connection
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
          playSound('connect', 660, 200);
        }
      } catch (error) {
        console.error('Error connecting wallet:', error);
        alert('Failed to connect wallet: ' + error.message);
      }
    } else {
      alert('Please install MetaMask to connect your wallet');
    }
  }, [triggerHaptic, playSound]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        setShowDemoControls(!showDemoControls);
      }
      if (e.ctrlKey && e.key === 'r') {
        e.preventDefault();
        executeRebalance();
      }
      if (e.ctrlKey && e.key === 'd') {
        e.preventDefault();
        startDemo();
      }
      if (e.ctrlKey && e.key === 't') {
        e.preventDefault();
        setShowTechnicalStats(!showTechnicalStats);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [showDemoControls, showTechnicalStats, executeRebalance, startDemo]);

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

  return (
    <div className={`min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 text-white ${touchDevice ? 'touch-optimized' : ''
      }`}>
      {/* Confetti on success */}
      {demoState.showSuccess && (
        <Confetti
          width={window.innerWidth}
          height={window.innerHeight}
          recycle={false}
          numberOfPieces={100}
          gravity={0.3}
        />
      )}

      {/* Performance Monitor */}
      {showTechnicalStats && (
        <motion.div
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          className="fixed top-4 right-4 bg-black/80 backdrop-blur-md p-3 rounded-xl text-xs text-white/80 z-50 border border-white/20"
        >
          <div className="text-white/60 mb-2">🔧 Technical Metrics</div>
          <div className="space-y-1">
            <div>API: <span className="text-green-400">45ms</span></div>
            <div>AI Decision: <span className="text-blue-400">120ms</span></div>
            <div>Route Calc: <span className="text-purple-400">80ms</span></div>
            <div>Status: <span className="text-green-400">Optimal</span></div>
          </div>
        </motion.div>
      )}

      {/* Demo Controls */}
      <AnimatePresence>
        {showDemoControls && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed bottom-4 right-4 bg-black/90 p-4 rounded-xl text-xs space-y-2 z-50 border border-white/20"
          >
            <div className="text-white/60 mb-2">Demo Controls (Ctrl+Shift+D)</div>
            <button
              onClick={() => dispatch({ type: 'RESET_DEMO' })}
              className="block w-full text-left hover:text-green-400 p-1 rounded"
            >
              Reset Demo Flow
            </button>
            <button
              onClick={executeRebalance}
              className="block w-full text-left hover:text-blue-400 p-1 rounded"
            >
              Execute Rebalance
            </button>
            <button
              onClick={() => setShowTechnicalStats(!showTechnicalStats)}
              className="block w-full text-left hover:text-purple-400 p-1 rounded"
            >
              Toggle Tech Stats
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Notification */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-yellow-500/90 backdrop-blur-md px-6 py-3 rounded-xl border border-yellow-400/30 z-50"
          >
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="container mx-auto px-6 py-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center mb-8"
        >
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
              DeFi Autopilot
            </h1>
            <p className="text-purple-200 mt-1">AI-Powered Cross-Chain Yield Optimization</p>
          </div>

          {/* Enhanced Wallet Connection */}
          <div className="flex items-center space-x-4">
            {!walletConnected ? (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={connectWallet}
                className="flex items-center space-x-2 px-6 py-3 bg-white/10 backdrop-blur-md rounded-xl border border-white/20 hover:bg-white/20 transition-all duration-300"
              >
                <Wallet className="w-5 h-5" />
                <span>Connect Wallet</span>
              </motion.button>
            ) : (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="flex items-center space-x-3 px-4 py-2 bg-green-500/20 backdrop-blur-md rounded-xl border border-green-400/30"
              >
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-sm">
                  {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                </span>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Success Notification */}
        <AnimatePresence>
          {demoState.showSuccess && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: -50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -50 }}
              className="fixed top-20 right-6 z-50 flex items-center space-x-3 px-6 py-4 bg-green-500/90 backdrop-blur-md rounded-xl border border-green-400/30"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 0.6 }}
              >
                <CheckCircle className="w-6 h-6 text-green-200" />
              </motion.div>
              <div>
                <div className="font-semibold">Rebalancing Complete! 🎉</div>
                <div className="text-sm text-green-200">Portfolio now earning 7.8% APY</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Dashboard Grid */}
        <div className={`grid gap-8 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-3'}`}>
          {/* Portfolio Overview */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 relative overflow-hidden">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Portfolio Overview</h2>
                  <p className="text-white/70">Your DeFi investments, optimized by AI</p>
                </div>
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="flex items-center space-x-2 px-3 py-1 bg-green-500/20 rounded-full"
                >
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-sm text-green-200">Auto-Rebalance On</span>
                </motion.div>
              </div>

              {/* Hero Numbers */}
              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <div className="text-center">
                  <motion.div
                    key={demoState.portfolio.totalValue}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    className="text-4xl font-bold text-transparent bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text mb-2"
                  >
                    <AnimatedNumber value={demoState.portfolio.totalValue} />
                  </motion.div>
                  <div className="text-white/60">Total Portfolio Value</div>
                </div>

                <div className="text-center">
                  <motion.div
                    key={demoState.portfolio.currentYield}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    className="text-4xl font-bold text-transparent bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text mb-2"
                  >
                    <AnimatedNumber value={demoState.portfolio.currentYield} suffix="%" />
                  </motion.div>
                  <div className="text-white/60">Current APY</div>
                </div>

                <div className="text-center">
                  <motion.div
                    key={demoState.portfolio.annualEarnings}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    className="text-4xl font-bold text-transparent bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text mb-2"
                  >
                    <AnimatedNumber value={demoState.portfolio.annualEarnings} />
                  </motion.div>
                  <div className="text-white/60">Annual Earnings</div>
                </div>
              </div>

              {/* Current Protocol */}
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="flex items-center justify-between p-4 bg-white/5 rounded-xl"
              >
                <div className="flex items-center space-x-3">
                  <div className="text-2xl">🔷</div>
                  <div>
                    <div className="font-semibold">Currently on {demoState.portfolio.protocol}</div>
                    <div className="text-white/60 text-sm">Risk Profile: {demoState.portfolio.riskProfile}</div>
                  </div>
                </div>
                <TrendingUp className="w-8 h-8 text-green-400" />
              </motion.div>
            </div>
          </motion.div>

          {/* Live Yields Table */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">Live Market Yields</h3>
              <div className="flex items-center space-x-2 text-sm text-white/60">
                <Activity className="w-4 h-4 animate-pulse" />
                <span>Updates every 30s</span>
              </div>
            </div>

            <div className="space-y-3">
              {Object.entries(yields).map(([protocol, data], index) => (
                <motion.div
                  key={protocol}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  className={`flex items-center justify-between p-4 rounded-xl transition-all duration-300 cursor-pointer ${protocol === 'Compound' ? 'bg-yellow-500/20 border border-yellow-400/30 ring-2 ring-yellow-400/20' :
                      demoState.portfolio.protocol === protocol ? 'bg-blue-500/20 border border-blue-400/30' :
                        'bg-white/5 hover:bg-white/10'
                    }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="text-2xl">{data.logo}</div>
                    <div>
                      <div className="font-semibold">{protocol}</div>
                      <div className="text-sm text-white/60">TVL: ${data.tvl}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <motion.div
                      key={data.apy}
                      initial={{ scale: 1.2 }}
                      animate={{ scale: 1 }}
                      className={`text-xl font-bold ${data.apy >= 7 ? 'text-green-400' :
                          data.apy >= 5 ? 'text-yellow-400' : 'text-white'
                        }`}
                    >
                      {data.apy}%
                    </motion.div>
                    <div className="text-sm text-white/60">
                      Risk: {Array(data.riskScore).fill('⭐').join('')}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* AI Optimization Alert */}
        <AnimatePresence>
          {demoState.aiAlert && !demoState.executing && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.9 }}
              className="mt-8 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-md rounded-2xl p-6 border border-yellow-400/30 relative overflow-hidden"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  >
                    <Zap className="w-8 h-8 text-yellow-400" />
                  </motion.div>
                  <div>
                    <h3 className="text-2xl font-bold text-yellow-300">AI Found Better Yield!</h3>
                    <p className="text-white/80">Opportunity detected with {demoState.aiAlert.confidence}% confidence</p>
                  </div>
                </div>
                <div className="text-4xl">🤖</div>
              </div>

              {/* Yield Comparison */}
              <div className="flex items-center justify-center mb-6">
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className="text-center"
                >
                  <div className="text-sm text-white/60">Current</div>
                  <div className="text-2xl font-bold">{demoState.aiAlert.fromProtocol}</div>
                  <div className="text-xl text-red-400">{demoState.aiAlert.currentYield}% APY</div>
                </motion.div>

                <motion.div
                  animate={{ x: [0, 10, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  <ArrowRight className="w-8 h-8 mx-8 text-white/60" />
                </motion.div>

                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className="text-center"
                >
                  <div className="text-sm text-white/60">Recommended</div>
                  <div className="text-2xl font-bold">{demoState.aiAlert.toProtocol}</div>
                  <div className="text-xl text-green-400">{demoState.aiAlert.newYield}% APY</div>
                </motion.div>
              </div>

              {/* Profit Calculation */}
              <div className="grid md:grid-cols-3 gap-4 mb-6">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-4 bg-green-500/20 rounded-xl border border-green-400/20"
                >
                  <div className="text-2xl font-bold text-green-400">
                    +<AnimatedNumber value={demoState.aiAlert.annualProfit} prefix="" />
                  </div>
                  <div className="text-sm text-white/60">Annual Profit</div>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-4 bg-red-500/20 rounded-xl border border-red-400/20"
                >
                  <div className="text-2xl font-bold text-red-400">
                    <AnimatedNumber value={demoState.aiAlert.executionCost} />
                  </div>
                  <div className="text-sm text-white/60">Execution Cost</div>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="text-center p-4 bg-purple-500/20 rounded-xl border border-purple-400/20"
                >
                  <div className="text-2xl font-bold text-purple-400">
                    +<AnimatedNumber value={demoState.aiAlert.netProfit} prefix="" />
                  </div>
                  <div className="text-sm text-white/60">Net Profit</div>
                </motion.div>
              </div>

              {/* Execution Details */}
              <motion.div
                whileHover={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
                className="flex items-center justify-between p-4 bg-white/5 rounded-xl mb-4"
              >
                <div className="flex items-center space-x-3">
                  <Globe className="w-5 h-5 text-blue-400" />
                  <span>Execution via XRPL routing</span>
                  <div className="group relative">
                    <Info className="w-4 h-4 text-white/40 hover:text-white/80 cursor-help" />
                    <div className="absolute bottom-full mb-2 hidden group-hover:block bg-black/90 p-2 rounded text-xs whitespace-nowrap z-10">
                      95% cheaper than traditional bridges
                    </div>
                  </div>
                </div>
                <div className="text-green-400 font-semibold">{demoState.aiAlert.executionTime} seconds</div>
              </motion.div>

              {/* Execute Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={executeRebalance}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-blue-500 rounded-xl font-bold text-lg hover:from-green-600 hover:to-blue-600 transition-all duration-300 flex items-center justify-center space-x-2 shadow-lg"
              >
                <Zap className="w-5 h-5" />
                <span>Execute AI Rebalance</span>
                <ChevronRight className="w-5 h-5" />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Execution Progress */}
        <AnimatePresence>
          {demoState.executing && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="mt-8 bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 relative overflow-hidden"
            >
              <div className="text-center mb-6">
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                  className="text-2xl font-bold mb-2"
                >
                  Executing Rebalance
                </motion.div>
                <div className="text-white/70">{demoState.status}</div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-white/20 rounded-full h-4 mb-6 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${demoState.progress}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="bg-gradient-to-r from-green-400 via-blue-400 to-purple-400 h-4 rounded-full relative"
                >
                  <div className="absolute inset-0 bg-white/20 animate-pulse" />
                </motion.div>
              </div>

              {/* Route Visualization */}
              <div className="flex items-center justify-center space-x-4">
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="text-center"
                >
                  <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mb-2 border border-red-400/30">
                    🔷
                  </div>
                  <div className="text-sm">Flare</div>
                </motion.div>

                <motion.div
                  animate={{ x: [0, 5, 0] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                >
                  <ChevronRight className="w-6 h-6 text-white/40" />
                </motion.div>

                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: Infinity, duration: 1, delay: 0.3 }}
                  className="text-center"
                >
                  <div className="w-12 h-12 bg-yellow-500/20 rounded-full flex items-center justify-center mb-2 border border-yellow-400/30">
                    ⚡
                  </div>
                  <div className="text-sm">XRPL</div>
                </motion.div>

                <motion.div
                  animate={{ x: [0, 5, 0] }}
                  transition={{ repeat: Infinity, duration: 1, delay: 0.6 }}
                >
                  <ChevronRight className="w-6 h-6 text-white/40" />
                </motion.div>

                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5, delay: 0.9 }}
                  className="text-center"
                >
                  <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mb-2 border border-green-400/30">
                    🏛️
                  </div>
                  <div className="text-sm">Compound</div>
                </motion.div>
              </div>

              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="text-center mt-4 text-white/60"
              >
                Optimizing your portfolio via cross-chain routing...
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Statistics Footer */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-8 grid md:grid-cols-4 gap-6"
        >
          {[
            { icon: DollarSign, value: '$100B+', label: 'Total Addressable Market', color: 'green' },
            { icon: Activity, value: '50+', label: 'DeFi Protocols Monitored', color: 'blue' },
            { icon: Zap, value: '8sec', label: 'Average Execution Time', color: 'yellow' },
            { icon: Shield, value: '15%+', label: 'Minimum Profit Margin', color: 'purple' }
          ].map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1 + index * 0.1 }}
              whileHover={{ scale: 1.05, y: -5 }}
              className="text-center p-4 bg-white/5 rounded-xl border border-white/10 hover:border-white/20 transition-all duration-300"
            >
              <stat.icon className={`w-8 h-8 mx-auto mb-2 text-${stat.color}-400`} />
              <div className="text-xl font-bold">{stat.value}</div>
              <div className="text-sm text-white/60">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Accessibility Support */}
        <div aria-live="polite" className="sr-only">
          {demoState.aiAlert && "AI optimization opportunity detected"}
          {demoState.executing && `Rebalancing in progress: ${demoState.progress}%`}
          {demoState.showSuccess && "Portfolio rebalancing completed successfully"}
        </div>
      </div>
    </div>
  );
};

export default DeFiAutopilotDashboard;
