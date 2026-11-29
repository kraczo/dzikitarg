import React, { useId, useState } from 'react';
import { Star } from 'lucide-react';

export default function RatingStars({ label, value, onChange }) {
  const group = useId();
  const [hover, setHover] = useState(0);
  return <fieldset className="rating-stars">
    <legend>{label}</legend>
    <div onPointerLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(star => <label key={star}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setHover(star); }}>
        <input type="radio" name={group} value={star} checked={value === star}
          aria-label={star + ' / 5'} onChange={() => onChange(star)} />
        <Star aria-hidden="true" fill={star <= (hover || value) ? 'currentColor' : 'none'} />
      </label>)}
    </div>
  </fieldset>;
}
