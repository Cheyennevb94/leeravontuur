import { describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe('ReportScanner (leerplan, voortgang, afdrukken) – fictieve rapporten', () => {
  it('toont leerplan, evolutie over rapporten en een afdrukbaar oefenblad', async () => {
    cleanup();
    await resetDBForTests();
    const { saveReport } = await import('../../homework/reportRepo');
    const base = { childId: child.id, period: '', teacherComment: '', source: 'manueel' as const, updatedAt: '' };
    const l = (id: string, part: string, score: number, max = 20) => ({ id, subject: 'wiskunde' as const, part, scale: 'punten' as const, score, max, raw: '', unsure: false, confirmed: true });
    await saveReport({ ...base, id: 'r1', title: 'Herfstrapport', date: '2026-10-25', createdAt: '2026-10-25T10:00:00.000Z', lines: [l('a', 'Breuken', 8), l('b', 'Getallenkennis', 15)] });
    await saveReport({ ...base, id: 'r2', title: 'Kerstrapport', date: '2026-12-20', createdAt: '2026-12-20T10:00:00.000Z', lines: [l('c', 'Breuken', 10), l('d', 'Getallenkennis', 18)] });
    render(<ReportScanner child={child} />);
    const buttons = await screen.findAllByRole('button', { name: 'Bekijk analyse' });
    fireEvent.click(buttons[0]); // nieuwste eerst
    expect(await screen.findByRole('heading', { name: 'Persoonlijk leerplan' })).toBeInTheDocument();
    expect(screen.getByText(/Dit stond ook op het vorige rapport/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Voortgang over je rapporten' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Wiskunde – Breuken: Herfstrapport 8\/20, Kerstrapport 10\/20/ })).toBeInTheDocument();
    const printRoot = document.body.querySelector('.rp-print-root')!;
    expect(printRoot.textContent).toMatch(/Mijn oefenblad/);
    expect(printRoot.textContent).toMatch(/Oplossingen/);
    expect(printRoot.textContent).not.toMatch(/Opmerking van de leerkracht/);
  });
  it('markeert onzekere herkenning met de reden', async () => {
    await resetDBForTests();
    const { parseReportText } = await import('../../homework/report');
    const p = parseReportText('Wiskunde\nGetallenkennis 16/20 18/20');
    expect(p.lines[0].why).toMatch(/meerdere scores/);
  });
});
