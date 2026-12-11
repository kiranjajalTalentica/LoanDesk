import { useState } from 'react';
import Login from './pages/Login';
import ApplyLoan from './pages/ApplyLoan';
import ApplicationStatus from './pages/ApplicationStatus';

interface AuthUser {
  id: string;
  name: string;
  role: 'OPS' | 'CREDIT';
}

function App() {
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(() => {
    const savedUser = localStorage.getItem('user');

    return savedUser ? JSON.parse(savedUser) : null;
  });

  function handleLogout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    setUser(null);
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div>
      <header>
        <h2>Welcome, {user.name}</h2>
        <p>Role: {user.role}</p>
        <button onClick={handleLogout}>Logout</button>
      </header>

      <ApplyLoan onApplicationCreated={setApplicationId} />
      <ApplicationStatus role={user.role} applicationId={applicationId} />
    </div>
  );
}

export default App;