import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from '../../App';

test('renders the AgeTrust landing experience for a signed out visitor', () => {
  render(<App />);
  expect(screen.getAllByText(/AgeTrust Zimbabwe/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/Sign in to AgeTrust/i)).toBeInTheDocument();
});
