import { CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PaymentDetailsNotice({ user, listings }) {
  if (!user || user.blik_number?.trim() || user.bank_account?.trim() ||
      !listings.some(item => item.type === 'listing')) return null;

  return (
    <aside className="mb-4 flex items-start gap-3 rounded-xl border border-[#c4a77d]/50 bg-[#2d2a26] p-4">
      <CreditCard aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#c4a77d]" />
      <div className="space-y-2 text-sm">
        <p className="text-[#f5f0e8]">Możesz już przyjmować zamówienia. Zapisz numer telefonu do BLIK lub rachunek w profilu, aby kupujący mógł zapłacić od razu. Możesz również przesłać dane osobno do zamówienia.</p>
        <Link to="/EditProfile#dane-do-platnosci" className="inline-block font-semibold text-[#c4a77d] underline underline-offset-4">
          Uzupełnij dane do płatności
        </Link>
      </div>
    </aside>
  );
}
