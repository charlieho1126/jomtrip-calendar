'use client';

import React, { useState } from 'react';
import { Compass, ArrowRight, Users, X } from 'lucide-react';
import { Friend } from '@/types';

interface EntryModalProps {
  friends: Friend[];
  currentUser: string | null;
  canClose: boolean;
  onSelectUser: (name: string) => Promise<void> | void;
  onClose?: () => void;
}

export function EntryModal({
  friends,
  currentUser,
  canClose,
  onSelectUser,
  onClose,
}: EntryModalProps) {
  const [nickname, setNickname] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onSelectUser(trimmed);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePickExisting = async (name: string) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSelectUser(name);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-neutral-950/35 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-neutral-200/80 shadow-xl p-6 sm:p-7 animate-slide-up">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="entry-modal-title"
                className="text-lg font-semibold tracking-tight text-neutral-900"
              >
                {currentUser ? '切换身份' : '欢迎加入旅行规划'}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                免注册 · 选名字或输入昵称即可开始标记假期
              </p>
            </div>
          </div>
          {canClose && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
              aria-label="关闭"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 已有朋友名单快速点选 */}
        {friends.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 mb-2.5">
              <Users className="w-3.5 h-3.5" />
              <span>点选已有朋友（{friends.length}人）</span>
            </div>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto py-0.5">
              {friends.map((friend) => {
                const isActive = friend.name === currentUser;
                return (
                  <button
                    key={friend.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => handlePickExisting(friend.name)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all border ${
                      isActive
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-neutral-50 text-neutral-800 border-neutral-200 hover:border-emerald-300 hover:bg-emerald-50/60 active:scale-[0.98]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: isActive ? '#ffffff' : friend.avatar_color,
                      }}
                    />
                    <span>{friend.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 输入新昵称 */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <label
            htmlFor="friend-nickname-input"
            className="block text-xs font-medium text-neutral-500"
          >
            {friends.length > 0 ? '或者输入你的新昵称' : '输入你的昵称开始'}
          </label>
          <div className="flex gap-2">
            <input
              id="friend-nickname-input"
              type="text"
              maxLength={20}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="例如：阿明 / Sarah"
              autoFocus={friends.length === 0}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
            />
            <button
              type="submit"
              disabled={!nickname.trim() || submitting}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all shrink-0"
            >
              <span>进入</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
