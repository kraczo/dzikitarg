import React from 'react';
import SupportError from '@/components/SupportError';

const messages = {
  invalid_password_length:'Hasło musi mieć od 12 do 128 znaków.',
  invalid_email:'Wpisz poprawny adres e-mail.',
  email_in_use:'Ten adres jest już przypisany do konta. Zaloguj się lub skorzystaj z odzyskiwania hasła.',
  invalid_credentials:'Nieprawidłowy e-mail lub hasło.',
  email_unverified:'Potwierdź adres e-mail. Aby otrzymać kolejny kod, ponów rejestrację z tym samym hasłem.',
  invalid_or_expired_code:'Kod jest nieprawidłowy lub już wygasł. Sprawdź wiadomość albo wybierz „Wyślij ponownie”.',
  invalid_or_expired_token:'Ten link już wygasł. Poproś o nowy link do ustawienia hasła.',
  invalid_request:'Sprawdź dane w formularzu i spróbuj ponownie.',
};

export function authErrorMessage(error) {
  if (Object.hasOwn(messages, error.message)) return messages[error.message];
  if (error.status === 429) return 'Zbyt wiele prób. Spróbuj ponownie później.';
  const message = error.message === 'verification_email_unavailable'
    ? 'Nie udało się wysłać kodu. Spróbuj ponownie za chwilę, używając tego samego adresu i hasła.' : undefined;
  return React.createElement(SupportError, {message});
}
