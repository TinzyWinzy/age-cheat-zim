import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import apiFetch from '../apiClient';
import AthleteCredentialCard from './AthleteCredentialCard';

vi.mock('../apiClient', () => ({ default: vi.fn() }));

const renderCard = (did) => render(<MemoryRouter><AthleteCredentialCard did={did} /></MemoryRouter>);

describe('AthleteCredentialCard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is honest when no DID is linked: no fetch, no invented card', () => {
    renderCard(null);
    expect(screen.getByText(/no credential is linked to this account yet/i)).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('shows the live verdict for a linked DID', async () => {
    apiFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ eligibility: 'Eligible', name: 'T. Moyo', age: 14 }),
    });
    renderCard('did:ethr:0xabc');
    await waitFor(() => expect(screen.getByText('Eligible')).toBeInTheDocument());
    expect(screen.getByText('T. Moyo')).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith('/verify/did%3Aethr%3A0xabc');
  });

  it('marks an unregistered DID instead of pretending it is valid', async () => {
    apiFetch.mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
    renderCard('did:ethr:0xdead');
    await waitFor(() => expect(screen.getByText('Not registered')).toBeInTheDocument());
  });

  it('surfaces a registry failure as unavailable, never as eligible', async () => {
    apiFetch.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
    renderCard('did:ethr:0xdead');
    await waitFor(() => expect(screen.getByText('Status unavailable')).toBeInTheDocument());
    expect(screen.queryByText('Eligible')).not.toBeInTheDocument();
  });
});
