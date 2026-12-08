import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ReportScanner } from './ReportScanner';
import { listReports } from '../../homework/reportRepo';
import { resetDBForTests } from '../../db/db';
import type { ChildProfile } from '../../domain/types';

const child = { id: 'fictief-kind', name: 'Testkind', grade: 3 } as unknown as ChildProfile;

describe('ReportScanner (handmatig invoeren)', () => {
  it('vult een rapport in, vraagt bevestiging en toont de analyse', async () => {
    await resetDBForTests();
    render(<ReportScanner child={child} />);
    fireEvent.click(await screen.findByRole('button', { name: /Nieuw rapport/ }));
    fireEvent.click(screen.getByRole('button', { name: /Zelf invullen/ }));
    fireEvent.change(screen.getByPlaceholderText('(hele vak)'), { target: { value: 'Breuken' } });
    fireEvent.change(screen.getByLabelText('Score regel 1'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Maximum regel 1'), { target: { value: '10' } });
    // Zonder vinkje wordt niets bewaard.
    fireEvent.click(screen.getByRole('button', { name: /Bewaar en analyseer/ }));
    expect(await screen.findByText(/Bevestig elke regel/)).toBeInTheDocument();
    expect(await listReports(child.id)).toHaveLength(0);
    fireEvent.click(screen.getByRole('checkbox', { name: /Klopt met het rapport/ }));
    fireEvent.click(screen.getByRole('button', { name: /Bewaar en analyseer/ }));
    expect(await screen.findByRole('heading', { name: 'Oefenvoorstel' })).toBeInTheDocument();
    expect(screen.getAllByText(/Breuken/).length).toBeGreaterThan(0);
    await waitFor(async () => expect(await listReports(child.id)).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: /Goedkeuren/ }));
    await waitFor(async () => expect((await listReports(child.id))[0].plan?.status).toBe('goedgekeurd'));
  });
});
