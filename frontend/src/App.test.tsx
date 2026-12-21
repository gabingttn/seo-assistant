import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
    cleanup();
});

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const fakeResponse = (data: unknown, ok = true) => ({ ok, json: async () => data });

const websites = [{ id: 1, name: 'Site A', url: 'https://site-a.fr/' }];

beforeEach(() => {
    fetchMock.mockReset();
});

describe('App', () => {
    it('loads the websites into the select', async () => {
        fetchMock.mockResolvedValueOnce(fakeResponse({ websites }));

        render(<App />);

        expect(await screen.findByRole('option', { name: 'Site A' })).toBeInTheDocument();
    });
    it('shows the assistant answer', async () => {
        fetchMock.mockResolvedValueOnce(fakeResponse({ websites }));
        fetchMock.mockResolvedValueOnce(fakeResponse({ answer: 'Voici mes conseils' }));

        const user = userEvent.setup();
        render(<App />);

        // attendre que le site soit chargé (sinon le bouton est désactivé)
        await screen.findByRole('option', { name: 'Site A' });

        await user.type(screen.getByPlaceholderText('Votre question…'), 'Ma question');
        await user.click(screen.getByRole('button', { name: 'Ask' }));

        expect(await screen.findByText('Voici mes conseils')).toBeInTheDocument();
    });
    it('shows an error when the question fails', async () => {
        fetchMock.mockResolvedValueOnce(fakeResponse({ websites }));
        fetchMock.mockResolvedValueOnce(fakeResponse({ error: 'Question failed' }, false));

        const user = userEvent.setup();
        render(<App />);
        await screen.findByRole('option', { name: 'Site A' });

        const input = screen.getByPlaceholderText('Votre question…');
        await user.type(input, 'Ma question');
        await user.click(screen.getByRole('button', { name: 'Ask' }));

        expect(await screen.findByText('Oops, something went wrong! Try again')).toBeInTheDocument();
        expect(input).toHaveValue('Ma question');
    });
});

