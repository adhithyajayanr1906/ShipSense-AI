import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../context/AppContext';
import { ActionCenterPage } from '../pages/ActionCenterPage';

describe('ShipSense AI UI smoke tests', () => {
  it('renders Action Center with honest sandbox mode data and approval controls', async () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <ActionCenterPage />
        </AppProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Action Center')).toBeTruthy();
    expect(await screen.findByText(/Post blocker alignment comment on PAY-104/i)).toBeTruthy();
    expect(screen.getAllByText(/Review & Approve Action/i).length).toBeGreaterThan(0);
  });
});
