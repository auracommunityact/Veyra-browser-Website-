import React, { useEffect, useState } from 'react';
import { CLOSED_BETA_2027_SCHEDULE } from '../config/veyraConfig';

type SchedulePhase = 'before' | 'open' | 'closed';

interface CountdownSnapshot {
  phase: SchedulePhase;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdown(nowMs: number): CountdownSnapshot {
  const openMs = Date.parse(CLOSED_BETA_2027_SCHEDULE.registrationOpensIsoIst);
  const closeMs = Date.parse(CLOSED_BETA_2027_SCHEDULE.testingEndsIsoIst);

  if (nowMs >= closeMs) {
    return { phase: 'closed', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  if (nowMs >= openMs) {
    return { phase: 'open', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const remainingSec = Math.max(0, Math.floor((openMs - nowMs) / 1000));
  const days = Math.floor(remainingSec / 86400);
  const hours = Math.floor((remainingSec % 86400) / 3600);
  const minutes = Math.floor((remainingSec % 3600) / 60);
  const seconds = remainingSec % 60;
  return { phase: 'before', days, hours, minutes, seconds };
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Timezone-aware (Asia/Kolkata, IST +05:30) countdown and status display
 * for the VEYRA Browser Closed Beta 2027 program.
 */
export const ClosedBetaCountdown: React.FC = () => {
  const [snapshot, setSnapshot] = useState<CountdownSnapshot>(() => computeCountdown(Date.now()));

  useEffect(() => {
    const tick = () => setSnapshot(computeCountdown(Date.now()));
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  if (snapshot.phase === 'open') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl bg-[#0B1E28] border border-[#38E8FF]/35 px-5 py-4 space-y-1.5"
      >
        <p className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#38E8FF]">
          OPEN FOR REGISTRATION
        </p>
        <p className="text-sm text-[#D6DAE8] leading-relaxed">
          Closed Beta 2027 registration and testing are open through{' '}
          <span className="font-medium text-white">14 February 2027</span> (IST). Limited tester
          slots are reviewed manually.
        </p>
      </div>
    );
  }

  if (snapshot.phase === 'closed') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl bg-[#141724] border border-white/12 px-5 py-4 space-y-1.5"
      >
        <p className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-[#C4B5FD]">
          REGISTRATION CLOSED
        </p>
        <p className="text-sm text-[#A5A9BC] leading-relaxed">
          The Closed Beta 2027 testing window ended on{' '}
          <span className="font-medium text-white">14 February 2027</span> (IST). Follow Release
          Status for upcoming public availability updates.
        </p>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: padTwo(snapshot.days) },
    { label: 'Hours', value: padTwo(snapshot.hours) },
    { label: 'Minutes', value: padTwo(snapshot.minutes) },
    { label: 'Seconds', value: padTwo(snapshot.seconds) },
  ];

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={`Countdown to Closed Beta 2027 registration opening: ${snapshot.days} days, ${snapshot.hours} hours, ${snapshot.minutes} minutes, ${snapshot.seconds} seconds`}
      className="space-y-3"
    >
      <p className="text-xs font-mono text-[#A5A9BC]">
        Countdown to Registration Opening · Asia/Kolkata (IST)
      </p>
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="rounded-xl bg-[#080910] border border-white/[0.1] px-2.5 py-3.5 sm:px-4 sm:py-4 text-center"
          >
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums leading-none">
              {unit.value}
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-[#A5A9BC]">{unit.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
