import { ArabicHome } from './screens/ArabicHome';
import { Wardrobe } from './screens/Wardrobe';
import { useApp } from './app/AppContext';
import { ProfilePicker } from './screens/ProfilePicker';
import { Onboarding } from './screens/Onboarding';
import { ChildHome } from './screens/ChildHome';
import { LessonPlayer } from './screens/LessonPlayer';
import { GameScreen, GamesHub } from './games/GameScreens';
import { ChildSettings, Collection, Shop } from './screens/ChildPages';
import { ParentGateRoute } from './screens/ParentGate';
import { ParentDashboard } from './screens/ParentDashboard';
import { PrintWorkbook } from './screens/PrintWorkbook';
import { UpdatePrompt } from './components/UpdatePrompt';
import { lazy, Suspense } from 'react';

// Huiswerkschermen laden pas als ze nodig zijn (OCR en PDF zijn groot).
const ScanFlow = lazy(() => import('./screens/hw/ScanFlow').then((m) => ({ default: m.ScanFlow })));
const CoachScreen = lazy(() => import('./screens/hw/CoachScreen').then((m) => ({ default: m.CoachScreen })));
const DictationHub = lazy(() => import('./screens/hw/Dictation').then((m) => ({ default: m.DictationHub })));
const DictationRun = lazy(() => import('./screens/hw/Dictation').then((m) => ({ default: m.DictationRun })));
const DictationCheck = lazy(() => import('./screens/hw/Dictation').then((m) => ({ default: m.DictationCheck })));
const SpellingTrainer = lazy(() => import('./screens/hw/Practice').then((m) => ({ default: m.SpellingTrainer })));
const ReadingCoach = lazy(() => import('./screens/hw/Practice').then((m) => ({ default: m.ReadingCoach })));
const TestPrep = lazy(() => import('./screens/hw/Practice').then((m) => ({ default: m.TestPrep })));
const RemoteParent = lazy(() => import('./screens/hw/RemoteParent').then((m) => ({ default: m.RemoteParent })));

export default function App() {
  const { route, child, ready } = useApp();
  if (!ready) return <p className="p-8 text-center text-xl">Even laden…</p>;
  const needsChild = ['home', 'lesson', 'games', 'game', 'shop', 'collection', 'wardrobe', 'arabic', 'settings', 'scan', 'coach', 'dictee', 'dicteeRun', 'dicteeCheck', 'spelling', 'lezen', 'toets'].includes(route.name);
  let view;
  if (needsChild && !child) view = <ProfilePicker />;
  else
    switch (route.name) {
      case 'pick': view = <ProfilePicker />; break;
      case 'onboarding': view = <Onboarding />; break;
      case 'home': view = <ChildHome />; break;
      case 'lesson': view = <LessonPlayer key={route.lesson.id} lesson={route.lesson} />; break;
      case 'games': view = <GamesHub />; break;
      case 'game': view = <GameScreen key={route.game} id={route.game} />; break;
      case 'shop': view = <Shop />; break;
      case 'collection': view = <Collection />; break;
      case 'wardrobe': view = <Wardrobe />; break;
      case 'arabic': view = <ArabicHome />; break;
      case 'settings': view = <ChildSettings />; break;
      case 'parentGate': view = <ParentGateRoute />; break;
      case 'parent': view = <ParentDashboard />; break;
      case 'print': view = <PrintWorkbook />; break;
      case 'scan': view = <ScanFlow key={route.purpose} purpose={route.purpose} />; break;
      case 'coach': view = <CoachScreen key={route.homeworkId ?? 'vrij'} homeworkId={route.homeworkId} check={route.check} />; break;
      case 'dictee': view = <DictationHub editList={route.editList} />; break;
      case 'dicteeRun': view = <DictationRun key={route.listId + route.mode + route.support} {...route} />; break;
      case 'dicteeCheck': view = <DictationCheck resultId={route.resultId} />; break;
      case 'spelling': view = <SpellingTrainer />; break;
      case 'lezen': view = <ReadingCoach homeworkId={route.homeworkId} />; break;
      case 'toets': view = <TestPrep />; break;
      case 'gsmOuder': view = <RemoteParent />; break;
    }
  return (
    <>
      <Suspense fallback={<p className="p-8 text-center text-xl">Even laden…</p>}>{view}</Suspense>
      <UpdatePrompt />
    </>
  );
}
