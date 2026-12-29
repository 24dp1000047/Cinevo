'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Server, Check, Star } from 'lucide-react';
import { StreamServer } from '../../types';
import { guestStorage } from '../../lib/guestStorage';

interface ServerSelectorProps {
  servers: StreamServer[];
  activeServerId: string;
  onSelectServer: (server: StreamServer) => void;
}

export function ServerSelector({
  servers,
  activeServerId,
  onSelectServer,
}: ServerSelectorProps) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  useEffect(() => {
    setFavoriteIds(guestStorage.getFavoriteServers());
  }, []);

  const orderedServers = useMemo(() => {
    if (!servers || servers.length === 0) return [];
    const favSet = new Set(favoriteIds);
    const favs = servers.filter((s) => favSet.has(s.id));
    const rest = servers.filter((s) => !favSet.has(s.id));
    return [...favs, ...rest];
  }, [servers, favoriteIds]);

  const handleToggleFavorite = (e: React.MouseEvent, serverId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setFavoriteIds(guestStorage.toggleFavoriteServer(serverId));
  };

  if (!servers || servers.length === 0) return null;

  return (
    <div className="w-full rounded-2xl bg-[#0e1015] border border-white/10 p-4 select-none">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Server className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-[11px] font-bold text-zinc-400 tracking-[0.14em] uppercase">
            SELECT SOURCE SERVER
          </span>
        </div>
        <span className="text-[11px] font-medium text-zinc-500">
          {favoriteIds.length > 0 ? `${favoriteIds.length} pinned • ` : ''}
          {servers.length} servers
        </span>
      </div>

      {/* Wrapped Pill Server Grid (pinned/starred appear first) */}
      <div className="flex flex-wrap items-center gap-2">
        {orderedServers.map((server) => {
          const isActive = server.id === activeServerId;
          const isFav = favoriteIds.includes(server.id);

          return (
            <div key={server.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => onSelectServer(server)}
                title={server.features ? `${server.name} — ${server.features}` : server.name}
                className={`group flex items-center gap-1.5 pl-3 pr-2 py-2 rounded-l-full text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 shadow-md font-bold'
                    : isFav
                    ? 'bg-[#232016] hover:bg-[#2d291b] text-amber-200 border border-amber-400/30 border-r-0'
                    : 'bg-[#1a1d24] hover:bg-[#242833] text-zinc-200 hover:text-white border border-white/10 border-r-0'
                }`}
              >
                <span>{server.name}</span>
                {server.quality && (
                  <span
                    className={`text-[10px] font-bold tracking-wide ${
                      isActive ? 'text-zinc-900/80' : 'text-zinc-400'
                    }`}
                  >
                    {server.quality}
                  </span>
                )}
                {isActive && <Check className="w-3.5 h-3.5 text-zinc-950 stroke-[2.5]" />}
              </button>
              <button
                type="button"
                onClick={(e) => handleToggleFavorite(e, server.id)}
                title={isFav ? 'Unpin server' : 'Pin favorite server to top'}
                aria-label={isFav ? `Unpin ${server.name}` : `Pin ${server.name}`}
                className={`px-2 py-2 rounded-r-full text-xs transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-amber-500 text-zinc-950 hover:bg-amber-600'
                    : isFav
                    ? 'bg-[#232016] hover:bg-[#2d291b] text-amber-400 border border-amber-400/30 border-l-white/10'
                    : 'bg-[#1a1d24] hover:bg-[#242833] text-zinc-500 hover:text-amber-300 border border-white/10 border-l-white/5'
                }`}
              >
                <Star className={`w-3 h-3 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
