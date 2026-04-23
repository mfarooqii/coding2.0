import { useState } from 'react';
import { ToastProvider } from './hooks/useToast.jsx';
import CourseSelect from './pages/CourseSelect.jsx';
import Workspace from './pages/Workspace.jsx';
import SmokeTests from './pages/SmokeTests.jsx';

export default function App() {
  const [screen, setScreen] = useState('courses'); // 'courses' | 'workspace' | 'smoke-tests'
  const [selectedCourse, setSelectedCourse] = useState(null);

  const handleSelectCourse = (courseId) => {
    setSelectedCourse(courseId);
    setScreen('workspace');
  };

  const handleBack = () => {
    setScreen('courses');
    setSelectedCourse(null);
  };

  return (
    <ToastProvider>
      {screen === 'smoke-tests'
        ? <SmokeTests onBack={() => setScreen('courses')} />
        : screen === 'workspace'
        ? <Workspace courseId={selectedCourse} onBack={handleBack} />
        : <CourseSelect onSelect={handleSelectCourse} onOpenSmokeTests={() => setScreen('smoke-tests')} />
      }
    </ToastProvider>
  );
}
