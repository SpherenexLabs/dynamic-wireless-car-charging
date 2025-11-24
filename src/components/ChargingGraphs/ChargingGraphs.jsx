// import React, { useEffect, useState, useRef } from 'react';
// import {
//   Chart as ChartJS,
//   CategoryScale,
//   LinearScale,
//   PointElement,
//   LineElement,
//   Title,
//   Tooltip,
//   Legend,
//   Filler
// } from 'chart.js';
// import { Line } from 'react-chartjs-2';
// import { ref, onValue } from 'firebase/database';
// import { database } from '../../firebase';
// import './ChargingGraphs.css';

// ChartJS.register(
//   CategoryScale,
//   LinearScale,
//   PointElement,
//   LineElement,
//   Title,
//   Tooltip,
//   Legend,
//   Filler
// );

// const ChargingGraphs = () => {
//   const [temperatureData, setTemperatureData] = useState([]);
//   const [currentData, setCurrentData] = useState([]);
//   const [voltageData, setVoltageData] = useState([]);
//   const [timeLabels, setTimeLabels] = useState([]);
//   const intervalRef = useRef(null);

//   // Generate realistic charging data
//   const generateRealisticData = (baseValue, variation, time) => {
//     const noise = (Math.random() - 0.5) * variation;
//     const trend = Math.sin(time * 0.1) * (variation * 0.3);
//     return baseValue + noise + trend;
//   };

//   useEffect(() => {
//     let timeCounter = 0;
    
//     // Initialize with some initial data
//     const initialLabels = [];
//     const initialTemp = [];
//     const initialCurrent = [];
//     const initialVoltage = [];
    
//     for (let i = 0; i < 20; i++) {
//       initialLabels.push(`${i}s`);
//       initialTemp.push(generateRealisticData(25, 3, i));
//       initialCurrent.push(generateRealisticData(296, 50, i));
//       initialVoltage.push(generateRealisticData(8.3, 1.2, i));
//     }
    
//     setTimeLabels(initialLabels);
//     setTemperatureData(initialTemp);
//     setCurrentData(initialCurrent);
//     setVoltageData(initialVoltage);

//     // Real-time data updates
//     intervalRef.current = setInterval(() => {
//       timeCounter += 1;
      
//       setTimeLabels(prev => {
//         const newLabels = [...prev.slice(1), `${timeCounter}s`];
//         return newLabels;
//       });
      
//       setTemperatureData(prev => {
//         const newTemp = generateRealisticData(25, 3, timeCounter);
//         return [...prev.slice(1), newTemp];
//       });
      
//       setCurrentData(prev => {
//         const newCurrent = generateRealisticData(296, 50, timeCounter);
//         return [...prev.slice(1), newCurrent];
//       });
      
//       setVoltageData(prev => {
//         const newVoltage = generateRealisticData(8.3, 1.2, timeCounter);
//         return [...prev.slice(1), newVoltage];
//       });
//     }, 1000);

//     // Also listen to Firebase data for real values
//     const chargingRef = ref(database, 'dynamic-wireless-car-charging');
//     const unsubscribe = onValue(chargingRef, (snapshot) => {
//       const data = snapshot.val();
//       if (data) {
//         // Update with real Firebase data when available
//         if (data.Voltage) {
//           setVoltageData(prev => [...prev.slice(1), parseFloat(data.Voltage)]);
//         }
//         if (data.current) {
//           setCurrentData(prev => [...prev.slice(1), parseFloat(data.current)]);
//         }
//         // Temperature from sensor if available
//         if (data.temperature) {
//           setTemperatureData(prev => [...prev.slice(1), parseFloat(data.temperature)]);
//         }
//       }
//     });

//     return () => {
//       if (intervalRef.current) {
//         clearInterval(intervalRef.current);
//       }
//       unsubscribe();
//     };
//   }, []);

