export type SpeechAccent = 'en-US' | 'en-GB' | 'default';

export interface SpeechResult {
  ok: boolean;
  reason?: string;
}

class SpeechService {
  private voices: SpeechSynthesisVoice[] = [];
  private listenersBound = false;

  private ensureVoicesLoaded(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const loaded = synth.getVoices();
    if (loaded.length > 0) {
      this.voices = loaded;
    }
    if (!this.listenersBound) {
      this.listenersBound = true;
      synth.addEventListener?.('voiceschanged', () => {
        this.voices = synth.getVoices();
      });
    }
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  }

  private pickVoice(accent: SpeechAccent): SpeechSynthesisVoice | undefined {
    this.ensureVoicesLoaded();
    if (this.voices.length === 0) return undefined;

    const targetLang = accent === 'en-GB' ? 'en-gb' : 'en-us';
    const preferredNames =
      accent === 'en-GB'
        ? ['Daniel', 'Google UK English Male', 'Google UK English Female', 'Libby', 'Ryan', 'Serena']
        : ['Samantha', 'Alex', 'Google US English', 'Aria', 'Jenny', 'Guy', 'Daniel'];

    const englishVoices = this.voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    if (englishVoices.length === 0) return undefined;

    for (const name of preferredNames) {
      const found = englishVoices.find(
        (v) => v.name.includes(name) && (accent === 'default' || v.lang.toLowerCase().replace('_', '-').startsWith(targetLang))
      );
      if (found) return found;
    }

    if (accent !== 'default') {
      const langMatch = englishVoices.find((v) =>
        v.lang.toLowerCase().replace('_', '-').startsWith(targetLang)
      );
      if (langMatch) return langMatch;
    }

    return englishVoices.find((v) => v.default) ?? englishVoices[0];
  }

  public stop(): void {
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore WebView cancellation errors
    }
  }

  public speak(
    text: string,
    options?: {
      accent?: SpeechAccent;
      rate?: number;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: () => void;
    }
  ): SpeechResult {
    const clean = text.trim();
    if (!clean) return { ok: false, reason: '无可朗读文本' };
    if (!this.isSupported()) {
      options?.onError?.();
      return { ok: false, reason: '当前浏览器不支持系统语音合成' };
    }

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(clean);
      const accent = options?.accent ?? 'en-US';
      utterance.lang = accent === 'en-GB' ? 'en-GB' : 'en-US';
      utterance.rate = Math.min(1.5, Math.max(0.6, options?.rate ?? 0.95));
      utterance.pitch = 1.0;

      const voice = this.pickVoice(accent);
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => options?.onStart?.();
      utterance.onend = () => options?.onEnd?.();
      utterance.onerror = () => options?.onError?.();

      synth.speak(utterance);
      return { ok: true };
    } catch {
      options?.onError?.();
      return { ok: false, reason: '发音播放失败，请检查设备静音或系统语音权限' };
    }
  }
}

export const speechService = new SpeechService();
