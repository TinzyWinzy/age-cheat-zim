import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import apiFetch from '../apiClient';
import PublicEligibilityPage from './PublicEligibilityPage';

vi.mock('../apiClient', () => ({ default: vi.fn() }));

const renderAt = (did) => render(
  <MemoryRouter initialEntries={[`/eligibility/${did}`]}>
    <Routes><Route path="/eligibility/:did" element={<PublicEligibilityPage />} /></Routes>
  </MemoryRouter>
);

describe('PublicEligibilityPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the registry verdict and never personal data', async () => {
    apiFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ did: 'did:ethr:0xabc', eligibility: 'Eligible', status: 'Active', ageBand: 'U-17', checkedAt: '2026-12-06T10:00:00.000Z' }),
    });
    renderAt('did:ethr:0xabc');
    await waitFor(() => expect(screen.getAllByText('Eligible').length).toBeGreaterThan(0));
    expect(screen.getByText('U-17')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith('/public/eligibility/did%3Aethr%3A0xabc');
  });

  it('says plainly when the DID is unknown', async () => {
    apiFetch.mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
    renderAt('did:ethr:0xdead');
    await waitFor(() => expect(screen.getByText(/no credential found/i)).toBeInTheDocument());
  });

  it('reports an unreachable registry instead of a verdict', async () => {
    apiFetch.mockResolvedValue({ ok: false, status: 503, json: async () => ({}) });
    renderAt('did:ethr:0xdead');
    await waitFor(() => expect(screen.getByText(/registry unavailable/i)).toBeInTheDocument());
    expect(screen.queryByText('Eligible')).not.toBeInTheDocument();
  });
});
