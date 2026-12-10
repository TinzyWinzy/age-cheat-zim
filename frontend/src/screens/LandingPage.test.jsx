import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from './LandingPage';

describe('LandingPage', () => {
  it('opens with the product thesis and the primary action', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1, name: /matter of opinion/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in to agetrust/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /how verification works/i })).toBeInTheDocument();
  });

  it('renders the credential card as an illustration, not a claim', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    expect(screen.getByLabelText(/illustration of an agetrust team card/i)).toBeInTheDocument();
    expect(screen.getByText(/what the gate sees/i)).toBeInTheDocument();
  });

  it('covers the full story: problem, mechanism, field, audiences', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /age cheating is not a paperwork problem/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /one identity\. three moves\./i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /the signal dies at the pitch/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /one system, a role for every hand/i })).toBeInTheDocument();
  });
});
