import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../../utils';
import { Clock, Users } from 'lucide-react';
import LiveBadge from './LiveBadge';
import moment from 'moment';

export default function LiveCard({ live, size = 'normal' }) {
  const isLive = live.status === 'live';
  const timeUntil = moment(live.scheduled_time).fromNow();
  
  return (
    <Link
      to={createPageUrl(`LiveStream?id=${live.id}`)}
      className={`block relative overflow-hidden rounded-xl group ${
        size === 'large' ? 'min-w-[280px]' : 'min-w-[200px]'
      }`}
    >
      <div className={`relative ${size === 'large' ? 'aspect-[4/3]' : 'aspect-video'}`}>
        <img
          src={live.thumbnail || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
          alt={live.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        
        <div className="absolute top-3 left-3">
          <LiveBadge isLive={isLive} viewers={live.viewer_count} />
        </div>

        {!isLive && (
          <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded bg-black/50 text-white">
            <Clock className="w-3 h-3" />
            <span className="text-[10px]">{timeUntil}</span>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-3">
          <h3 className="font-semibold text-white text-sm line-clamp-2 mb-1">
            {live.title}
          </h3>
          {live.viewer_count > 0 && (
            <div className="flex items-center gap-1 text-white/70">
              <Users className="w-3 h-3" />
              <span className="text-xs">{live.viewer_count} oglądających</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}