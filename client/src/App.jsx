import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './lib/LanguageContext';
import ChatBot from './components/ChatBot';
import MusicPlayer from './components/MusicPlayer';
import ThemeToggle from './components/ThemeToggle';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import CaregiverLoginPage from './pages/CaregiverLoginPage';
import CaregiverDashboardPage from './pages/CaregiverDashboardPage';
import PatientHomePage from './pages/PatientHomePage';
import PatientActivityPage from './pages/PatientActivityPage';
export default function App() {
    return (<LanguageProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />}/>
          <Route path="/login" element={<LoginPage />}/>
          <Route path="/caregiver/login" element={<CaregiverLoginPage />}/>
          <Route path="/caregiver/dashboard" element={<CaregiverDashboardPage />}/>
          <Route path="/app" element={<PatientHomePage />}/>
          <Route path="/app/activity" element={<PatientActivityPage />}/>
          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes>
        <ThemeToggle />
        <MusicPlayer />
        <ChatBot />
      </BrowserRouter>
    </LanguageProvider>);
}
