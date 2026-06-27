import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, X, Eye, EyeOff, Volume2, VolumeX, Mic, MicOff, Sparkles, Snowflake, Globe, Music } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { setBGMEnabled } from '../utils/audioMixer';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ open, onClose }: Props) {
  const { settings, setSetting } = useSettings();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-72 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-sky-100 p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-sky-700">
                <Settings className="w-5 h-5" />
                <span className="font-black text-sm tracking-wide">设置</span>
              </div>
              <button onClick={onClose} className="p-1 rounded-full hover:bg-sky-50 text-slate-400 hover:text-slate-600 transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <ToggleRow
                icon={settings.showCharacter ? Eye : EyeOff}
                label="动画形象"
                note="显示/隐藏艾莎"
                checked={settings.showCharacter}
                onChange={v => setSetting('showCharacter', v)}
              />
              <ToggleRow
                icon={settings.ttsEnabled ? Volume2 : VolumeX}
                label="TTS 语音"
                note="字母/单词英文发音"
                checked={settings.ttsEnabled}
                onChange={v => setSetting('ttsEnabled', v)}
              />
              <ToggleRow
                icon={settings.characterVoice ? Mic : MicOff}
                label="角色语音"
                note="艾莎的语音反馈"
                checked={settings.characterVoice}
                onChange={v => setSetting('characterVoice', v)}
              />
              <ToggleRow
                icon={settings.characterSize === 'large' ? Eye : EyeOff}
                label="卡片尺寸"
                note={settings.characterSize === 'large' ? '当前：大卡片' : '当前：小卡片'}
                checked={settings.characterSize === 'large'}
                onChange={v => setSetting('characterSize', v ? 'large' : 'small')}
              />
              <ToggleRow
                icon={Music}
                label="背景音乐"
                note={settings.bgmEnabled ? '已开启' : '已关闭'}
                checked={settings.bgmEnabled}
                onChange={v => {
                  setSetting('bgmEnabled', v);
                  setBGMEnabled(v);
                }}
              />
              <ToggleRow
                icon={Globe}
                label="语言"
                note={settings.language === 'zh' ? '当前：中文' : '当前：English'}
                checked={settings.language === 'zh'}
                onChange={v => setSetting('language', v ? 'zh' : 'en')}
              />
              <ToggleRow
                icon={Sparkles}
                label="嗨音效"
                note="关闭后刷新只播一次"
                checked={settings.hiEnabled}
                onChange={v => setSetting('hiEnabled', v)}
                disabled={!settings.characterVoice}
              />
            </div>

            <div className="mt-4 pt-3 border-t border-sky-100 flex justify-center">
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <Snowflake className="w-3 h-3" />
                <span>学习乐园</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function ToggleRow({
  icon: Icon,
  label,
  note,
  checked,
  onChange,
  disabled,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  note: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between py-1.5 px-3 rounded-xl transition ${disabled ? 'opacity-40' : 'hover:bg-sky-50'}`}>
      <div className="flex items-center gap-2.5">
        <Icon className={`w-4 h-4 ${checked ? 'text-sky-500' : 'text-slate-400'}`} />
        <div>
          <div className="text-xs font-bold text-slate-700 leading-tight">{label}</div>
          <div className="text-[10px] text-slate-400 leading-tight">{note}</div>
        </div>
      </div>
      <button
        onClick={() => !disabled && onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${
          checked ? 'bg-sky-400' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </div>
  );
}
