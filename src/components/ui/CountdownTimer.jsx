import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

export default function CountdownTimer({ endTime, onEnd, size = 'normal' }) {
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  function calculateTimeLeft() {
    const difference = new Date(endTime) - new Date();
    
    if (difference <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    }

    return {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((difference / 1000 / 60) % 60),
      seconds: Math.floor((difference / 1000) % 60),
      expired: false
    };
  }

  useEffect(() => {
    const timer = setInterval(() => {
      const newTimeLeft = calculateTimeLeft();
      setTimeLeft(newTimeLeft);
      if (newTimeLeft.expired && onEnd) {
        onEnd();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [endTime]);

  if (timeLeft.expired) {
    return (
      <div className="flex items-center gap-1 text-[#c23a3a]">
        <Clock className="w-4 h-4" />
        <span className="font-semibold">Zakończona</span>
      </div>
    );
  }

  const pad = (num) => String(num).padStart(2, '0');

  if (size === 'large') {
    return (
      <div className="flex gap-2">
        {timeLeft.days > 0 && (
          <div className="flex flex-col items-center bg-[#2d2a26] rounded-lg px-3 py-2">
            <span className="text-xl font-bold text-[#c4a77d]">{timeLeft.days}</span>
            <span className="text-[10px] text-[#8b8580]">dni</span>
          </div>
        )}
        <div className="flex flex-col items-center bg-[#2d2a26] rounded-lg px-3 py-2">
          <span className="text-xl font-bold text-[#c4a77d]">{pad(timeLeft.hours)}</span>
          <span className="text-[10px] text-[#8b8580]">godz</span>
        </div>
        <div className="flex flex-col items-center bg-[#2d2a26] rounded-lg px-3 py-2">
          <span className="text-xl font-bold text-[#c4a77d]">{pad(timeLeft.minutes)}</span>
          <span className="text-[10px] text-[#8b8580]">min</span>
        </div>
        <div className="flex flex-col items-center bg-[#2d2a26] rounded-lg px-3 py-2">
          <span className="text-xl font-bold text-[#c4a77d]">{pad(timeLeft.seconds)}</span>
          <span className="text-[10px] text-[#8b8580]">sek</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 text-[#c4a77d]">
      <Clock className="w-4 h-4" />
      <span className="font-mono text-sm">
        {timeLeft.days > 0 && `${timeLeft.days}d `}
        {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
      </span>
    </div>
  );
}