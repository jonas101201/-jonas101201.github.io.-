import { lazy, Suspense, type ReactNode } from 'react';
import { LearnPage } from '../pages/LearnPage';
import { useI18n } from '../i18n/context';
import { HashRouter, Route, Routes, Link } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout';
import { ProgressProvider } from '../hooks/ProgressProvider';
import { DatesPage, DateDetailPage } from '../pages/DatesPage';
import { Dashboard } from '../pages/Dashboard';
import { SubjectPage, SubjectsPage } from '../pages/Subjects';
import { MaterialsPage } from '../features/materials/MaterialsPage';
import { QuizList, QuizPage } from '../features/quizzes/QuizPages';
import { FlashcardList, FlashcardPage } from '../features/flashcards/FlashcardPages';
import { SearchPage } from '../pages/SearchPage';
import { StudySheetList, StudySheetPage } from '../features/study-sheets/StudySheetPages';
import { EmptyState } from '../components/ui';
const AboutPage = lazy(() => import('../pages/AboutPage').then(module => ({ default: module.AboutPage })));
const PrivacyPage = lazy(() => import('../pages/PrivacyPage').then(module => ({ default: module.PrivacyPage })));
const ClassroomPage = lazy(() => import('../pages/ClassroomPage').then(module => ({ default: module.ClassroomPage })));
const ExamPage = lazy(() => import('../pages/ExamPage').then(module => ({ default: module.ExamPage })));
import { SettingsPage } from '../pages/SettingsPage';
const MaterialPage = lazy(() => import('../features/materials/MaterialPage').then(module => ({ default: module.MaterialPage })));
const BlurtingList = lazy(() => import('../features/blurting/BlurtingPages').then(module => ({ default: module.BlurtingList })));
const BlurtingPage = lazy(() => import('../features/blurting/BlurtingPages').then(module => ({ default: module.BlurtingPage })));
const ProgressLayout = lazy(() => import('../features/progression/ProgressLayout').then(module => ({ default: module.ProgressLayout })));
const ProgressStoragePanel = lazy(() => import('../features/progression/ProgressStoragePanel').then(module => ({ default: module.ProgressStoragePanel })));
const ProgressOverview = lazy(() => import('../features/progression/ProgressOverview').then(module => ({ default: module.ProgressOverview })));
const RewardStore = lazy(() => import('../features/progression/RewardStore').then(module => ({ default: module.RewardStore })));
const Studio = lazy(() => import('../features/progression/Studio').then(module => ({ default: module.Studio })));
const Companion = lazy(() => import('../features/progression/Companion').then(module => ({ default: module.Companion })));
function Deferred({ children }: { children: ReactNode }) {
  const { tr } = useI18n();
  return <Suspense fallback={<p role="status">{tr('LernHub wird geladen')}</p>}>{children}</Suspense>;
}

export function App() {
  const { tr } = useI18n();
  return <HashRouter><ProgressProvider><Routes><Route element={<AppLayout/>}>
    <Route index element={<Dashboard/>}/><Route path="lernen" element={<LearnPage/>}/><Route path="einstellungen" element={<SettingsPage/>}/><Route path="speicher" element={<Deferred><AboutPage section="storage"/></Deferred>}/><Route path="faecher" element={<SubjectsPage/>}/>
    <Route path="faecher/:subjectId" element={<SubjectPage/>}/><Route path="faecher/:subjectId/lernfelder/:fieldId" element={<SubjectPage/>}/>
    <Route path="materialien" element={<MaterialsPage/>}/><Route path="materialien/:id" element={<Deferred><MaterialPage/></Deferred>}/>
    <Route path="lernzettel" element={<StudySheetList/>}/><Route path="lernzettel/:id" element={<StudySheetPage/>}/><Route path="lernzettel/:id/:topicId" element={<StudySheetPage/>}/>
    <Route path="quizze" element={<QuizList/>}/><Route path="quizze/:id" element={<QuizPage/>}/>
    <Route path="karteikarten" element={<FlashcardList/>}/><Route path="karteikarten/:id" element={<FlashcardPage/>}/>
    <Route path="termine" element={<DatesPage/>}/><Route path="termine/:id" element={<DateDetailPage/>}/><Route path="klasse" element={<Deferred><ClassroomPage/></Deferred>}/><Route path="pruefungstraining" element={<Deferred><ExamPage/></Deferred>}/>
    <Route path="datenschutz" element={<Deferred><PrivacyPage/></Deferred>}/>
    <Route path="suche" element={<SearchPage/>}/><Route path="ueber" element={<Deferred><AboutPage section="info"/></Deferred>}/>
    <Route path="blurting" element={<Deferred><BlurtingList/></Deferred>}/><Route path="blurting/:id" element={<Deferred><BlurtingPage/></Deferred>}/>
    <Route path="fortschritt" element={<Deferred><ProgressLayout/></Deferred>}>
      <Route index element={<Deferred><ProgressOverview/></Deferred>}/><Route path="store" element={<Deferred><RewardStore/></Deferred>}/><Route path="studio" element={<Deferred><Studio/></Deferred>}/><Route path="speicher" element={<Deferred><ProgressStoragePanel/></Deferred>}/><Route path="begleiter" element={<Deferred><Companion/></Deferred>}/>
    </Route>
    <Route path="*" element={<EmptyState title="Seite nicht gefunden"><Link className="text-link" to="/">{tr('Zur Übersicht')}</Link></EmptyState>}/>
  </Route></Routes></ProgressProvider></HashRouter>;
}