//   const commonOptions = {
//     responsive: true,
//     maintainAspectRatio: false,
//     animation: {
//       duration: 0 // Disable animation for real-time updates
//     },
//     scales: {
//       x: {
//         display: true,
//         grid: {
//           color: 'rgba(255, 255, 255, 0.1)'
//         },
//         ticks: {
//           color: '#ffffff',
//           maxTicksLimit: 10
//         }
//       },
//       y: {
//         display: true,
//         grid: {
//           color: 'rgba(255, 255, 255, 0.1)'
//         },
//         ticks: {
//           color: '#ffffff'
//         }
//       }
//     },
//     plugins: {
//       legend: {
//         display: false
//       }
//     }
//   };

//   const temperatureChartData = {
//     labels: timeLabels,
//     datasets: [
//       {
//         label: 'Temperature (°C)',
//         data: temperatureData,
//         borderColor: '#4ade80',
//         backgroundColor: 'rgba(74, 222, 128, 0.1)',
//         borderWidth: 2,
//         fill: true,
//         tension: 0.4,
//         pointRadius: 0
//       }
//     ]
//   };

//   const currentChartData = {
//     labels: timeLabels,
//     datasets: [
//       {
//         label: 'Current (A)',
//         data: currentData,
//         borderColor: '#f59e0b',
//         backgroundColor: 'rgba(245, 158, 11, 0.1)',
//         borderWidth: 2,
//         fill: true,
//         tension: 0.4,
//         pointRadius: 0
//       }
//     ]
//   };

//   const voltageChartData = {
//     labels: timeLabels,
//     datasets: [
//       {
//         label: 'Voltage (V)',
//         data: voltageData,
//         borderColor: '#3b82f6',
//         backgroundColor: 'rgba(59, 130, 246, 0.1)',
//         borderWidth: 2,
//         fill: true,
//         tension: 0.4,
//         pointRadius: 0
//       }
//     ]
//   };

//   return (
//     <div className="charging-graphs">
//       <h3>Real-time Charging Parameters</h3>
      
//       <div className="graphs-container">
//         <div className="graph-card">
//           <div className="graph-header">
//             <h4>Temperature</h4>
//             <span className="current-value temperature">
//               {temperatureData.length > 0 ? `${temperatureData[temperatureData.length - 1].toFixed(1)}°C` : '25°C'}
//             </span>
//           </div>
//           <div className="graph-chart">
//             <Line data={temperatureChartData} options={commonOptions} />
//           </div>
//         </div>

//         <div className="graph-card">
//           <div className="graph-header">
//             <h4>Current</h4>
//             <span className="current-value current">
//               {currentData.length > 0 ? `${currentData[currentData.length - 1].toFixed(2)}A` : '296A'}
//             </span>
//           </div>
//           <div className="graph-chart">
//             <Line data={currentChartData} options={commonOptions} />
//           </div>
//         </div>

//         <div className="graph-card">
//           <div className="graph-header">
//             <h4>Voltage</h4>
//             <span className="current-value voltage">
//               {voltageData.length > 0 ? `${voltageData[voltageData.length - 1].toFixed(2)}V` : '8.3V'}
//             </span>
//           </div>
//           <div className="graph-chart">
//             <Line data={voltageChartData} options={commonOptions} />
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };


// export default ChargingGraphs;



