import { useState } from 'react';
import { ref, update } from 'firebase/database';
import { database } from '../../firebase';
import './TestAlerts.css';

const TestAlerts = () => {
  const [loading, setLoading] = useState(false);

  const simulateAbnormalReadings = async (scenario) => {
    setLoading(true);
    try {
      const chargingRef = ref(database, 'dynamic-wireless-car-charging');
      let testData = {};

      switch (scenario) {
        case 'overheat':
          testData = {
            Entry: new Date().toISOString(),
            Exit: '',
            Voltage: '240',
            battery: '75',
            current: '15',
            duration: '45',
            power: '3600',
            temperature: '75' // Above 60°C threshold
          };
          break;
        
        case 'lowCurrent':
          testData = {
            Entry: new Date().toISOString(),
            Exit: '',
            Voltage: '240',
            battery: '45',
            current: '0.3', // Below 0.5A threshold
            duration: '30',
            power: '72',
            temperature: '35'
          };
          break;
        
        case 'criticalBattery':
          testData = {
            Entry: new Date().toISOString(),
            Exit: '',
            Voltage: '220',
            battery: '12', // Below 15% threshold
            current: '8',
            duration: '120',
            power: '1760',
            temperature: '28'
          };
          break;
        
        case 'highVoltage':
          testData = {
            Entry: new Date().toISOString(),
            Exit: '',
            Voltage: '450', // Above 400V threshold
            battery: '60',
            current: '12',
            duration: '60',
            power: '5400',
            temperature: '42'
          };
          break;
        
        case 'multiple':
          testData = {
            Entry: new Date().toISOString(),
            Exit: '',
            Voltage: '420', // High voltage
            battery: '10', // Critical battery
            current: '55', // High current
            duration: '500', // Extended duration
            power: '23000', // High power
            temperature: '68' // Overheat
          };
          break;
        
        case 'normal':
          testData = {
            Entry: new Date().toISOString(),
            Exit: '',
            Voltage: '240',
            battery: '80',
            current: '15',
            duration: '90',
            power: '3600',
            temperature: '35'
          };
          break;
        
        default:
          return;
      }

      await update(chargingRef, testData);
      console.log(`Simulated ${scenario} readings:`, testData);
    } catch (error) {
      console.error('Error updating test data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="test-alerts">
      <h3>🧪 Test Alert System</h3>
      <p>Click buttons below to simulate different abnormal readings:</p>
      
      <div className="test-buttons">
        <button 
          onClick={() => simulateAbnormalReadings('overheat')}
          disabled={loading}
          className="test-btn critical"
        >
          🔥 Simulate Overheat
        </button>
        
        <button 
          onClick={() => simulateAbnormalReadings('lowCurrent')}
          disabled={loading}
          className="test-btn warning"
        >
          ⚡ Simulate Low Current
        </button>
        
        <button 
          onClick={() => simulateAbnormalReadings('criticalBattery')}
          disabled={loading}
          className="test-btn critical"
        >
          🪫 Simulate Critical Battery
        </button>
        
        <button 
          onClick={() => simulateAbnormalReadings('highVoltage')}
          disabled={loading}
          className="test-btn warning"
        >
          ⚠️ Simulate High Voltage
        </button>
        
        <button 
          onClick={() => simulateAbnormalReadings('multiple')}
          disabled={loading}
          className="test-btn critical"
        >
          🚨 Simulate Multiple Alerts
        </button>
        
        <button 
          onClick={() => simulateAbnormalReadings('normal')}
          disabled={loading}
          className="test-btn normal"
        >
          ✅ Reset to Normal
        </button>
      </div>
      
      {loading && <p className="loading">Updating readings...</p>}
    </div>
  );
};

export default TestAlerts;