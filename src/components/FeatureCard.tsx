import React from 'react';
import {
  Compass,
  Globe,
  History,
  FolderDown,
  Activity,
  Bell,
  Package,
  KeyRound,
  Shield,
  ShieldBan,
  Zap,
} from 'lucide-react';
import type { VeyraFeature } from '../config/veyraConfig';

interface FeatureCardProps {
  feature: VeyraFeature;
}

function renderFeatureIcon(iconName: VeyraFeature['iconName'], isRoadmap: boolean) {
  const cls = isRoadmap ? 'w-5 h-5 text-[#C4B5FD]' : 'w-5 h-5 text-[#38E8FF]';
  switch (iconName) {
    case 'compass':
      return <Compass className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'history':
      return <History className={cls} />;
    case 'folder-down':
      return <FolderDown className={cls} />;
    case 'activity':
      return <Activity className={cls} />;
    case 'bell':
      return <Bell className={cls} />;
    case 'package':
      return <Package className={cls} />;
    case 'key-round':
      return <KeyRound className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'shield-ban':
      return <ShieldBan className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
  }
}

export const FeatureCard: React.FC<FeatureCardProps> = ({ feature }) => {
  const isRoadmap = feature.status !== 'available';

  return (
    <article className="veyra-glass-card rounded-2xl p-6 flex flex-col justify-between gap-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
              isRoadmap
                ? 'bg-[#8B5CF6]/12 border-[#8B5CF6]/30'
                : 'bg-[#00B4FF]/10 border-[#38E8FF]/25'
            }`}
          >
            {renderFeatureIcon(feature.iconName, isRoadmap)}
          </div>
          <span
            className={`text-xs font-mono ${
              isRoadmap ? 'text-[#C4B5FD]' : 'text-[#A5A9BC]'
            }`}
          >
            {feature.index} · {feature.statusLabel}
          </span>
        </div>

        <h3 className="mt-5 font-display text-lg font-semibold text-white tracking-tight">
          {feature.title}
        </h3>
        <p className="mt-2.5 text-sm text-[#A5A9BC] leading-relaxed">
          {feature.description}
        </p>
      </div>

      {isRoadmap && (
        <p className="pt-3 border-t border-white/[0.07] text-xs text-[#C4B5FD]/90">
          Planned milestone — not yet available in initial releases.
        </p>
      )}
    </article>
  );
};
