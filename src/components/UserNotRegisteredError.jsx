import React from 'react';

const UserNotRegisteredError = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#1a1a1a]">
      <div className="max-w-md w-full p-8 bg-[#2d2a26] rounded-xl border border-[#3d3a35]">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 mb-6 rounded-full bg-[#c23a3a]/20">
            <svg className="w-8 h-8 text-[#c23a3a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#f5f0e8] mb-4">Brak dostępu</h1>
          <p className="text-[#8b8580] mb-8">
            Twoje konto nie jest zarejestrowane w tej aplikacji. Skontaktuj się z administratorem, aby uzyskać dostęp.
          </p>
          <div className="p-4 bg-[#1a1a1a] rounded-lg text-sm text-[#8b8580]">
            <p>Jeśli uważasz, że to błąd, możesz:</p>
            <ul className="list-disc list-inside mt-2 space-y-1 text-left">
              <li>Sprawdzić, czy jesteś zalogowany na właściwe konto</li>
              <li>Skontaktować się z administratorem aplikacji</li>
              <li>Wylogować się i zalogować ponownie</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserNotRegisteredError;