import React from 'react';
import {
  Compass,
  Search,
  LayoutGrid,
  Globe,
  History,
  Layers,
  EyeOff,
  Bookmark,
  ShieldBan,
  FolderDown,
  Bell,
  Package,
  KeyRound,
} from 'lucide-react';
import type { VeyraFeature } from '../config/veyraConfig';
import { StatusText } from './StatusText';

interface FeatureCardProps {
  feature: VeyraFeature;
}

function renderFeatureIcon(iconName: VeyraFeature['iconName'], isPlanned: boolean) {
  const cls = isPlanned ? 'w-5 h-5 text-[#C4B5FD]' : 'w-5 h-5 text-[#38E8FF]';
  switch (iconName) {
    case 'compass':
      return <Compass className={cls} />;
    case 'search':
      return <Search className={cls} />;
    case 'layout-grid':
      return <LayoutGrid className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'history':
      return <History className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    case 'eye-off':
      return <EyeOff className={cls} />;
    case 'bookmark':
      return <Bookmark className={cls} />;
    case 'shield-ban':
      return <ShieldBan className={cls} />;
    case 'folder-down':
      return <FolderDown className={cls} />;
    case 'bell':
      return <Bell className={cls} />;
    case 'package':
      return <Package className={cls} />;
    case 'key-round':
      return <KeyRound className={cls} />;
  }
}

export const FeatureCard: React.FC<FeatureCardProps> = ({ feature }) => {
  const isPlanned = feature.status === 'Planned';

  return (
    <article className="veyra-glass-card rounded-2xl p-6 flex flex-col justify-between gap-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
              isPlanned
                ? 'bg-[#8B5CF6]/12 border-[#8B5CF6]/30'
                : 'bg-[#00B4FF]/10 border-[#38E8FF]/25'
            }`}
          >
            {renderFeatureIcon(feature.iconName, isPlanned)}
          </div>
          <StatusText status={feature.status} prefix={feature.index} />
        </div>

        <h3 className="mt-5 font-display text-lg font-semibold text-white tracking-tight">
          {feature.title}
        </h3>
        <p className="mt-2.5 text-sm text-[#A5A9BC] leading-relaxed">
          {feature.description}
        </p>
      </div>
    </article>
  );
};
