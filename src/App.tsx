// src/App.tsx

import React from 'react';
import { Toaster } from 'sonner';
import AppRouter from '@/app/router';

const App: React.FC = () => {
  return (
    <>
      <AppRouter />

      <Toaster
        position="top-right"
        theme="dark"
        toastOptions={{
          style: {
            background: '#080C10',
            border: '1px solid rgba(201, 168, 76, 0.3)',
            color: '#F0EDE6',
          },
        }}
      />
    </>
  );
};

export default App;
