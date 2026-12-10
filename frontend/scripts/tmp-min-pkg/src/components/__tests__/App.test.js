import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import App from '../../App';

test('renders app title', () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>
  );
  const title = screen.getByText(/AgeTrust Zimbabwe/i);
  expect(title).toBeInTheDocument();
});
