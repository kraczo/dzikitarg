import React from 'react';

export const supportMessage = 'Wystąpił błąd. Spróbuj ponownie za chwilę.';

export function SupportContact() {
  return <>Jeśli potrzebujesz pomocy, napisz na <a className="underline" href="mailto:pomoc@dzikitarg.pl">pomoc@dzikitarg.pl</a>.</>;
}

export default function SupportError({message = supportMessage}) {
  return <>{message} <SupportContact/></>;
}
