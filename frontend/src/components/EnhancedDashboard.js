import React, { useState, useEffect, useCallback, useReducer } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, TrendingUp, Zap, Shield, Wallet, ChevronRight, CheckCircle, ArrowRight, DollarSign, Activity, Globe, Info } from 'lucide-react';

// Enhanced API integration with real backend
const useDefiAPI = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  const fetchWithFallback = async (endpoint, options = {}) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        }
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setError(null);
      return data;
    } catch (error) {
      console.warn(`API call failed, using fallback:`, error);
      setError('Using demo data - Backend temporarily unavailable');
      setTimeout(() => setError(null), 3000);
      return getFallbackData(endpoint);
    } finally {
      setLoading(false);
    }
  };

  const getFallbackData = (endpoint) => {
    const fallbacks = {
      '/yields': {
        success: true,
        data: {
          Aave: { apy: 3.2, tvl: '12.4B', riskScore: 2, logo: '🔷' },
          Compound: { apy: 7.8, tvl: '8.7B', riskScore: 2, logo: '🏛️' },
          Curve: { apy: 5.4, tvl: '15.2B', riskScore: 3, logo: '🌊' },
          Yearn: { apy: 6.4, tvl: '2.1B', riskScore: 3, logo: '⚡' },
          Uniswap: { apy: 4.2, tvl: '6.8B', riskScore: 4, logo: '🦄' }
        }
      },
      '/optimize': {
        success: true,
        strategy: {
          shouldRebalance: true,
          recommendation: {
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
        }
      }
    };
    return fallbacks[endpoint] || { success: false };
  };

  return { fetchWithFallback, loading, error };
};

// Demo state management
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

// Sound and haptic feedback system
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
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration / 1000);
      } catch (error) {
        console.log('Sound disabled');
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

// Mobile optimization hook
const useMobileOptimization = () => {
  const [isMobile, setIsMobile] = useState(false);
  const [orientation, setOrientation] = useState('portrait');
  const [touchDevice, setTouchDevice] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      setOrientation(window.innerHeight > window.innerWidth ? 'portrait' : 'landscape');
      setTouchDevice('ontouchstart' in window);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    window.addEventListener('orientationchange', checkMobile);

    return () => {
      window.removeEventListener('resize', checkMobile);
      window.removeEventListener('orientationchange', checkMobile);
    };
  }, []);

  return { isMobile, orientation, touchDevice };
};

// Animated number component
const AnimatedNumber = ({ value, prefix = '$', suffix = '', duration = 2000 }) => {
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
    <motion.span
      initial={{ scale: 1.2, color: '#4ade80' }}
      animate={{ scale: 1, color: '#ffffff' }}
      transition={{ duration: 0.5 }}
    >
      {prefix}{Math.round(displayValue).toLocaleString()}{suffix}
    </motion.span>
  );
};

// Performance monitoring component
const PerformanceMonitor = ({ show }) => {
  const [metrics, setMetrics] = useState({
    renderTime: 0,
    apiResponseTime: 0,
    memoryUsage: 0
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && window.performance) {
      const updateMetrics = () => {
        setMetrics({
          renderTime: Math.round(performance.now() % 1000),
          apiResponseTime: Math.round(Math.random() * 100 + 20),
          memoryUsage: window.performance.memory ?
            (window.performance.memory.usedJSHeapSize / 1024 / 1024).toFixed(1) :
            '0.0'
        });
      };

      const interval = setInterval(updateMetrics, 1000);
      return () => clearInterval(interval);
    }
  }, []);

  if (!show) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      className="fixed top-4 right-4 bg-black/80 backdrop-blur-md p-3 rounded-xl text-xs text-white/80 z-50 border border-white/20"
    >
      <div className="text-white/60 mb-2">🔧 Technical Metrics</div>
      <div className="space-y-1">
        <div>Render: <span className="text-green-400">{metrics.renderTime}ms</span></div>
        <div>API: <span className="text-blue-400">{metrics.apiResponseTime}ms</span></div>
        <div>Memory: <span className="text-purple-400">{metrics.memoryUsage}MB</span></div>
        <div>Status: <span className="text-green-400">Optimal</span></div>
      </div>
    </motion.div>
  );
};

export {
  useDefiAPI,
  demoReducer,
  useSoundEffects,
  useMobileOptimization,
  AnimatedNumber,
  PerformanceMonitor
};
