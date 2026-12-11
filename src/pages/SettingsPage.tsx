import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { vocabIndex } from '../services/vocabIndex';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const SettingsPage: React.FC = () => {
  const {
    snapshot,
    updateSettings,
    speak,
    exportUserBackup,
    importUserBackup,
    resetAllData,
    isOnline,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPrompt(null);
      setStatusMsg('应用已添加到主屏幕');
    }
  };

  const handleExport = () => {
    const payload = exportUserBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tech-english-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setErrorMsg(null);
    setStatusMsg('已导出学习数据 JSON 备份文件。');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const summary = importUserBackup(parsed, importMode);
      setErrorMsg(null);
      setStatusMsg(
        `导入成功（${importMode === 'merge' ? '合并' : '覆盖'}模式）：已恢复 ${summary.importedWords} 个词汇学习记录与 ${summary.lists} 个自定义词单。`
      );
    } catch (err) {
      setStatusMsg(null);
      setErrorMsg(err instanceof Error ? err.message : '导入失败，请检查 JSON 文件格式');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Learning Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">学习与语音设置</h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-800">每日新词学习目标</div>
            <div className="text-xs text-slate-500">默认建议每天学习 15 个新词</div>
          </div>
          <select
            aria-label="每日新词目标"
            value={snapshot.settings.dailyNewGoal}
            onChange={(e) => updateSettings({ dailyNewGoal: Number(e.target.value) })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800"
          >
            {[10, 15, 20, 30, 50].map((n) => (
              <option key={n} value={n}>
                {n} 词 / 天
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div>
            <div className="text-sm font-medium text-slate-800">切换新词卡片时自动发音</div>
            <div className="text-xs text-slate-500">使用浏览器原生 SpeechSynthesis 英文语音</div>
          </div>
          <input
            type="checkbox"
            aria-label="自动播放发音"
            checked={snapshot.settings.autoPlayAudio}
            onChange={(e) => updateSettings({ autoPlayAudio: e.target.checked })}
            className="h-5 w-5 accent-sky-600"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div>
            <div className="text-sm font-medium text-slate-800">英语口音偏好</div>
            <div className="text-xs text-slate-500">如设备未安装对应口音将自动回退至可用英文语音</div>
          </div>
          <select
            aria-label="英语口音"
            value={snapshot.settings.speechAccent}
            onChange={(e) =>
              updateSettings({
                speechAccent: e.target.value as 'en-US' | 'en-GB' | 'default',
              })
            }
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800"
          >
            <option value="en-US">美式英语 (en-US)</option>
            <option value="en-GB">英式英语 (en-GB)</option>
            <option value="default">系统默认英语</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div>
            <div className="text-sm font-medium text-slate-800">
              朗读语速（{snapshot.settings.speechRate.toFixed(2)}x）
            </div>
            <div className="text-xs text-slate-500">调整单词与例句发音速度</div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              aria-label="朗读语速"
              min="0.7"
              max="1.25"
              step="0.05"
              value={snapshot.settings.speechRate}
              onChange={(e) => updateSettings({ speechRate: Number(e.target.value) })}
              className="accent-sky-600"
            />
            <button
              type="button"
              onClick={() => speak('Context Window and Idempotency')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Volume2 className="h-3.5 w-3.5 text-sky-600" />
              试听
            </button>
          </div>
        </div>
      </section>

      {/* PWA & Offline Info */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Smartphone className="h-4 w-4 text-sky-600" />
            PWA 离线访问与安装
          </h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
            }`}
          >
            {isOnline ? '在线 · 缓存已就绪' : '离线运行中'}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-slate-600">
          本地词库共 {vocabIndex.total.toLocaleString()} 个词条，通过 Service Worker 缓存策略支持完整离线学习与检索。用户学习进度保存在浏览器本地 IndexedDB，词库更新不会覆盖你的学习记录。
        </p>

        {installPrompt ? (
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700"
          >
            安装 Tech English 到桌面 / 主屏幕
          </button>
        ) : (
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">iPhone Safari 安装方式：</span>
            在 Safari 中打开本页面 → 点击底部「分享」按钮 → 选择「添加到主屏幕」，即可作为独立全屏 App 离线使用。
          </div>
        )}
      </section>

      {/* JSON Backup Export & Import */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">数据备份与恢复（JSON）</h2>
        <p className="text-xs text-slate-600">
          支持导出完整学习进度、SM-2 复习记录、收藏夹、生词笔记与自定义词单，以便跨设备迁移或定期备份。
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-navy-800"
          >
            <Download className="h-4 w-4" />
            导出 JSON 备份
          </button>

          <div className="flex items-center gap-2">
            <select
              aria-label="导入模式"
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700"
            >
              <option value="merge">合并导入（保留较新记录）</option>
              <option value="replace">完全覆盖当前数据</option>
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-sky-600" />
              导入 JSON 备份
            </button>
          </div>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="rounded-2xl border border-rose-200 bg-white p-5">
        <h2 className="text-sm font-bold text-rose-900">重置本地学习数据</h2>
        <p className="mt-1 text-xs text-slate-600">
          清空所有学习进度、收藏、生词笔记与自定义词单。建议先导出 JSON 备份。
        </p>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清除学习记录
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetAllData();
                setConfirmReset(false);
                setStatusMsg('已重置所有本地学习数据。');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              确认彻底清除
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600"
            >
              取消
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