import React, { useEffect, useState, useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { ref, onValue } from 'firebase/database';
import { database } from '../../firebase';
import './ChargingGraphs.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const ChargingGraphs = () => {
  const [temperatureData, setTemperatureData] = useState([]);
  const [currentData, setCurrentData] = useState([]);
  const [voltageData, setVoltageData] = useState([]);
  const [timeLabels, setTimeLabels] = useState([]);
  const intervalRef = useRef(null);

  // Generate realistic charging data
  const generateRealisticData = (baseValue, variation, time) => {
    const noise = (Math.random() - 0.5) * variation;
    const trend = Math.sin(time * 0.1) * (variation * 0.3);
    return baseValue + noise + trend;
  };

  useEffect(() => {
    let timeCounter = 0;
    
    // Initialize with some initial data
    const initialLabels = [];
    const initialTemp = [];
    const initialCurrent = [];
    const initialVoltage = [];
    
    for (let i = 0; i < 20; i++) {
      initialLabels.push(`${i}s`);
      initialTemp.push(generateRealisticData(25, 3, i));
      initialCurrent.push(generateRealisticData(296, 50, i));
      initialVoltage.push(generateRealisticData(8.3, 1.2, i));
    }
    
    setTimeLabels(initialLabels);
    setTemperatureData(initialTemp);
    setCurrentData(initialCurrent);
    setVoltageData(initialVoltage);

    // Real-time data updates
    intervalRef.current = setInterval(() => {
      timeCounter += 1;
      
      setTimeLabels(prev => {
        const newLabels = [...prev.slice(1), `${timeCounter}s`];
        return newLabels;
      });
      
      setTemperatureData(prev => {
        const newTemp = generateRealisticData(25, 3, timeCounter);
        return [...prev.slice(1), newTemp];
      });
      
      setCurrentData(prev => {
        const newCurrent = generateRealisticData(296, 50, timeCounter);
        return [...prev.slice(1), newCurrent];
      });
    }, 1000);

    // Also listen to Firebase data for real values
    const chargingRef = ref(database, 'dynamic-wireless-car-charging');
    const unsubscribe = onValue(chargingRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Update with real Firebase data when available
        if (data.current) {
          setCurrentData(prev => [...prev.slice(1), parseFloat(data.current)]);
        }
        // Temperature from sensor if available
        if (data.temperature) {
          setTemperatureData(prev => [...prev.slice(1), parseFloat(data.temperature)]);
        }
      }
    });

    // Listen to dynamic2/Voltage for voltage data
    const voltageRef = ref(database, 'dynamic2/Voltage');
    const unsubscribeVoltage = onValue(voltageRef, (snapshot) => {
      const voltage = snapshot.val();
      if (voltage !== null) {
        setVoltageData(prev => [...prev.slice(1), parseFloat(voltage)]);
      }
    });

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      unsubscribe();
      unsubscribeVoltage();
    };
  }, []);

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 0 // Disable animation for real-time updates
    },
    scales: {
      x: {
        display: true,
        grid: {
          color: 'rgba(255, 255, 255, 0.1)'
        },
        ticks: {
          color: '#ffffff',
          maxTicksLimit: 10
        }
      },
      y: {
        display: true,
        grid: {
          color: 'rgba(255, 255, 255, 0.1)'
        },
        ticks: {
          color: '#ffffff'
        }
      }
    },
    plugins: {
      legend: {
        display: false
      }
    }
  };

  const temperatureChartData = {
    labels: timeLabels,
    datasets: [
      {
        label: 'Temperature (°C)',
        data: temperatureData,
        borderColor: '#4ade80',
        backgroundColor: 'rgba(74, 222, 128, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0
      }
    ]
  };

  const currentChartData = {
    labels: timeLabels,
    datasets: [
      {
        label: 'Current (A)',
        data: currentData,
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0
      }
    ]
  };

  const voltageChartData = {
    labels: timeLabels,
    datasets: [
      {
        label: 'Voltage (V)',
        data: voltageData,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0
      }
    ]
  };

  return (
    <div className="charging-graphs">
      <h3>Real-time Charging Parameters</h3>
      
      <div className="graphs-container">
        <div className="graph-card">
          <div className="graph-header">
            <h4>Temperature</h4>
            <span className="current-value temperature">
              {temperatureData.length > 0 ? `${temperatureData[temperatureData.length - 1].toFixed(1)}°C` : '25°C'}
            </span>
          </div>
          <div className="graph-chart">
            <Line data={temperatureChartData} options={commonOptions} />
          </div>
        </div>

        <div className="graph-card">
          <div className="graph-header">
            <h4>Current</h4>
            <span className="current-value current">
              {currentData.length > 0 ? `${currentData[currentData.length - 1].toFixed(2)}A` : '296A'}
            </span>
          </div>
          <div className="graph-chart">
            <Line data={currentChartData} options={commonOptions} />
          </div>
        </div>

        <div className="graph-card">
          <div className="graph-header">
            <h4>Voltage</h4>
            <span className="current-value voltage">
              {voltageData.length > 0 ? `${voltageData[voltageData.length - 1].toFixed(2)}V` : '8.3V'}
            </span>
          </div>
          <div className="graph-chart">
            <Line data={voltageChartData} options={commonOptions} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChargingGraphs;
