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
import { UpdateBanner } from './pwa/UpdateBanner';
import { SupportLayer } from './support/SupportLayer';
import { isBusyRoute, setLessonActive } from './pwa/update';
import { lazy, Suspense, useEffect } from 'react';

// Huiswerkschermen laden pas als ze nodig zijn (OCR en PDF zijn groot).
const ScanFlow = lazy(() => import('./screens/hw/ScanFlow').then((m) => ({ default: m.ScanFlow })));
const CoachScreen = lazy(() => import('./screens/hw/CoachScreen').then((m) => ({ default: m.CoachScreen })));
const DictationHub = lazy(() => import('./screens/hw/Dictation').then((m) => ({ default: m.DictationHub })));
const DictationRun = lazy(() => import('./screens/hw/Dictation').then((m) => ({ default: m.DictationRun })));
const DictationCheck = lazy(() => import('./screens/hw/Dictation').then((m) => ({ default: m.DictationCheck })));
const SpellingTrainer = lazy(() => import('./screens/hw/Practice').then((m) => ({ default: m.SpellingTrainer })));
const ReadingCoach = lazy(() => import('./screens/hw/Practice').then((m) => ({ default: m.ReadingCoach })));
const TestPrep = lazy(() => import('./screens/hw/Practice').then((m) => ({ default: m.TestPrep })));
const FrenchHome = lazy(() => import('./screens/french/FrenchHome').then((m) => ({ default: m.FrenchHome })));
const ReligionHome = lazy(() => import('./screens/religions/ReligionHome').then((m) => ({ default: m.ReligionHome })));
const RemoteParent = lazy(() => import('./screens/hw/RemoteParent').then((m) => ({ default: m.RemoteParent })));
// Inclusief 8/12: welkomstpagina en demo laden apart (hoofdbundel blijft even zwaar).
const Welcome = lazy(() => import('./screens/welcome/Welcome').then((m) => ({ default: m.Welcome })));
const DemoApp = lazy(() => import('./demo/DemoApp').then((m) => ({ default: m.DemoApp })));
const Tour = lazy(() => import('./demo/Tour').then((m) => ({ default: m.Tour })));
const AvatarStyles = lazy(() => import('./screens/welcome/AvatarStyles').then((m) => ({ default: m.AvatarStyles })));
const LeesInstellingen = lazy(() => import('./screens/support/LeesInstellingen').then((m) => ({ default: m.LeesInstellingen })));
const DailySession = lazy(() => import('./screens/session/DailySession').then((m) => ({ default: m.DailySession })));
const AtelierHome = lazy(() => import('./screens/atelier/AtelierHome').then((m) => ({ default: m.AtelierHome })));

export default function App() {
  const { route, child, ready, go } = useApp();
  // Tijdens een les, spel of dictee nooit een update tonen of uitvoeren.
  useEffect(() => { setLessonActive(isBusyRoute(route.name)); }, [route.name]);
  if (!ready) return <p className="p-8 text-center text-xl">Even laden…</p>;
  const needsChild = ['home', 'lesson', 'games', 'game', 'shop', 'collection', 'wardrobe', 'arabic', 'settings', 'scan', 'coach', 'dictee', 'dicteeRun', 'dicteeCheck', 'spelling', 'lezen', 'toets', 'french', 'religion', 'atelier', 'sessie'].includes(route.name);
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
      case 'welcome': view = <Welcome />; break;
      case 'demo': view = <Tour />; break;
      case 'demoMenu': view = <DemoApp />; break;
      case 'stijlen': view = <AvatarStyles />; break;
      case 'atelier': view = <AtelierHome />; break;
      case 'leesinstellingen': view = <LeesInstellingen key={route.childId} childId={route.childId} />; break;
      case 'sessie': view = <DailySession />; break;
      case 'french': view = <FrenchHome grade={child!.grade} onBack={() => go({ name: 'home' })} />; break;
      case 'religion': view = <ReligionHome course={child!.schoolCourse ?? 'onbekend'} islamEnabled={child!.arabicEnabled} onBack={() => go({ name: 'home' })} />; break;
    }
  return (
    <>
      {/* Deel 4: persoonlijke leerondersteuning (leesmodus, liniaal, Rustig lezen) vóór de schermen. */}
      <SupportLayer child={child} route={route.name} />
      <Suspense fallback={<p className="p-8 text-center text-xl">Even laden…</p>}>{view}</Suspense>
      <UpdateBanner />
    </>
  );
}
