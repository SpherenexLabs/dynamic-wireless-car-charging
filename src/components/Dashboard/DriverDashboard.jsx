import { useState, useEffect, useRef } from 'react';
import { ref, get, update } from 'firebase/database';
import { signOut } from 'firebase/auth';
import { auth, database } from '../../firebase';
import AlertSystem from '../AlertSystem/AlertSystem';
import ChargingGraphs from '../ChargingGraphs/ChargingGraphs';
import './Dashboard.css';

const DriverDashboard = ({ user, onLogout }) => {
  const [driverData, setDriverData] = useState(user);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(user);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [chargingData, setChargingData] = useState({
    Entry: '',
    Exit: '',
    Voltage: '',
    battery: '',
    current: '',
    duration: '',
    power: '',
    servo: 0,
    balance: ''
  });

  // New state for charging session
  const [chargingSession, setChargingSession] = useState({
    isCharging: false,
    selectedDuration: 0,
    remainingTime: 0,
    chargingStatus: 'idle', // idle, charging, completed
    totalCost: 0,
    showPayment: false,
    paymentStatus: 'pending', // pending, processing, completed
    paymentAmount: 0
  });

  const [alertMessage, setAlertMessage] = useState('');
  const [chargingHistory, setChargingHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const timerRef = useRef(null);
  const paymentTimerRef = useRef(null);

  const vehicleTypes = ['Car', 'Motorcycle', 'Truck', 'Van', 'Bus', 'Electric Vehicle'];
  const durationOptions = [1, 5, 10, 15, 30, 45, 60]; // in minutes

  useEffect(() => {
    fetchLatestData();
    fetchChargingData();
    fetchChargingHistory();
    
    // Set up real-time data fetching
    const interval = setInterval(fetchChargingData, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Check for Exit status change to trigger payment (both charging and completed states)
    if (chargingData.Exit === '1' && (chargingSession.isCharging || chargingSession.chargingStatus === 'completed')) {
      handleExitDetected();
    }
    
    // Monitor servo status for cycle completion
    if (chargingData.servo === 1 && chargingSession.chargingStatus === 'completed') {
      // Servo has actuated, vehicle can leave
      console.log('Servo actuated - Gate opened for vehicle exit');
    }
  }, [chargingData.Exit, chargingData.servo, chargingSession.isCharging, chargingSession.chargingStatus]);

  const fetchLatestData = async () => {
    try {
      const driverRef = ref(database, `drivers/${user.uid}`);
      const snapshot = await get(driverRef);
      if (snapshot.exists()) {
        const data = snapshot.val();
        setDriverData(data);
        setEditData(data);
      }
    } catch (error) {
      console.error('Error fetching driver data:', error);
    }
  };

  const fetchChargingData = async () => {
    try {
      const chargingRef = ref(database, 'dynamic-wireless-car-charging');
      const snapshot = await get(chargingRef);
      if (snapshot.exists()) {
        setChargingData(snapshot.val());
      }
    } catch (error) {
      console.error('Error fetching charging data:', error);
    }
  };

  const fetchChargingHistory = async () => {
    try {
      const historyRef = ref(database, `charging-history/${user.uid}`);
      const snapshot = await get(historyRef);
      if (snapshot.exists()) {
        const historyData = snapshot.val();
        const historyArray = Object.keys(historyData).map(key => ({
          id: key,
          ...historyData[key]
        })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setChargingHistory(historyArray);
      }
    } catch (error) {
      console.error('Error fetching charging history:', error);
    }
  };

  const saveToHistory = async (sessionData) => {
    try {
      const historyRef = ref(database, `charging-history/${user.uid}`);
      const newHistoryRef = ref(database, `charging-history/${user.uid}/${Date.now()}`);
      
      const historyEntry = {
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
        driverName: user.name || user.email,
        vehicleNumber: driverData.vehicleNumber || 'N/A',
        vehicleType: driverData.vehicleType || 'N/A',
        duration: sessionData.selectedDuration,
        totalCost: sessionData.totalCost,
        voltage: chargingData.Voltage || '0',
        current: chargingData.current || '0',
        power: chargingData.power || '0',
        battery: chargingData.battery || '100',
        chargingStatus: 'Completed',
        paymentStatus: 'Completed',
        sessionId: Date.now().toString()
      };

      await update(newHistoryRef, historyEntry);
      
      // Refresh history after saving
      fetchChargingHistory();
      
    } catch (error) {
      console.error('Error saving to history:', error);
    }
  };

  const startCharging = async (duration) => {
    try {
      const cost = duration * 1; // 1 rupee per minute
      
      // First reset all previous session data
      await update(ref(database, 'dynamic-wireless-car-charging'), {
        Entry: '0',
        Exit: '0',
        Voltage: '0',
        battery: '100',
        current: '0',
        duration: '0',
        power: '0',
        balance: '0',
        chargingCompleted: '0',
        paymentCompleted: '0',
        servo: 0
      });

      // Wait a moment for reset to complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setChargingSession({
        ...chargingSession,
        isCharging: true,
        selectedDuration: duration,
        remainingTime: duration * 60, // convert to seconds
        chargingStatus: 'charging',
        totalCost: cost
      });

      // Now start the new charging session
      await update(ref(database, 'dynamic-wireless-car-charging'), {
        Entry: '1',
        duration: duration.toString(),
        balance: cost.toString(),
        battery: '100',
        Voltage: '8.0',
        current: '250',
        power: '2.0'
      });

      setMessage(`Charging started for ${duration} minutes. Cost: ₹${cost}`);
      startCountdown(duration * 60);
      
    } catch (error) {
      console.error('Error starting charging:', error);
      setMessage('Error starting charging session');
    }
  };

  const startCountdown = (totalSeconds) => {
    timerRef.current = setInterval(() => {
      setChargingSession(prev => {
        const newRemainingTime = prev.remainingTime - 1;
        
        // Alert for 3 minutes left
        if (newRemainingTime === 180) {
          setAlertMessage('3 minutes left to complete charging!');
          setTimeout(() => setAlertMessage(''), 5000);
        }
        
        // Alert for 2 minutes left
        if (newRemainingTime === 120) {
          setAlertMessage('2 minutes left to complete charging!');
          setTimeout(() => setAlertMessage(''), 5000);
        }
        
        // Alert for 1 minute left
        if (newRemainingTime === 60) {
          setAlertMessage('1 minute left to complete charging!');
          setTimeout(() => setAlertMessage(''), 5000);
        }
        
        // Charging completed
        if (newRemainingTime <= 0) {
          clearInterval(timerRef.current);
          handleChargingCompleted();
          return {
            ...prev,
            remainingTime: 0,
            chargingStatus: 'completed'
          };
        }
        
        return {
          ...prev,
          remainingTime: newRemainingTime
        };
      });
    }, 1000);
  };

  const handleChargingCompleted = async () => {
    try {
      setMessage('Charging completed! Exit detected. Please proceed with payment.');
      setAlertMessage('Charging session completed! Payment required.');
      
      // Update charging session status
      setChargingSession(prev => ({
        ...prev,
        chargingStatus: 'completed',
        showPayment: true,
        paymentAmount: prev.totalCost
      }));
      
      // Update database to mark charging as completed and trigger exit
      await update(ref(database, 'dynamic-wireless-car-charging'), {
        chargingCompleted: '1',
        Exit: '1'  // Trigger exit when charging completes
      });
      
      setTimeout(() => setAlertMessage(''), 5000);
    } catch (error) {
      console.error('Error completing charging:', error);
    }
  };

  const handleExitDetected = () => {
    if (chargingSession.isCharging || chargingSession.chargingStatus === 'completed') {
      setChargingSession(prev => ({
        ...prev,
        showPayment: true,
        paymentAmount: prev.totalCost
      }));
      setMessage('Vehicle exit detected. Please complete payment to open the gate.');
    }
  };

  const initializePayment = async () => {
    try {
      setChargingSession(prev => ({
        ...prev,
        paymentStatus: 'processing'
      }));

      setMessage('Initializing payment...');
      
      // Simulate payment processing delay
      paymentTimerRef.current = setTimeout(async () => {
        try {
          setMessage('Payment processing...');
          
          // Simulate 5 seconds processing time
          setTimeout(async () => {
            // Payment completed
            setChargingSession(prev => ({
              ...prev,
              paymentStatus: 'completed',
              showPayment: false,
              isCharging: false
            }));

            // Update servo to 1 (gate opens) and payment completed
            await update(ref(database, 'dynamic-wireless-car-charging'), {
              servo: 1,
              paymentCompleted: '1'
            });

            setMessage('Payment completed successfully! Gate opened. Vehicle can now leave.');
            
            // Save to charging history
            await saveToHistory(chargingSession);
            
            // Show vehicle left alert and reset servo after 5 seconds
            setTimeout(async () => {
              setMessage('🚗 Vehicle has left the charging station. Thank you!');
              
              // Reset servo to 0 after vehicle leaves
              await update(ref(database, 'dynamic-wireless-car-charging'), {
                servo: 0
              });
              
              // Complete system reset after servo closes
              setTimeout(async () => {
                try {
                  // Reset all fields to 0 only after servo actuates and closes
                  await update(ref(database, 'dynamic-wireless-car-charging'), {
                    Entry: '0',
                    Exit: '0',
                    Voltage: '0',
                    battery: '100',
                    current: '0',
                    duration: '0',
                    power: '0',
                    balance: '0',
                    chargingCompleted: '0',
                    paymentCompleted: '0'
                    // servo already reset to 0 above
                  });

                // Reset charging session state
                setChargingSession({
                  isCharging: false,
                  selectedDuration: 0,
                  remainingTime: 0,
                  chargingStatus: 'idle',
                  totalCost: 0,
                  showPayment: false,
                  paymentStatus: 'pending',
                  paymentAmount: 0
                });

                setMessage('System reset completed. Ready for new charging session.');
                
                // Clear message after 3 seconds
                setTimeout(() => {
                  setMessage('');
                }, 3000);

              } catch (error) {
                console.error('Error resetting system:', error);
                setMessage('Error resetting system');
              }
            }, 3000); // 3 seconds after servo closes
            }, 5000); // 5 seconds for vehicle to leave
            
          }, 5000); // 5 seconds processing time
        } catch (error) {
          console.error('Error processing payment:', error);
          setMessage('Payment processing failed. Please try again.');
          setChargingSession(prev => ({
            ...prev,
            paymentStatus: 'pending'
          }));
        }
      }, 500); // 0.5 seconds initial delay
      
    } catch (error) {
      console.error('Error initializing payment:', error);
      setMessage('Payment initialization failed. Please try again.');
    }
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const handleEdit = () => {
    setIsEditing(true);
    setMessage('');
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditData(driverData);
    setMessage('');
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage('');

    try {
      const updateData = {
        ...editData,
        updatedAt: new Date().toISOString()
      };

      await update(ref(database, `drivers/${user.uid}`), updateData);
      
      setDriverData(updateData);
      setIsEditing(false);
      setMessage('Profile updated successfully!');
      
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage('Error updating profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setEditData({
      ...editData,
      [e.target.name]: e.target.value
    });
  };

  const handleLogout = async () => {
    try {
      // Clear any running timers
      if (timerRef.current) clearInterval(timerRef.current);
      if (paymentTimerRef.current) clearTimeout(paymentTimerRef.current);
      
      await signOut(auth);
      onLogout();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Driver Dashboard</h1>
        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>
      </div>

      {message && (
        <div className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      {alertMessage && (
        <div className="alert-message countdown-alert">
          {alertMessage}
        </div>
      )}

      {/* Alert System */}
      <AlertSystem userType="driver" userId={user.uid} />

      <div className="dashboard-content">
        {/* Charging Control Section */}
        <div className="dashboard-card charging-control-card">
          <div className="card-header">
            <h2>Charging Station Control</h2>
            <div className="charging-status">
              Status: <span className={`status-indicator ${chargingSession.chargingStatus}`}>
                {chargingSession.chargingStatus.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="charging-control-content">
            {!chargingSession.isCharging && chargingSession.chargingStatus !== 'completed' && (
              <div className="duration-selection">
                <h3>Select Charging Duration</h3>
                <div className="duration-grid">
                  {durationOptions.map((duration) => (
                    <button
                      key={duration}
                      onClick={() => startCharging(duration)}
                      className="duration-button"
                    >
                      <div className="duration-time">{duration} min</div>
                      <div className="duration-cost">₹{duration}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chargingSession.isCharging && (
              <div className="charging-progress">
                <h3>Charging in Progress</h3>
                <div className="charging-info">
                  <div className="info-item">
                    <label>Selected Duration:</label>
                    <span>{chargingSession.selectedDuration} minutes</span>
                  </div>
                  <div className="info-item">
                    <label>Time Remaining:</label>
                    <span className="countdown-timer">
                      {formatTime(chargingSession.remainingTime)}
                    </span>
                  </div>
                  <div className="info-item">
                    <label>Total Cost:</label>
                    <span>₹{chargingSession.totalCost}</span>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{
                        width: `${((chargingSession.selectedDuration * 60 - chargingSession.remainingTime) / (chargingSession.selectedDuration * 60)) * 100}%`
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            )}

            {chargingSession.showPayment && (
              <div className="payment-section">
                <h3>Payment Required</h3>
                <div className="payment-info">
                  <div className="payment-amount">
                    <label>Amount to Pay:</label>
                    <span className="amount">₹{chargingSession.paymentAmount}</span>
                  </div>
                  <div className="payment-details">
                    <p>Duration: {chargingSession.selectedDuration} minutes</p>
                    <p>Rate: ₹1 per minute</p>
                  </div>
                  {chargingSession.paymentStatus === 'pending' && (
                    <button 
                      onClick={initializePayment}
                      className="payment-button"
                    >
                      Initialize Payment
                    </button>
                  )}
                  {chargingSession.paymentStatus === 'processing' && (
                    <div className="payment-processing">
                      <div className="loading-spinner"></div>
                      <p>Processing payment... Please wait</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Charging Information Section */}
        <div className="dashboard-card charging-card">
          <div className="card-header">
            <h2>Real-time Charging Data</h2>
            <button onClick={fetchChargingData} className="refresh-button">
              Refresh Data
            </button>
          </div>

          <div className="charging-content">
            <div className="charging-grid">
              <div className="charging-item">
                <label>Entry Status:</label>
                <span className={`charging-value ${chargingData.Entry === '1' ? 'active' : 'inactive'}`}>
                  {chargingData.Entry === '1' ? 'Vehicle Detected' : 'No Vehicle'}
                </span>
              </div>

              <div className="charging-item">
                <label>Exit Status:</label>
                <span className={`charging-value ${chargingData.Exit === '1' ? 'active' : 'inactive'}`}>
                  {chargingData.Exit === '1' ? 'Exit Detected' : 'No Exit'}
                </span>
              </div>

              <div className="charging-item">
                <label>Voltage:</label>
                <span className="charging-value">
                  {chargingData.Voltage ? `${chargingData.Voltage}V` : 'No Data'}
                </span>
              </div>

              <div className="charging-item">
                <label>Battery Level:</label>
                <span className="charging-value">
                  {chargingData.battery ? `${chargingData.battery}%` : 'No Data'}
                </span>
              </div>

              <div className="charging-item">
                <label>Current:</label>
                <span className="charging-value">
                  {chargingData.current ? `${chargingData.current}A` : 'No Data'}
                </span>
              </div>

              <div className="charging-item">
                <label>Power:</label>
                <span className="charging-value">
                  {chargingData.power ? `${chargingData.power}W` : 'No Data'}
                </span>
              </div>

              <div className="charging-item">
                <label>Balance:</label>
                <span className="charging-value balance-amount">
                  {chargingData.balance ? `₹${chargingData.balance}` : '₹0'}
                </span>
              </div>

              <div className="charging-item">
                <label>Servo Status:</label>
                <span className={`charging-value ${chargingData.servo === 1 ? 'active' : 'inactive'}`}>
                  {chargingData.servo === 1 ? 'Gate Open' : 'Gate Closed'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Charging Graphs Section */}
        <ChargingGraphs />

        {/* Charging History Section */}
        <div className="dashboard-card history-card">
          <div className="card-header">
            <h2>Charging History</h2>
            <button 
              onClick={() => setShowHistory(!showHistory)} 
              className="history-toggle-button"
            >
              {showHistory ? 'Hide History' : 'Show History'}
            </button>
          </div>
          
          {showHistory && (
            <div className="history-content">
              {chargingHistory.length === 0 ? (
                <div className="no-history">
                  <p>No charging history found.</p>
                </div>
              ) : (
                <div className="history-table-container">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>Duration</th>
                        <th>Cost</th>
                        <th>Vehicle</th>
                        <th>Status</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {chargingHistory.map((session) => (
                        <tr key={session.id}>
                          <td>
                            <div className="datetime">
                              <div className="date">{session.date}</div>
                              <div className="time">{session.time}</div>
                            </div>
                          </td>
                          <td>{session.duration} min</td>
                          <td>₹{session.totalCost}</td>
                          <td>
                            <div className="vehicle-info">
                              <div className="vehicle-type">{session.vehicleType}</div>
                              <div className="vehicle-number">{session.vehicleNumber}</div>
                            </div>
                          </td>
                          <td>
                            <span className="status-badge completed">
                              {session.chargingStatus}
                            </span>
                          </td>
                          <td>
                            <div className="session-details">
                              <div>Voltage: {session.voltage}V</div>
                              <div>Current: {session.current}A</div>
                              <div>Power: {session.power}W</div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile Section */}
        <div className="dashboard-card profile-card">
          <div className="card-header">
            <h2>Profile Information</h2>
            {!isEditing ? (
              <button onClick={handleEdit} className="edit-button">
                Edit Profile
              </button>
            ) : (
              <div className="edit-buttons">
                <button 
                  onClick={handleSave} 
                  disabled={loading}
                  className="save-button"
                >
                  {loading ? 'Saving...' : 'Save'}
                </button>
                <button onClick={handleCancel} className="cancel-button">
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="profile-content">
            <div className="profile-section">
              <h3>Personal Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Full Name:</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="name"
                      value={editData.name || ''}
                      onChange={handleChange}
                      className="edit-input"
                    />
                  ) : (
                    <span>{driverData.name || 'N/A'}</span>
                  )}
                </div>

                <div className="info-item">
                  <label>Email:</label>
                  <span>{driverData.email || 'N/A'}</span>
                </div>

                <div className="info-item">
                  <label>Phone:</label>
                  {isEditing ? (
                    <input
                      type="tel"
                      name="phone"
                      value={editData.phone || ''}
                      onChange={handleChange}
                      className="edit-input"
                    />
                  ) : (
                    <span>{driverData.phone || 'N/A'}</span>
                  )}
                </div>

                <div className="info-item">
                  <label>License Number:</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="licenseNumber"
                      value={editData.licenseNumber || ''}
                      onChange={handleChange}
                      className="edit-input"
                    />
                  ) : (
                    <span>{driverData.licenseNumber || 'N/A'}</span>
                  )}
                </div>

                <div className="info-item full-width">
                  <label>Address:</label>
                  {isEditing ? (
                    <textarea
                      name="address"
                      value={editData.address || ''}
                      onChange={handleChange}
                      className="edit-textarea"
                      rows="2"
                    />
                  ) : (
                    <span>{driverData.address || 'N/A'}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="profile-section">
              <h3>Vehicle Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Vehicle Type:</label>
                  {isEditing ? (
                    <select
                      name="vehicleType"
                      value={editData.vehicleType || ''}
                      onChange={handleChange}
                      className="edit-select"
                    >
                      <option value="">Select vehicle type</option>
                      {vehicleTypes.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  ) : (
                    <span>{driverData.vehicleType || 'N/A'}</span>
                  )}
                </div>

                <div className="info-item">
                  <label>Vehicle Number:</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="vehicleNumber"
                      value={editData.vehicleNumber || ''}
                      onChange={handleChange}
                      className="edit-input"
                    />
                  ) : (
                    <span>{driverData.vehicleNumber || 'N/A'}</span>
                  )}
                </div>

                <div className="info-item">
                  <label>Vehicle Model:</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="vehicleModel"
                      value={editData.vehicleModel || ''}
                      onChange={handleChange}
                      className="edit-input"
                    />
                  ) : (
                    <span>{driverData.vehicleModel || 'N/A'}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="profile-section">
              <h3>Account Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Registration Date:</label>
                  <span>{formatDate(driverData.registeredAt)}</span>
                </div>

                <div className="info-item">
                  <label>Last Updated:</label>
                  <span>{formatDate(driverData.updatedAt)}</span>
                </div>

                <div className="info-item">
                  <label>Account Status:</label>
                  <span className={`status ${driverData.isActive ? 'active' : 'inactive'}`}>
                    {driverData.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DriverDashboard;