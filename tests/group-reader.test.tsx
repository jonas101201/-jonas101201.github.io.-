// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../src/i18n/LanguageProvider';
import { StudySheetPage } from '../src/features/study-sheets/StudySheetPages';

afterEach(cleanup);
it('öffnet die vier Lernziele ohne Prüfungsmodus und behält die Lesestufe', async () => {
  const user = userEvent.setup();
  render(<LanguageProvider><MemoryRouter initialEntries={['/lernzettel/bk2-lf5']}>
    <Routes><Route path="/lernzettel/:id/:topicId?" element={<StudySheetPage/>}/></Routes>
  </MemoryRouter></LanguageProvider>);
  await screen.findByText('Was macht eine Gruppe aus?');
  expect(screen.queryByRole('button', { name: 'Prüfung' })).toBeNull();
  await user.click(screen.getByText('Ausführlich'));
  await user.click(screen.getByText('Als sicher markieren'));
  await user.click(screen.getByRole('link',{name:'Gruppenphasen'}));
  expect(screen.getByText('1 von 4 sicher')).toBeTruthy();
  expect(screen.getByText('Ausführlich').getAttribute('aria-pressed')).toBe('true');
  expect(document.querySelectorAll('.gr-timeline details[open]')).toHaveLength(5);
  await user.click(screen.getByText('Kompakt'));
  expect(document.querySelectorAll('.gr-timeline details[open]')).toHaveLength(1);
  expect(screen.getByRole('link',{name:/Quiz · Schwer/}).getAttribute('href')).toBe('/quizze/bk2-lf5-gruppen-transfer');
});
