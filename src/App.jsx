import { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import Login from './components/Auth/Login';
import DriverRegister from './components/Auth/DriverRegister';
import DriverDashboard from './components/Dashboard/DriverDashboard';
import AdminDashboard from './components/Dashboard/AdminDashboard';
import './App.css';

function App() {
  const [currentView, setCurrentView] = useState('login'); // 'login', 'register', 'driverDashboard', 'adminDashboard'
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser && user?.type === 'driver') {
        // Keep the user state for drivers who are logged in via Firebase
        setLoading(false);
      } else if (!firebaseUser && user?.type === 'driver') {
        // Firebase user signed out, reset app state
        setUser(null);
        setCurrentView('login');
        setLoading(false);
      } else {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = (userData) => {
    setUser(userData);
    if (userData.type === 'admin') {
      setCurrentView('adminDashboard');
    } else {
      setCurrentView('driverDashboard');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentView('login');
  };

  const switchToRegister = () => {
    setCurrentView('register');
  };

  const switchToLogin = () => {
    setCurrentView('login');
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        fontSize: '1.2rem'
      }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="App">
      {currentView === 'login' && (
        <Login 
          onLogin={handleLogin} 
          onSwitchToRegister={switchToRegister}
        />
      )}
      
      {currentView === 'register' && (
        <DriverRegister 
          onSwitchToLogin={switchToLogin}
        />
      )}
      
      {currentView === 'driverDashboard' && user && (
        <DriverDashboard 
          user={user} 
          onLogout={handleLogout}
        />
      )}
      
      {currentView === 'adminDashboard' && user && (
        <AdminDashboard 
          user={user} 
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}

export default App;
