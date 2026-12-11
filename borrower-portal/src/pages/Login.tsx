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
    <div>
      <h1>LoanDesk Login</h1>

      <form onSubmit={handleLogin}>
        <input
          type="tel"
          placeholder="Mobile number"
          value={mobile}
          maxLength={10}
          onChange={(event) => setMobile(event.target.value)}
        />

        <input
          type="text"
          placeholder="Enter OTP"
          value={otp}
          maxLength={6}
          onChange={(event) => setOtp(event.target.value)}
        />

        <button type="submit">Login</button>
      </form>

      {error && <p>{error}</p>}
    </div>
  );
}

export default Login;