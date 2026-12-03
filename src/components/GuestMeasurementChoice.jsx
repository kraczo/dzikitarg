import { chooseGuestMeasurement, useGuestMeasurement } from '@/lib/guestMeasurement';

export default function GuestMeasurementChoice() {
  const choice = useGuestMeasurement();
  const enabled = Boolean(choice && choice !== 'off');
  return (
    <section aria-label="Statystyki wizyt gości" className="rounded-xl border p-4">
      <label className="flex items-center gap-2 font-semibold">
        <input type="checkbox" checked={enabled} onChange={event => chooseGuestMeasurement(event.target.checked)} />
        Uwzględniaj moje wizyty jako gościa w statystykach
      </label>
      <p className="mt-2 text-sm">Włączenie tej opcji zapisuje w przeglądarce losowy identyfikator, dzięki któremu kolejne wizyty można policzyć jako wizyty jednego gościa.</p>
    </section>
  );
}
