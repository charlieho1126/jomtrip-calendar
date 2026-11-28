'use client';

import React, { useState } from 'react';
import { CalendarHeart, Check, Share2, ChevronDown } from 'lucide-react';
import { Friend } from '@/types';

interface HeaderProps {
  currentUser: string | null;
  friends: Friend[];
  isLiveSupabase: boolean;
  onOpenUserModal: () => void;
}

export function Header({
  currentUser,
  friends,
  isLiveSupabase,
  onOpenUserModal,
}: HeaderProps) {
  const [copied, setCopied] = useState(false);

  const currentFriend = friends.find((f) => f.name === currentUser);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for older browsers
      const input = document.createElement('input');
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#f8f9f8]/85 backdrop-blur-md border-b border-neutral-200/70">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <CalendarHeart className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-base font-bold tracking-tight text-neutral-900 truncate">
                JomTrip
              </h1>
              <span
                title={isLiveSupabase ? '已连接 Supabase 实时同步' : '本地预览模式'}
                className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                  isLiveSupabase
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isLiveSupabase ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <span className="hidden xs:inline">
                  {isLiveSupabase ? '实时同步' : '本地预览'}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {currentUser && (
            <button
              id="switch-user-btn"
              type="button"
              onClick={onOpenUserModal}
              className="inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1.5 rounded-full bg-white border border-neutral-200/90 text-xs font-medium text-neutral-800 hover:border-neutral-300 active:scale-[0.98] transition-all shadow-2xs"
              title="点击切换昵称"
            >
              <span
                className="w-5 h-5 rounded-full text-[11px] font-semibold text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: currentFriend?.avatar_color ?? '#059669' }}
              >
                {currentUser.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[72px] sm:max-w-[110px] truncate">{currentUser}</span>
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            </button>
          )}

          <button
            id="copy-share-link-btn"
            type="button"
            onClick={handleCopyShareLink}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all active:scale-[0.98] border ${
              copied
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-neutral-900 text-white border-neutral-900 hover:bg-neutral-800'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>已复制</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">复制分享链接</span>
                <span className="sm:hidden">分享</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
