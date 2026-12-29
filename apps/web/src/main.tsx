import '@fontsource/el-messiri/arabic-600.css';
import '@fontsource/el-messiri/latin-600.css';
import '@fontsource-variable/readex-pro/wght.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import { prepareInstall } from './platform/install.js';
import { prepareSound } from './platform/sound.js';

prepareInstall();
prepareSound();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
