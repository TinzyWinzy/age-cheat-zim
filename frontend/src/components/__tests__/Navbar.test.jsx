import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, beforeEach } from 'vitest';
import Navbar from '../Navbar';
import { AuthProvider } from '../../contexts/AuthContext';

const renderNavbar = () => render(
  <AuthProvider>
    <MemoryRouter>
      <Navbar />
    </MemoryRouter>
  </AuthProvider>
);

beforeEach(() => {
  localStorage.clear();
});

test('renders brand, help and login for a signed out visitor', () => {
  renderNavbar();
  expect(screen.getByText(/AgeTrust Zimbabwe/i)).toBeInTheDocument();
  expect(screen.getByText(/Help/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Login/i })).toBeInTheDocument();
});

test('renders role navigation for a signed in admin', () => {
  localStorage.setItem('agetrust_user', JSON.stringify({ id: 1, name: 'Admin User', email: 'admin@agetrust.zw', role: 'admin' }));
  localStorage.setItem('agetrust_token', 'test-token');
  renderNavbar();
  expect(screen.getByText(/Workspace/i)).toBeInTheDocument();
  expect(screen.getByText(/Register Athlete/i)).toBeInTheDocument();
  expect(screen.getByText(/Verify ID/i)).toBeInTheDocument();
  expect(screen.getByText(/Admin User/i)).toBeInTheDocument();
});
