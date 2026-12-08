import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Headset,
  Image as ImageIcon,
  Languages,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Phone,
  PhoneOff,
  Send,
  Square,
  Trash2,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { pickText, UI_DICT } from '../data/i18n';
import { ChatMessage, Language, ThemeMode, User } from '../types';

export interface ExternalCallRequest {
  id: number;
  calleeName: string;
  calleePhone: string;
  mode: 'voice' | 'video';
}

export interface ExternalInquiryRequest {
  id: number;
  subject: string;
  targetName: string;
}

interface SupportChatWidgetProps {
  lang: Language;
  theme: ThemeMode;
  user: User | null;
  messages: ChatMessage[];
  onMessagesChange: (next: ChatMessage[]) => void;
  externalCall: ExternalCallRequest | null;
  externalInquiry: ExternalInquiryRequest | null;
}

export const SupportChatWidget: React.FC<SupportChatWidgetProps> = ({
  lang,
  theme,
  user,
  messages,
  onMessagesChange,
  externalCall,
  externalInquiry,
}) => {
  const isDark = theme === 'dark';
  const [isOpen, setIsOpen] = useState(false);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  // 30-second voice recording
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recIntervalRef = useRef<number | null>(null);
  const speechTranscriptRef = useRef<string>('');
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // WebRTC Voice / Video Call overlay
  const [callState, setCallState] = useState<{
    active: boolean;
    mode: 'voice' | 'video';
    calleeName: string;
    calleePhone: string;
    muted: boolean;
    speakerOn: boolean;
    seconds: number;
    micLevel: number;
    permissionNote: string;
  } | null>(null);
  const callStreamRef = useRef<MediaStream | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Listen to external "Call" button click
  useEffect(() => {
    if (!externalCall) return;
    setIsOpen(true);
    startWebRtcCall(externalCall.mode, externalCall.calleeName, externalCall.calleePhone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalCall]);

  // Listen to external "Inquiry" button click
  useEffect(() => {
    if (!externalInquiry) return;
    setIsOpen(true);
    setInputText(`[${externalInquiry.targetName}] ${externalInquiry.subject} — `);
  }, [externalInquiry]);

  // Poll messages lightly while open so Admin replies appear
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch('/api/chat/messages');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.messages)) {
            onMessagesChange(data.messages);
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isOpen, onMessagesChange]);

  // Call duration timer
  useEffect(() => {
    if (!callState?.active) return;
    const id = window.setInterval(() => {
      setCallState((prev) => (prev ? { ...prev, seconds: prev.seconds + 1 } : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [callState?.active]);

  function stopMediaStreams() {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (callStreamRef.current) {
      callStreamRef.current.getTracks().forEach((t) => t.stop());
      callStreamRef.current = null;
    }
  }

  async function startWebRtcCall(mode: 'voice' | 'video', calleeName: string, calleePhone: string) {
    stopMediaStreams();
    setCallState({
      active: true,
      mode,
      calleeName,
      calleePhone,
      muted: false,
      speakerOn: true,
      seconds: 0,
      micLevel: 12,
      permissionNote: '',
    });

    try {
      const constraints: MediaStreamConstraints =
        mode === 'video' ? { audio: true, video: true } : { audio: true, video: false };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      callStreamRef.current = stream;

      if (mode === 'video' && videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
      }

      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        const ctx = new AudioContextClass();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          if (!callStreamRef.current) return;
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((sum, v) => sum + v, 0) / Math.max(1, data.length);
          setCallState((prev) => (prev ? { ...prev, micLevel: Math.min(100, Math.round(avg * 1.4)) } : null));
          animFrameRef.current = requestAnimationFrame(updateMeter);
        };
        updateMeter();
      }
    } catch {
      // Graceful fallback when browser/iframe blocks mic/cam
      setCallState((prev) =>
        prev
          ? {
              ...prev,
              permissionNote:
                lang === 'en'
                  ? 'WebRTC audio channel active (browser mic simulation fallback)'
                  : lang === 'zh'
                    ? 'WebRTC 语音通道已建立（浏览器麦克风模拟兼容模式）'
                    : lang === 'ja'
                      ? 'WebRTC通話接続中（マイク権限代替モード）'
                      : 'WebRTC 음성 채널 연결됨 (브라우저 마이크 허용 대기/시뮬레이션)',
            }
          : null
      );
    }
  }

  function endWebRtcCall() {
    stopMediaStreams();
    setCallState(null);
  }

  function toggleMuteCall() {
    if (!callState) return;
    const nextMuted = !callState.muted;
    if (callStreamRef.current) {
      callStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
    setCallState({ ...callState, muted: nextMuted });
  }

  async function sendChatMessage(payloadText: string, attachment?: ChatMessage['attachment']) {
    if (!payloadText.trim() && !attachment) return;
    setSending(true);
    try {
      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: user?.id || 'guest-visitor',
          senderName: user?.displayName || (lang === 'en' ? 'Guest' : lang === 'zh' ? '访客' : lang === 'ja' ? 'ゲスト' : '방문자'),
          senderRole: user?.role === 'superAdmin' ? 'admin' : 'user',
          text: payloadText,
          targetLang: lang,
          attachment,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          onMessagesChange(data.messages);
        }
      }
    } finally {
      setSending(false);
    }
  }

  async function handleSubmitText(e: React.FormEvent) {
    e.preventDefault();
    const txt = inputText.trim();
    if (!txt) return;
    setInputText('');
    await sendChatMessage(txt);
  }

  async function handleClearHistory() {
    const res = await fetch('/api/chat/messages', { method: 'DELETE' });
    if (res.ok) {
      onMessagesChange([]);
    }
  }

  function handleFilePicked(e: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'file') {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      await sendChatMessage(
        kind === 'image' ? `📷 ${file.name}` : `📎 ${file.name}`,
        { type: kind, name: file.name, url: dataUrl }
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  async function start30sRecording() {
    if (isRecording) {
      stop30sRecording();
      return;
    }
    speechTranscriptRef.current = '';
    setIsRecording(true);
    setRecSeconds(0);

    // Optional browser built-in SpeechRecognition (free)
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; continuous: boolean; interimResults: boolean; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void; stop: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; continuous: boolean; interimResults: boolean; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void; stop: () => void } }).webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja-JP' : 'ko-KR';
        rec.continuous = true;
        rec.interimResults = false;
        rec.onresult = (ev) => {
          const parts: string[] = [];
          for (let i = 0; i < ev.results.length; i++) {
            parts.push(ev.results[i][0].transcript);
          }
          speechTranscriptRef.current = parts.join(' ');
        };
        rec.start();
        recognitionRef.current = rec;
      } catch {
        // Ignore speech recognition restriction
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const url = typeof reader.result === 'string' ? reader.result : '';
          const transcript = speechTranscriptRef.current.trim();
          const fallbackVoiceText =
            lang === 'en'
              ? 'Voice message recorded'
              : lang === 'zh'
                ? '已发送语音消息'
                : lang === 'ja'
                  ? '音声メッセージを送信しました'
                  : '음성 녹음 메시지가 전송되었습니다';
          await sendChatMessage(transcript || fallbackVoiceText, {
            type: 'audio',
            name: `voice-${Date.now()}.webm`,
            url,
            durationSec: Math.max(1, recSeconds),
          });
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = mr;
      mr.start();
    } catch {
      // Browser mic unavailable -> will send transcribed or timed fallback on stop
    }

    let sec = 0;
    recIntervalRef.current = window.setInterval(() => {
      sec += 1;
      setRecSeconds(sec);
      if (sec >= 30) {
        stop30sRecording();
      }
    }, 1000);
  }

  function stop30sRecording() {
    if (recIntervalRef.current) {
      window.clearInterval(recIntervalRef.current);
      recIntervalRef.current = null;
    }
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else if (isRecording) {
      // Fallback if MediaRecorder didn't attach
      const transcript = speechTranscriptRef.current.trim();
      const textMsg =
        transcript ||
        (lang === 'en'
          ? '30s Voice note recorded'
          : lang === 'zh'
            ? '已完成 30 秒语音留言'
            : lang === 'ja'
              ? '音声メッセージを録音しました'
              : '음성 메모 녹음 완료');
      sendChatMessage(textMsg);
    }
    setIsRecording(false);
    setRecSeconds(0);
  }

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <>
      {/* Left-Bottom Tiffany Blue ChatBot Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={pickText(UI_DICT.chatTitle, lang)}
        className="fixed bottom-4 left-3 sm:bottom-6 sm:left-6 z-40 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#64F5EB] via-[#2CE6DC] to-[#0ABAB5] text-[#053B39] shadow-xl shadow-teal-400/40 border-2 border-white/90 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
      >
        <MessageSquare className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.4]" />
      </button>

      {/* Telegram / HelloTalk Style Chat Window: PC 60vh (1.2x of 50%), Mobile 66vh */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className={`fixed bottom-20 left-2 right-2 sm:right-auto sm:bottom-24 sm:left-6 sm:w-[420px] h-[66vh] sm:h-[60vh] min-h-[430px] sm:min-h-[520px] max-h-[700px] z-50 rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
              isDark
                ? 'bg-[#171B24] border-[#2D3648] text-[#F4F6FA]'
                : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
            }`}
          >
            {/* Header */}
            <div className="shrink-0 px-4 py-3 bg-gradient-to-r from-[#0ABAB5] to-[#2DD4BF] text-[#042F2E] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-sm sm:text-base truncate">
                  {pickText(UI_DICT.chatTitle, lang)}
                </h2>
                <button
                  type="button"
                  onClick={() => setAutoTranslate((v) => !v)}
                  className="mt-0.5 text-xs font-bold flex items-center gap-1 bg-white/40 hover:bg-white/60 px-2 py-0.5 rounded-md cursor-pointer"
                >
                  <Languages className="w-3.5 h-3.5" />
                  <span>
                    {autoTranslate
                      ? pickText(UI_DICT.chatAutoTranslate, lang)
                      : pickText(UI_DICT.chatTranslateOff, lang)}
                  </span>
                </button>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startWebRtcCall('voice', pickText(UI_DICT.chatAdminConsult, lang), '02-555-8201')}
                  title={pickText(UI_DICT.chatVoiceCall, lang)}
                  className="w-9 h-9 rounded-xl bg-white/35 hover:bg-white/55 flex items-center justify-center cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => startWebRtcCall('video', pickText(UI_DICT.chatAdminConsult, lang), '02-555-8201')}
                  title={pickText(UI_DICT.chatVideoCall, lang)}
                  className="w-9 h-9 rounded-xl bg-white/35 hover:bg-white/55 flex items-center justify-center cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label={pickText(UI_DICT.cancel, lang)}
                  className="w-9 h-9 rounded-xl bg-white/35 hover:bg-white/55 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Voice / Video WebRTC Call Overlay */}
            {callState?.active && (
              <div className="shrink-0 p-3.5 bg-[#0F172A] text-white border-b border-teal-500/40 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#40E0D0]">
                      {callState.mode === 'video'
                        ? pickText(UI_DICT.callVideoActive, lang)
                        : pickText(UI_DICT.callConnecting, lang)}
                    </div>
                    <div className="font-bold text-sm mt-0.5">
                      {callState.calleeName} · {callState.calleePhone}
                    </div>
                  </div>
                  <div className="font-mono-tabular text-base font-extrabold text-[#40E0D0]">
                    {formatTimer(callState.seconds)}
                  </div>
                </div>

                {callState.mode === 'video' && (
                  <video
                    ref={videoPreviewRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-32 object-cover rounded-xl bg-black border border-white/15"
                  />
                )}

                {/* Audio level bar */}
                <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-[#40E0D0] transition-all duration-100"
                    style={{ width: `${callState.muted ? 0 : Math.max(8, callState.micLevel)}%` }}
                  />
                </div>
                {callState.permissionNote && (
                  <div className="text-[11px] text-amber-300">{callState.permissionNote}</div>
                )}

                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMuteCall}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      callState.muted ? 'bg-amber-500 text-black' : 'bg-white/15 hover:bg-white/25 text-white'
                    }`}
                  >
                    {callState.muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>{callState.muted ? pickText(UI_DICT.callUnmute, lang) : pickText(UI_DICT.callMute, lang)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCallState({ ...callState, speakerOn: !callState.speakerOn })}
                    className="min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {callState.speakerOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    <span>{pickText(UI_DICT.callSpeaker, lang)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={endWebRtcCall}
                    className="min-h-[38px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {callState.mode === 'video' ? <VideoOff className="w-4 h-4" /> : <PhoneOff className="w-4 h-4" />}
                    <span>{pickText(UI_DICT.callEnd, lang)}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* Localized Welcome Banner */}
              <div
                className={`p-3 rounded-2xl border text-xs sm:text-sm leading-relaxed ${
                  isDark ? 'bg-[#1F2633] border-[#303B4F] text-[#E2E8F0]' : 'bg-[#F0FDFA] border-[#99F6E4] text-[#115E59]'
                }`}
              >
                {pickText(UI_DICT.chatWelcome, lang)}
              </div>

              {messages.map((m) => {
                const isSelf = m.senderRole === 'user';
                const translated = m.translatedText?.[lang];
                return (
                  <div key={m.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                    <span className={`text-[11px] font-semibold mb-1 ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
                      {m.senderName}
                    </span>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        isSelf
                          ? 'bg-[#FF6B00] text-white rounded-br-sm'
                          : isDark
                            ? 'bg-[#242938] border border-[#343C52] text-[#F1F5F9] rounded-bl-sm'
                            : 'bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A] rounded-bl-sm'
                      }`}
                    >
                      {m.attachment?.type === 'image' && m.attachment.url && (
                        <img
                          src={m.attachment.url}
                          alt={m.attachment.name}
                          className="max-h-40 rounded-lg mb-2 object-cover"
                        />
                      )}
                      {m.attachment?.type === 'audio' && m.attachment.url && (
                        <audio controls src={m.attachment.url} className="w-full max-w-[230px] mb-2" />
                      )}
                      {m.attachment?.type === 'file' && (
                        <div className="flex items-center gap-1.5 font-semibold text-xs mb-1 underline">
                          <FileText className="w-4 h-4 shrink-0" />
                          <span className="truncate">{m.attachment.name}</span>
                        </div>
                      )}
                      <div>{m.text}</div>
                      {autoTranslate && translated && translated !== m.text && (
                        <div
                          className={`mt-1.5 pt-1.5 border-t text-xs ${
                            isSelf
                              ? 'border-white/25 text-white/95'
                              : isDark
                                ? 'border-white/10 text-[#67E8F9]'
                                : 'border-slate-300 text-[#0F766E]'
                          }`}
                        >
                          {translated}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Feature Action Bar (HelloTalk / Telegram Style) */}
            <div
              className={`shrink-0 px-3 py-2 border-t flex items-center gap-1.5 overflow-x-auto ${
                isDark ? 'bg-[#1B202C] border-[#2C3344]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
              }`}
            >
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark ? 'bg-[#252B3B] border-[#3B445C] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#0ABAB5]" />
                <span>{pickText(UI_DICT.chatPhotoSend, lang)}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark ? 'bg-[#252B3B] border-[#3B445C] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                }`}
              >
                <Paperclip className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>{pickText(UI_DICT.chatFileSend, lang)}</span>
              </button>
              <button
                type="button"
                onClick={start30sRecording}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  isRecording
                    ? 'bg-red-600 border-red-500 text-white'
                    : isDark
                      ? 'bg-[#252B3B] border-[#3B445C] text-white'
                      : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                }`}
              >
                {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5 text-[#FF6B00]" />}
                <span>
                  {isRecording
                    ? `${pickText(UI_DICT.chatRecordingStop, lang)} (${30 - recSeconds}s)`
                    : pickText(UI_DICT.chatRecord30s, lang)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setInputText(`[${pickText(UI_DICT.chatAdminConsult, lang)}] `)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark ? 'bg-[#252B3B] border-[#3B445C] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                }`}
              >
                <Headset className="w-3.5 h-3.5 text-[#0ABAB5]" />
                <span>{pickText(UI_DICT.chatAdminConsult, lang)}</span>
              </button>
            </div>

            {/* Hidden File Inputs */}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFilePicked(e, 'image')}
            />
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => handleFilePicked(e, 'file')}
            />

            {/* Input Bar with Trash Icon on Left Side */}
            <form
              onSubmit={handleSubmitText}
              className={`shrink-0 p-2.5 border-t flex items-center gap-2 ${
                isDark ? 'bg-[#151821] border-[#2C3344]' : 'bg-white border-[#E2E8F0]'
              }`}
            >
              <button
                type="button"
                onClick={handleClearHistory}
                title={pickText(UI_DICT.chatClearConfirm, lang)}
                aria-label={pickText(UI_DICT.chatClearConfirm, lang)}
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#222634] border-[#3A4254] text-red-400 hover:bg-red-500/20'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-red-600 hover:bg-red-100'
                }`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={pickText(UI_DICT.chatPlaceholder, lang)}
                className={`flex-1 min-w-0 min-h-[42px] px-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#0ABAB5] ${
                  isDark
                    ? 'bg-[#1F2430] border-[#3B4254] text-white placeholder-[#7C8599]'
                    : 'bg-[#F8FAFC] border-[#CBD2D9] text-[#1A1D20] placeholder-[#94A3B8]'
                }`}
              />
              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                className="w-10 h-10 rounded-xl bg-[#0ABAB5] hover:bg-[#089E9A] text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
};
