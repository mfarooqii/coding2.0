import { useState } from 'react';
import { ToastProvider } from './hooks/useToast.jsx';
import CourseSelect from './pages/CourseSelect.jsx';
import Workspace from './pages/Workspace.jsx';

export default function App() {
  const [screen, setScreen] = useState('courses'); // 'courses' | 'workspace'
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
      {screen === 'courses'
        ? <CourseSelect onSelect={handleSelectCourse} />
        : <Workspace courseId={selectedCourse} onBack={handleBack} />
      }
    </ToastProvider>
  );
}
