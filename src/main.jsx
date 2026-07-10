import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ThemeProvider } from './components/theme/ThemeProvider.jsx';
import { AccountProvider } from './lib/account.jsx';
import { AuthRuntime, NetCordAuthProvider } from './auth/AuthRuntime.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <NetCordAuthProvider>
      <ThemeProvider defaultTheme="dark">
        <BrowserRouter>
          <AuthRuntime>
            <AccountProvider>
              <App />
            </AccountProvider>
          </AuthRuntime>
        </BrowserRouter>
      </ThemeProvider>
    </NetCordAuthProvider>
  </React.StrictMode>
);
