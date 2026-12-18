
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import Login from './pages/Login';
import ApplyLoan from './pages/ApplyLoan';
import ApplicationsList from './components/ApplicationsList';
import './App.css';

interface AuthUser {
  id: string;
  name: string;
  role: 'OPS' | 'CREDIT';
}

function App() {
  const queryClient = useQueryClient();

  const [user, setUser] = useState<AuthUser | null>(() => {
    const savedUser = localStorage.getItem('user');

    return savedUser ? JSON.parse(savedUser) : null;
  });

  function handleLogout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');

    queryClient.clear();

    setUser(null);
  }

  function handleApplicationCreated() {
    queryClient.invalidateQueries({
      queryKey: ['applications'],
    });
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h2>Welcome, {user.name}</h2>
          <p>Role: {user.role}</p>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <ApplyLoan
        onApplicationCreated={handleApplicationCreated}
      />

      <ApplicationsList role={user.role} />
    </div>
  );
}

export default App;
