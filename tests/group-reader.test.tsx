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

it('öffnet die sieben Lernziele des dritten GLN mit eigenen Markierungen und Übungen für BK1 LF3', async () => {
  const user = userEvent.setup();
  render(<LanguageProvider><MemoryRouter initialEntries={['/lernzettel/bk1-lf3-gln3']}>
    <Routes><Route path="/lernzettel/:id/:topicId?" element={<StudySheetPage/>}/></Routes>
  </MemoryRouter></LanguageProvider>);
  await screen.findByText('Kategoriale Bindungstypen');
  expect(document.querySelectorAll('.gr-goals a')).toHaveLength(7);
  expect(document.querySelectorAll('.binding-rows > li')).toHaveLength(4);
  await user.click(screen.getByText('Als sicher markieren'));
  await user.click(screen.getByText('Ausführlich'));
  await user.click(screen.getByRole('link',{name:'Störungen'}));
  expect(screen.getByText('1 von 7 sicher')).toBeTruthy();
  expect(screen.getByText('Reaktive Bindungsstörung')).toBeTruthy();
  expect(document.querySelectorAll('.binding-rows > li .binding-action')).toHaveLength(3);
  await user.click(screen.getByRole('link',{name:'Arbeitsmodelle'}));
  expect(document.querySelectorAll('.binding-rows .binding-symbol')).toHaveLength(4);
  expect(document.querySelector('.material-sources')?.hasAttribute('open')).toBe(false);
  await user.click(screen.getByText('Kompakt'));
  expect(screen.getByText('Bin ich Hilfe wert? Ist jemand für mich da?')).toBeTruthy();
  expect(document.querySelector('.binding-action')).toBeNull();
  await user.click(screen.getByRole('link',{name:'Repräsentation'}));
  expect(screen.getByRole('heading',{level:1}).textContent).toBe('Bindungsrepräsentation');
  expect(screen.getByRole('link',{name:/Quiz · Leicht/}).getAttribute('href')).toBe('/quizze/bk1-lf3-bindung-quiz');
});
