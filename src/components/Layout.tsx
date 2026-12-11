import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookA,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ClipboardCheck,
  FolderKanban,
  Home,
  Search,
  Settings,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { searchVocabulary } from '../services/search';
import { vocabIndex } from '../services/vocabIndex';
import { DifficultyBadge, SpeakButton } from './Badges';

const ROUTE_TITLES: Array<{ prefix: string; title: string; isRoot?: boolean }> = [
  { prefix: '/word/', title: '词汇详情' },
  { prefix: '/categories/', title: '分类词库' },
  { prefix: '/categories', title: '专业分类', isRoot: true },
  { prefix: '/dictionary', title: 'A-Z 词典', isRoot: true },
  { prefix: '/learn', title: '每日学习', isRoot: true },
  { prefix: '/review', title: '间隔复习' },
  { prefix: '/practice', title: '练习测试' },
  { prefix: '/library', title: '个人词本', isRoot: true },
  { prefix: '/search', title: '全局搜索' },
  { prefix: '/stats', title: '学习统计' },
  { prefix: '/settings', title: '设置与备份' },
  { prefix: '/', title: 'Tech English', isRoot: true },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { queues, isOnline, speechError } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const dueCount = queues.dueToday.length + queues.overdue.length;

  const routeMeta = useMemo(
    () => ROUTE_TITLES.find((r) => (r.prefix === '/' ? pathname === '/' : pathname.startsWith(r.prefix))) ?? ROUTE_TITLES[ROUTE_TITLES.length - 1],
    [pathname]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  const quickHits = useMemo(() => {
    if (!quickQuery.trim()) return [];
    return searchVocabulary(vocabIndex.entries, quickQuery, 12);
  }, [quickQuery]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const navItems = [
    { to: '/', label: '首页', icon: Home },
    { to: '/learn', label: '每日学习', icon: BookOpen, badge: dueCount > 0 ? dueCount : undefined },
    { to: '/review', label: '复习系统', icon: ClipboardCheck, badge: dueCount > 0 ? dueCount : undefined },
    { to: '/categories', label: '专业分类', icon: FolderKanban },
    { to: '/dictionary', label: 'A-Z 词典', icon: BookA },
    { to: '/practice', label: '练习测试', icon: ClipboardCheck },
    { to: '/library', label: '个人词本', icon: Bookmark },
    { to: '/search', label: '全局搜索', icon: Search },
    { to: '/stats', label: '学习统计', icon: BarChart3 },
    { to: '/settings', label: '设置备份', icon: Settings },
  ];

  const mobileTabs = [
    { to: '/', label: '首页', icon: Home },
    { to: '/learn', label: '学习', icon: BookOpen, badge: dueCount > 0 ? dueCount : undefined },
    { to: '/categories', label: '分类', icon: FolderKanban },
    { to: '/dictionary', label: '词典', icon: BookA },
    { to: '/library', label: '词本', icon: Bookmark },
  ];

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col lg:bg-navy-900 lg:text-slate-100">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 ring-1 ring-sky-400/40">
            <span className="text-sm font-bold tracking-tight text-white">
              T<span className="text-sky-400">E</span>
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white">Tech English</div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              {vocabIndex.total.toLocaleString()} 专业词库
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[11px] font-semibold text-sky-300 tabular-nums">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
          {isOnline ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              离线就绪 · 本地存储
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <WifiOff className="h-3.5 w-3.5" />
              当前处于离线模式
            </span>
          )}
        </div>
      </aside>

      {/* Mobile Top Header (Deep Navy extending into iPhone Dynamic Island / status bar) */}
      <header className="sticky top-0 z-30 bg-navy-900 text-white safe-top lg:hidden">
        <div className="flex h-13 items-center justify-between px-3">
          <div className="flex min-w-0 items-center gap-1.5">
            {!routeMeta.isRoot ? (
              <button
                type="button"
                onClick={handleBack}
                aria-label="返回上一页"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 active:bg-slate-800"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            ) : (
              <div className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 ring-1 ring-sky-400/40">
                <span className="text-xs font-bold text-white">
                  T<span className="text-sky-400">E</span>
                </span>
              </div>
            )}
            <h1 className="truncate text-base font-semibold tracking-tight">{routeMeta.title}</h1>
          </div>

          <div className="flex items-center gap-1">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] text-amber-200">
                <WifiOff className="h-3 w-3" />
                离线
              </span>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="快速搜索"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 active:bg-slate-800"
            >
              <Search className="h-5 w-5" />
            </button>
            <Link
              to="/settings"
              aria-label="设置与备份"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 active:bg-slate-800"
            >
              <Settings className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <div className="lg:pl-60">
        {/* Desktop Top Utility Bar */}
        <div className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-6 backdrop-blur lg:flex">
          <div className="flex items-center gap-3">
            {!routeMeta.isRoot && (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                返回
              </button>
            )}
            <h1 className="text-base font-semibold text-slate-900">{routeMeta.title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex w-72 items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-500 transition-colors hover:border-sky-300 hover:bg-white"
            >
              <span className="flex items-center gap-2">
                <Search className="h-4 w-4 text-slate-400" />
                <span>搜索英文、中文释义或缩写...</span>
              </span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-400">
                ⌘K
              </kbd>
            </button>
            <Link
              to="/practice"
              className="rounded-lg bg-navy-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-navy-800"
            >
              练习测试
            </Link>
          </div>
        </div>

        {/* Speech warning toast if browser TTS fails */}
        {speechError && (
          <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-6">
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
              {speechError}
            </div>
          </div>
        )}

        <main className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:pt-6 mobile-page-pad">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (iPhone Home Indicator safe-area) */}
      <nav
        aria-label="主导航"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur safe-bottom lg:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
                className={({ isActive }) =>
                  `relative flex min-h-14 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors ${
                    isActive ? 'text-sky-600' : 'text-slate-500'
                  }`
                }
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {tab.badge !== undefined && (
                    <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-sky-600 px-1 text-center text-[10px] font-bold leading-4 text-white tabular-nums">
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </span>
                  )}
                </div>
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Global Quick Search Overlay */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-3 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-16"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
              <Search className="h-5 w-5 shrink-0 text-sky-600" />
              <input
                type="text"
                autoFocus
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickQuery.trim()) {
                    setSearchOpen(false);
                    navigate(`/search?q=${encodeURIComponent(quickQuery.trim())}`);
                  }
                }}
                placeholder="输入英文单词、中文释义、短语或缩写（如 Context、RAG、上下文）..."
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {quickQuery && (
                <button
                  type="button"
                  onClick={() => setQuickQuery('')}
                  aria-label="清空搜索"
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-50"
              >
                关闭
              </button>
            </div>

            <div className="max-h-[65dvh] overflow-y-auto p-2">
              {!quickQuery.trim() ? (
                <div className="px-3 py-6 text-center text-sm text-slate-500">
                  <p>支持中英文模糊搜索、技术缩写全称匹配与常见搭配查询。</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {['Context', 'Training', 'Confirm', 'RAG', 'CORS', 'Context Window', '上下文'].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => setQuickQuery(sample)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
              ) : quickHits.length === 0 ? (
                <div className="px-3 py-8 text-center text-sm text-slate-500">
                  未找到与 “{quickQuery}” 相关的词条
                </div>
              ) : (
                <div className="space-y-1">
                  {quickHits.map(({ entry, matchReason }) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 hover:bg-slate-50"
                    >
                      <Link
                        to={`/word/${entry.id}`}
                        onClick={() => setSearchOpen(false)}
                        className="min-w-0 flex-1"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{entry.word}</span>
                          <span className="font-mono text-xs text-slate-500">{entry.ipa}</span>
                          <DifficultyBadge level={entry.difficulty} />
                          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] text-sky-700">
                            {matchReason}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-600">
                          {entry.coreMeaningZh}
                        </p>
                      </Link>
                      <SpeakButton text={entry.word} />
                    </div>
                  ))}
                  <div className="border-t border-slate-100 pt-2 text-center">
                    <Link
                      to={`/search?q=${encodeURIComponent(quickQuery.trim())}`}
                      onClick={() => setSearchOpen(false)}
                      className="inline-block rounded-lg px-4 py-1.5 text-xs font-medium text-sky-600 hover:bg-sky-50"
                    >
                      在完整搜索页面查看更多结果 →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
