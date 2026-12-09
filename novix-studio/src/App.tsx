import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AnimatePresence, motion } from 'motion/react';
import { useNovixStore } from './store/useNovixStore';
import { HomeScreen } from './screens/HomeScreen';
import { NewProjectScreen } from './screens/NewProjectScreen';
import { ProjectsScreen } from './screens/ProjectsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { WorkspaceScreen } from './screens/WorkspaceScreen';
import { BottomNavigation } from './components/ds/BottomNavigation';
import { ToastNotification } from './components/ds/ToastNotification';
import { ExportDialog } from './components/studio/ExportDialog';

export default function App() {
  const activeTab = useNovixStore((s) => s.activeTab);
  const activeScreen = useNovixStore((s) => s.activeScreen);
  const projects = useNovixStore((s) => s.projects);
  const setTab = useNovixStore((s) => s.setTab);
  const exportModalProjectId = useNovixStore((s) => s.exportModalProjectId);
  const setExportModalProjectId = useNovixStore((s) => s.setExportModalProjectId);

  const exportProject = projects.find((p) => p.id === exportModalProjectId) ?? null;
  const showBottomNav =
    activeScreen === 'home' || activeScreen === 'projects' || activeScreen === 'settings';

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      void StatusBar.setBackgroundColor({ color: '#0B100E' }).catch(() => {});
    }
  }, []);

  return (
    <div className="min-h-screen novix-ambient-bg text-[#F7F5EF] flex flex-col">
      <ToastNotification />

      <main className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScreen}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col"
          >
            {activeScreen === 'home' && <HomeScreen />}
            {activeScreen === 'new-project' && <NewProjectScreen />}
            {activeScreen === 'projects' && <ProjectsScreen />}
            {activeScreen === 'settings' && <SettingsScreen />}
            {activeScreen === 'workspace' && <WorkspaceScreen />}
          </motion.div>
        </AnimatePresence>
      </main>

      {showBottomNav && (
        <BottomNavigation
          activeTab={activeTab}
          onSelectTab={setTab}
          projectCount={projects.length}
        />
      )}

      <ExportDialog
        project={exportProject}
        open={Boolean(exportProject)}
        onClose={() => setExportModalProjectId(null)}
      />
    </div>
  );
}
