import { useState } from 'react';

interface AuthUser {
  id: string;
  name: string;
  role: 'OPS' | 'CREDIT';
}

interface LoginProps {
  onLogin: (user: AuthUser) => void;
}

function Login({ onLogin }: LoginProps) {
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError('');

    try {
      const response = await fetch('http://localhost:3000/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mobile, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));

      onLogin(data.user);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Something went wrong',
      );
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <h1>LoanDesk</h1>
        <p className="login-subtitle">Sign in to manage loan applications</p>

        <form className="login-form" onSubmit={handleLogin}>
          <div className="form-group">
            <label htmlFor="login-mobile">Mobile number</label>
            <input
              id="login-mobile"
              type="tel"
              placeholder="Enter 10-digit mobile number"
              value={mobile}
              maxLength={10}
              onChange={(event) => setMobile(event.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-otp">OTP</label>
            <input
              id="login-otp"
              type="text"
              inputMode="numeric"
              placeholder="Enter OTP"
              value={otp}
              maxLength={6}
              onChange={(event) => setOtp(event.target.value)}
            />
          </div>

          <button type="submit">Login</button>
        </form>

        {error && <p className="error-message">{error}</p>}
      </div>
    </main>
  );
}

export default Login;