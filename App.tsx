
import React, { useContext } from 'react';
import { GlobalStateProvider, GlobalStateContext } from './context/GlobalStateContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
// A library like react-hot-toast would be added in a real project's package.json
// For this environment, we'll create a simple placeholder.
const Toaster = () => <div id="toaster-placeholder" className="hidden"></div>;

const AppContent: React.FC = () => {
    const { state } = useContext(GlobalStateContext);

    return state.isAuthenticated ? <DashboardPage /> : <AuthPage />;
};

const App: React.FC = () => {
    return (
        <GlobalStateProvider>
            <AppContent />
            <Toaster />
        </GlobalStateProvider>
    );
};

export default App;
