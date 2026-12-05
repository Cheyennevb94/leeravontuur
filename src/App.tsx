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

export default function App() {
  const { route, child, ready } = useApp();
  if (!ready) return <p className="p-8 text-center text-xl">Even laden…</p>;
  const needsChild = ['home', 'lesson', 'games', 'game', 'shop', 'collection', 'wardrobe', 'arabic', 'settings'].includes(route.name);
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
    }
  return (
    <>
      {view}
      <UpdatePrompt />
    </>
  );
}
