import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { auth, database } from '../../firebase';
import './Auth.css';

const Login = ({ onLogin, onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState('driver');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (userType === 'admin') {
        // Admin login with hardcoded credentials
        if (email === 'admin@gmail.com' && password === 'admin123') {
          onLogin({ 
            type: 'admin', 
            email: 'admin@gmail.com',
            name: 'Administrator'
          });
        } else {
          setError('Invalid admin credentials');
        }
      } else {
        // Driver login with Firebase Auth
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // Get driver data from database
        const driverRef = ref(database, `drivers/${user.uid}`);
        const snapshot = await get(driverRef);
        
        if (snapshot.exists()) {
          const driverData = snapshot.val();
          onLogin({ 
            type: 'driver', 
            uid: user.uid,
            email: user.email,
            ...driverData
          });
        } else {
          setError('Driver profile not found. Please register first.');
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Login</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Login As:</label>
            <select value={userType} onChange={(e) => setUserType(e.target.value)}>
              <option value="driver">Driver</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder={userType === 'admin' ? 'admin@gmail.com' : 'Enter your email'}
            />
          </div>
          
          <div className="form-group">
            <label>Password:</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder={userType === 'admin' ? 'admin123' : 'Enter your password'}
            />
          </div>
          
          {error && <div className="error-message">{error}</div>}
          
          <button type="submit" disabled={loading} className="auth-button">
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        {userType === 'driver' && (
          <p className="auth-link">
            Don't have an account? 
            <button onClick={onSwitchToRegister} className="link-button">
              Register here
            </button>
          </p>
        )}
      </div>
    </div>
  );
};

export default Login;