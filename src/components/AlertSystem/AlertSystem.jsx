import { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { database } from '../../firebase';
import './AlertSystem.css';

const AlertSystem = ({ userType, userId }) => {
  const [alerts, setAlerts] = useState([]);
  const [chargingData, setChargingData] = useState({});

  // Threshold values for abnormal readings
  const THRESHOLDS = {
    temperature: {
      max: 60, // Maximum safe temperature in Celsius
      min: -10 // Minimum operating temperature
    },
    current: {
      min: 0.5, // Minimum current for proper charging
      max: 50 // Maximum safe current
    },
    voltage: {
      min: 12, // Minimum voltage
      max: 400 // Maximum safe voltage
    },
    battery: {
      critical: 15, // Critical battery level
      low: 25 // Low battery warning
    },
    power: {
      min: 1, // Minimum power output
      max: 22000 // Maximum power in watts (22kW)
    }
  };

  useEffect(() => {
    // Listen to real-time charging data
    const chargingRef = ref(database, 'dynamic-wireless-car-charging');
    const unsubscribe = onValue(chargingRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setChargingData(data);
        checkForAbnormalReadings(data);
      }
    });

    return () => unsubscribe();
  }, []);

  const checkForAbnormalReadings = (data) => {
    const newAlerts = [];
    const currentTime = new Date().toLocaleString();

    // Check temperature (assuming we get temperature data)
    const temperature = parseFloat(data.temperature) || 25; // Default to 25°C if not available
    if (temperature > THRESHOLDS.temperature.max) {
      newAlerts.push({
        id: `temp-high-${Date.now()}`,
        type: 'critical',
        title: 'OVERHEAT WARNING',
        message: `Temperature critically high: ${temperature}°C (Max: ${THRESHOLDS.temperature.max}°C)`,
        time: currentTime,
        icon: '🔥',
        priority: 'high'
      });
    } else if (temperature < THRESHOLDS.temperature.min) {
      newAlerts.push({
        id: `temp-low-${Date.now()}`,
        type: 'warning',
        title: 'Low Temperature Alert',
        message: `Temperature too low: ${temperature}°C (Min: ${THRESHOLDS.temperature.min}°C)`,
        time: currentTime,
        icon: '❄️',
        priority: 'medium'
      });
    }

    // Check current levels
    const current = parseFloat(data.current) || 0;
    if (current < THRESHOLDS.current.min && current > 0) {
      newAlerts.push({
        id: `current-low-${Date.now()}`,
        type: 'warning',
        title: 'Low Current Warning',
        message: `Current too low: ${current}A (Min: ${THRESHOLDS.current.min}A)`,
        time: currentTime,
        icon: '⚡',
        priority: 'medium'
      });
    } else if (current > THRESHOLDS.current.max) {
      newAlerts.push({
        id: `current-high-${Date.now()}`,
        type: 'critical',
        title: 'High Current Alert',
        message: `Current dangerously high: ${current}A (Max: ${THRESHOLDS.current.max}A)`,
        time: currentTime,
        icon: '⚠️',
        priority: 'high'
      });
    }

    // Check voltage levels
    const voltage = parseFloat(data.Voltage) || 0;
    if (voltage < THRESHOLDS.voltage.min && voltage > 0) {
      newAlerts.push({
        id: `voltage-low-${Date.now()}`,
        type: 'warning',
        title: 'Low Voltage Warning',
        message: `Voltage too low: ${voltage}V (Min: ${THRESHOLDS.voltage.min}V)`,
        time: currentTime,
        icon: '🔋',
        priority: 'medium'
      });
    } else if (voltage > THRESHOLDS.voltage.max) {
      newAlerts.push({
        id: `voltage-high-${Date.now()}`,
        type: 'critical',
        title: 'High Voltage Alert',
        message: `Voltage dangerously high: ${voltage}V (Max: ${THRESHOLDS.voltage.max}V)`,
        time: currentTime,
        icon: '⚠️',
        priority: 'high'
      });
    }

    // Check battery levels
    const battery = parseFloat(data.battery) || 0;
    if (battery <= THRESHOLDS.battery.critical && battery > 0) {
      newAlerts.push({
        id: `battery-critical-${Date.now()}`,
        type: 'critical',
        title: 'Critical Battery Level',
        message: `Battery critically low: ${battery}% (Critical: ${THRESHOLDS.battery.critical}%)`,
        time: currentTime,
        icon: '🪫',
        priority: 'high'
      });
    } else if (battery <= THRESHOLDS.battery.low && battery > THRESHOLDS.battery.critical) {
      newAlerts.push({
        id: `battery-low-${Date.now()}`,
        type: 'warning',
        title: 'Low Battery Warning',
        message: `Battery low: ${battery}% (Warning: ${THRESHOLDS.battery.low}%)`,
        time: currentTime,
        icon: '🔋',
        priority: 'medium'
      });
    }

    // Check power levels
    const power = parseFloat(data.power) || 0;
    if (power < THRESHOLDS.power.min && power > 0) {
      newAlerts.push({
        id: `power-low-${Date.now()}`,
        type: 'warning',
        title: 'Low Power Output',
        message: `Power output too low: ${power}W (Min: ${THRESHOLDS.power.min}W)`,
        time: currentTime,
        icon: '⚡',
        priority: 'medium'
      });
    } else if (power > THRESHOLDS.power.max) {
      newAlerts.push({
        id: `power-high-${Date.now()}`,
        type: 'critical',
        title: 'High Power Alert',
        message: `Power output too high: ${power}W (Max: ${THRESHOLDS.power.max}W)`,
        time: currentTime,
        icon: '⚠️',
        priority: 'high'
      });
    }

    // Check charging duration (if too long)
    const duration = parseFloat(data.duration) || 0;
    if (duration > 480) { // More than 8 hours
      newAlerts.push({
        id: `duration-long-${Date.now()}`,
        type: 'info',
        title: 'Extended Charging Session',
        message: `Charging session has been running for ${(duration/60).toFixed(1)} hours`,
        time: currentTime,
        icon: '⏰',
        priority: 'low'
      });
    }

    // Update alerts state
    if (newAlerts.length > 0) {
      setAlerts(prevAlerts => {
        // Remove old alerts of the same type and add new ones
        const filteredAlerts = prevAlerts.filter(alert => 
          !newAlerts.some(newAlert => 
            newAlert.type === alert.type && 
            newAlert.title === alert.title
          )
        );
        return [...filteredAlerts, ...newAlerts].slice(-10); // Keep only last 10 alerts
      });

      // Play alert sound for critical alerts
      newAlerts.forEach(alert => {
        if (alert.type === 'critical') {
          playAlertSound();
        }
      });
    }
  };

  const playAlertSound = () => {
    // Create audio context for alert sound
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.log('Audio alert not supported');
    }
  };

  const dismissAlert = (alertId) => {
    setAlerts(prevAlerts => prevAlerts.filter(alert => alert.id !== alertId));
  };

  const dismissAllAlerts = () => {
    setAlerts([]);
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'critical': return '🚨';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return '📢';
    }
  };

  return (
    <div className="alert-system">
      {alerts.length > 0 && (
        <div className="alert-container">
          <div className="alert-header">
            <h3>🚨 System Alerts ({alerts.length})</h3>
            <button onClick={dismissAllAlerts} className="dismiss-all-btn">
              Dismiss All
            </button>
          </div>
          
          <div className="alerts-list">
            {alerts.map((alert) => (
              <div 
                key={alert.id} 
                className={`alert-item ${alert.type} priority-${alert.priority}`}
              >
                <div className="alert-content">
                  <div className="alert-icon">
                    {alert.icon || getAlertIcon(alert.type)}
                  </div>
                  <div className="alert-details">
                    <h4>{alert.title}</h4>
                    <p>{alert.message}</p>
                    <span className="alert-time">{alert.time}</span>
                  </div>
                </div>
                <button 
                  onClick={() => dismissAlert(alert.id)}
                  className="dismiss-btn"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real-time status indicators */}
      <div className="status-indicators">
        <div className="status-item">
          <span className="status-label">Temperature:</span>
          <span className={`status-value ${(chargingData.temperature || 25) > THRESHOLDS.temperature.max ? 'critical' : 'normal'}`}>
            {chargingData.temperature || '25'}°C
          </span>
        </div>
        <div className="status-item">
          <span className="status-label">Current:</span>
          <span className={`status-value ${
            (chargingData.current || 0) < THRESHOLDS.current.min || 
            (chargingData.current || 0) > THRESHOLDS.current.max ? 'warning' : 'normal'
          }`}>
            {chargingData.current || '0'}A
          </span>
        </div>
        <div className="status-item">
          <span className="status-label">Voltage:</span>
          <span className={`status-value ${
            (chargingData.Voltage || 0) < THRESHOLDS.voltage.min || 
            (chargingData.Voltage || 0) > THRESHOLDS.voltage.max ? 'warning' : 'normal'
          }`}>
            {chargingData.Voltage || '0'}V
          </span>
        </div>
        <div className="status-item">
          <span className="status-label">Battery:</span>
          <span className={`status-value ${
            (chargingData.battery || 0) <= THRESHOLDS.battery.critical ? 'critical' : 
            (chargingData.battery || 0) <= THRESHOLDS.battery.low ? 'warning' : 'normal'
          }`}>
            {chargingData.battery || '0'}%
          </span>
        </div>
      </div>
    </div>
  );
};

export default AlertSystem;