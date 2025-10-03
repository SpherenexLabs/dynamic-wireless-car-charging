import { useState, useEffect } from 'react';
import { ref, get, remove, update } from 'firebase/database';
import { database } from '../../firebase';
import AlertSystem from '../AlertSystem/AlertSystem';
import TestAlerts from '../TestAlerts/TestAlerts';
import ChargingGraphs from '../ChargingGraphs/ChargingGraphs';
import './Dashboard.css';

const AdminDashboard = ({ user, onLogout }) => {
  const [drivers, setDrivers] = useState([]);
  const [chargingData, setChargingData] = useState({
    Entry: '',
    Exit: '',
    Voltage: '',
    battery: '',
    current: '',
    duration: '',
    power: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [allChargingHistory, setAllChargingHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    fetchDrivers();
    fetchChargingData();
  }, []);

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      const driversRef = ref(database, 'drivers');
      const snapshot = await get(driversRef);
      if (snapshot.exists()) {
        const driversData = snapshot.val();
        const driversArray = Object.keys(driversData).map(key => ({
          uid: key,
          ...driversData[key]
        }));
        setDrivers(driversArray);
      } else {
        setDrivers([]);
      }
    } catch (error) {
      console.error('Error fetching drivers:', error);
      setMessage('Error fetching drivers data');
    } finally {
      setLoading(false);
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

  const fetchAllChargingHistory = async () => {
    try {
      const historyRef = ref(database, 'charging-history');
      const snapshot = await get(historyRef);
      if (snapshot.exists()) {
        const historyData = snapshot.val();
        const allHistory = [];
        
        // Iterate through all users' history
        Object.keys(historyData).forEach(userId => {
          const userHistory = historyData[userId];
          Object.keys(userHistory).forEach(sessionId => {
            allHistory.push({
              id: sessionId,
              userId: userId,
              ...userHistory[sessionId]
            });
          });
        });
        
        // Sort by timestamp (newest first)
        allHistory.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setAllChargingHistory(allHistory);
      } else {
        setAllChargingHistory([]);
      }
    } catch (error) {
      console.error('Error fetching all charging history:', error);
    }
  };

  const handleToggleDriverStatus = async (driverUid, currentStatus) => {
    try {
      await update(ref(database, `drivers/${driverUid}`), {
        isActive: !currentStatus,
        updatedAt: new Date().toISOString()
      });
      
      setMessage(`Driver status updated successfully`);
      setTimeout(() => setMessage(''), 3000);
      fetchDrivers();
    } catch (error) {
      console.error('Error updating driver status:', error);
      setMessage('Error updating driver status');
    }
  };

  const handleDeleteDriver = async (driverUid, driverName) => {
    if (window.confirm(`Are you sure you want to delete driver ${driverName}? This action cannot be undone.`)) {
      try {
        await remove(ref(database, `drivers/${driverUid}`));
        setMessage(`Driver ${driverName} deleted successfully`);
        setTimeout(() => setMessage(''), 3000);
        fetchDrivers();
      } catch (error) {
        console.error('Error deleting driver:', error);
        setMessage('Error deleting driver');
      }
    }
  };

  const handleSystemReset = async () => {
    if (window.confirm('Are you sure you want to reset the entire charging system? This will reset all charging data.')) {
      try {
        setMessage('Resetting system...');
        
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

        setMessage('System reset completed successfully!');
        setTimeout(() => setMessage(''), 3000);
        
      } catch (error) {
        console.error('Error resetting system:', error);
        setMessage('Error resetting system. Please try again.');
      }
    }
  };

  const filteredDrivers = drivers.filter(driver => {
    const matchesSearch = driver.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         driver.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         driver.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || 
                         (filterStatus === 'active' && driver.isActive) ||
                         (filterStatus === 'inactive' && !driver.isActive);
    
    return matchesSearch && matchesFilter;
  });

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <div className="header-info">
          <span>Welcome, {user.name}</span>
          <div className="header-buttons">
            <button 
              onClick={() => {
                setShowHistory(!showHistory);
                if (!showHistory) fetchAllChargingHistory();
              }} 
              className="history-button"
            >
              {showHistory ? 'Hide History' : 'View All History'}
            </button>
            <button onClick={handleSystemReset} className="reset-button">
              Reset System
            </button>
            <button onClick={onLogout} className="logout-button">
              Logout
            </button>
          </div>
        </div>
      </div>

      {message && (
        <div className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      {/* Alert System */}
      <AlertSystem userType="admin" userId={user.uid} />

      {/* Test Alerts (Admin Only) */}
      <TestAlerts />

      {/* Charging Graphs */}
      <ChargingGraphs />

      {/* All Charging History Section */}
      {showHistory && (
        <div className="dashboard-card history-card">
          <div className="card-header">
            <h2>All Charging History</h2>
            <span className="total-sessions">Total Sessions: {allChargingHistory.length}</span>
          </div>
          
          <div className="history-content">
            {allChargingHistory.length === 0 ? (
              <div className="no-history">
                <p>No charging history found.</p>
              </div>
            ) : (
              <div className="history-table-container">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>Date & Time</th>
                      <th>Driver</th>
                      <th>Vehicle</th>
                      <th>Duration</th>
                      <th>Cost</th>
                      <th>Status</th>
                      <th>Session Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allChargingHistory.map((session) => (
                      <tr key={`${session.userId}-${session.id}`}>
                        <td>
                          <div className="datetime">
                            <div className="date">{session.date}</div>
                            <div className="time">{session.time}</div>
                          </div>
                        </td>
                        <td>
                          <div className="driver-info">
                            <div className="driver-name">{session.driverName}</div>
                            <div className="user-id">ID: {session.userId.substring(0, 8)}...</div>
                          </div>
                        </td>
                        <td>
                          <div className="vehicle-info">
                            <div className="vehicle-type">{session.vehicleType}</div>
                            <div className="vehicle-number">{session.vehicleNumber}</div>
                          </div>
                        </td>
                        <td>{session.duration} min</td>
                        <td>₹{session.totalCost}</td>
                        <td>
                          <span className="status-badge completed">
                            {session.chargingStatus}
                          </span>
                        </td>
                        <td>
                          <div className="session-details">
                            <div>V: {session.voltage}V</div>
                            <div>I: {session.current}A</div>
                            <div>P: {session.power}W</div>
                            <div>Session: {session.sessionId}</div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="dashboard-content">
        {/* Statistics Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Drivers</h3>
            <div className="stat-number">{drivers.length}</div>
          </div>
          <div className="stat-card">
            <h3>Active Drivers</h3>
            <div className="stat-number active">
              {drivers.filter(d => d.isActive).length}
            </div>
          </div>
          <div className="stat-card">
            <h3>Inactive Drivers</h3>
            <div className="stat-number inactive">
              {drivers.filter(d => !d.isActive).length}
            </div>
          </div>
          <div className="stat-card">
            <h3>Vehicle Types</h3>
            <div className="stat-number">
              {new Set(drivers.map(d => d.vehicleType)).size}
            </div>
          </div>
        </div>

        {/* Charging Information */}
        <div className="dashboard-card charging-card">
          <div className="card-header">
            <h2>Real-time Charging Station Data</h2>
            <button onClick={fetchChargingData} className="refresh-button">
              Refresh Data
            </button>
          </div>
          <div className="charging-content">
            <div className="charging-grid">
              <div className="charging-item">
                <label>Entry Status:</label>
                <span className={`charging-value ${chargingData.Entry ? 'active' : 'inactive'}`}>
                  {chargingData.Entry || 'No Data'}
                </span>
              </div>
              <div className="charging-item">
                <label>Exit Status:</label>
                <span className={`charging-value ${chargingData.Exit ? 'active' : 'inactive'}`}>
                  {chargingData.Exit || 'No Data'}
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
                <label>Duration:</label>
                <span className="charging-value">
                  {chargingData.duration ? `${chargingData.duration} mins` : 'No Data'}
                </span>
              </div>
              <div className="charging-item">
                <label>Power:</label>
                <span className="charging-value">
                  {chargingData.power ? `${chargingData.power}W` : 'No Data'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Drivers Management */}
        <div className="dashboard-card drivers-card">
          <div className="card-header">
            <h2>Drivers Management</h2>
            <div className="filters">
              <input
                type="text"
                placeholder="Search drivers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="filter-select"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading">Loading drivers...</div>
          ) : (
            <div className="drivers-table-container">
              {filteredDrivers.length === 0 ? (
                <div className="no-data">No drivers found</div>
              ) : (
                <table className="drivers-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Vehicle</th>
                      <th>Vehicle No.</th>
                      <th>Status</th>
                      <th>Registered</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDrivers.map((driver) => (
                      <tr key={driver.uid}>
                        <td>{driver.name}</td>
                        <td>{driver.email}</td>
                        <td>{driver.phone}</td>
                        <td>{driver.vehicleType}</td>
                        <td>{driver.vehicleNumber}</td>
                        <td>
                          <span className={`status ${driver.isActive ? 'active' : 'inactive'}`}>
                            {driver.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>{formatDate(driver.registeredAt)}</td>
                        <td>
                          <div className="action-buttons">
                            <button
                              onClick={() => handleToggleDriverStatus(driver.uid, driver.isActive)}
                              className={`toggle-button ${driver.isActive ? 'deactivate' : 'activate'}`}
                            >
                              {driver.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              onClick={() => handleDeleteDriver(driver.uid, driver.name)}
                              className="delete-button"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;