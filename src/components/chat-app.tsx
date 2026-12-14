"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  ArrowLeft,
  ArrowUp,
  Banknote,
  BookOpenCheck,
  BriefcaseBusiness,
  Check,
  ClipboardList,
  Copy,
  Crown,
  FileText,
  GraduationCap,
  HeartPulse,
  Landmark,
  Languages,
  Mic,
  MicOff,
  Moon,
  MessagesSquare,
  RotateCcw,
  School,
  Sparkles,
  Sun,
  TrendingUp,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { dictionaries, suggestions, type Lang } from "@/lib/i18n";
import { tracks, type Track, type TrackId } from "@/lib/tracks";
import { ProviderError, type ChatMessage, type ProviderErrorCode } from "@/lib/ai";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  error?: ProviderErrorCode;
};

type View = "home" | "general" | "viva";

const STORAGE_KEY = "chakri-sahayyak.chat.v1";
const LANG_KEY = "chakri-sahayyak.lang.v1";
const MOCK_KEY = "viva-sathi.free-mock.v1";
const FREE_MOCKS_PER_DAY = 1;

const trackIcons: Record<TrackId, React.ComponentType<{ className?: string }>> = {
  bcs: Landmark,
  bank: Banknote,
  primary: School,
  ntrca: BookOpenCheck,
  nursing: HeartPulse,
  sales: TrendingUp,
  hsc: FileText,
  admission: GraduationCap,
};

const ui = {
  bn: {
    brand: "ভাইভা সাথী AI",
    brandSub: "চাকরি সহায়ক",
    heroTitle: "ভাইভা বোর্ডের আগেই, ঘরে বসে মক ভাইভা",
    heroBody:
      "ট্র্যাক বেছে নিন — AI পরীক্ষক একটা করে প্রশ্ন করবে, আপনার উত্তরের ওপর ফলো-আপ করবে, শেষে রিপোর্ট দেবে: উত্তর কতটা ঠিক, গঠন, সময় আর অপ্রয়োজনীয় শব্দ।",
    freeBadge: "ফ্রি: দিনে ১টা ছোট মক",
    proBadge: "Pro: আনলিমিটেড মক",
    chooseTrack: "আপনার ট্র্যাক বেছে নিন",
    generalTitle: "সাধারণ চাকরি সহায়ক",
    generalBody: "সিভি, ইন্টারভিউ, সরকারি চাকরি, ফ্রিল্যান্সিং — যেকোনো প্রশ্ন করুন।",
    startGeneral: "চ্যাট শুরু করুন",
    report: "রিপোর্ট দাও",
    endViva: "ভাইভা শেষ",
    back: "হোম",
    vivaOf: "মক ভাইভা",
    proTitle: "আজকের ফ্রি মক শেষ",
    proBody:
      "ফ্রি প্ল্যানে দিনে ১টা ছোট মক ভাইভা করা যায়। Pro নিলে আনলিমিটেড মক, সব ট্র্যাক আর বিস্তারিত রিপোর্ট পাবেন। (Pro শীঘ্রই আসছে)",
    proButton: "Pro সম্পর্কে জানুন",
    proSoon: "Pro এখনো চালু হয়নি — শীঘ্রই আসছে। ততদিন সাধারণ চ্যাট ফ্রি ব্যবহার করুন।",
    voiceOn: "ভয়েস উত্তর চালু",
    voiceOff: "ভয়েস উত্তর বন্ধ",
    micStart: "বাংলায় বলুন",
    micStop: "শোনা বন্ধ করুন",
    listening: "শুনছি… বলুন",
    answerPlaceholder: "আপনার উত্তর লিখুন বা মাইকে বলুন…",
    startVivaMsg: (name: string) =>
      `আসসালামু আলাইকুম। আমি ${name} মক ভাইভা শুরু করতে চাই। প্রথম প্রশ্নটি করুন।`,
    reportMsg: "রিপোর্ট দাও। ভাইভা শেষ করে আমার পূর্ণ রিপোর্ট দিন।",
  },
  en: {
    brand: "Viva Sathi AI",
    brandSub: "Job Assistant",
    heroTitle: "Practice your viva before the real board",
    heroBody:
      "Pick a track — the AI examiner asks one question at a time, follows up on your answers, and ends with a report on accuracy, structure, timing and filler words.",
    freeBadge: "Free: 1 short mock/day",
    proBadge: "Pro: unlimited mocks",
    chooseTrack: "Choose your track",
    generalTitle: "General Job Assistant",
    generalBody: "CV, interviews, govt jobs, freelancing — ask anything.",
    startGeneral: "Start chat",
    report: "Give report",
    endViva: "End viva",
    back: "Home",
    vivaOf: "Mock viva",
    proTitle: "Today's free mock is used",
    proBody:
      "The free plan includes 1 short mock viva per day. Pro gives unlimited mocks, all tracks and detailed reports. (Pro coming soon)",
    proButton: "About Pro",
    proSoon: "Pro is not live yet — coming soon. Meanwhile the general chat is free.",
    voiceOn: "Voice replies on",
    voiceOff: "Voice replies off",
    micStart: "Speak in Bangla",
    micStop: "Stop listening",
    listening: "Listening… speak now",
    answerPlaceholder: "Type your answer or tap the mic…",
    startVivaMsg: (name: string) =>
      `Hello. I want to start a ${name} mock viva. Please ask the first question.`,
    reportMsg: "রিপোর্ট দাও। Please end the viva and give my full report.",
  },
} as const;

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function freeMocksUsed(): number {
  try {
    const raw = window.localStorage.getItem(MOCK_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date: string; count: number };
    return parsed.date === todayKey() ? parsed.count : 0;
  } catch {
    return 0;
  }
}

function recordFreeMock() {
  window.localStorage.setItem(
    MOCK_KEY,
    JSON.stringify({ date: todayKey(), count: freeMocksUsed() + 1 })
  );
}

/* ---------- Web Speech (bn-BD): phone/browser voice is the base layer ---------- */

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

function getRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
    | (new () => SpeechRecognitionLike)
    | undefined;
  return Ctor ? new Ctor() : null;
}

function speakBangla(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const clean = text.replace(/[*#`_>]/g, "").trim();
  if (!clean) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = "bn-BD";
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.toLowerCase().startsWith("bn"));
  if (voice) utter.voice = voice;
  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
}

export function ChatApp() {
  const [lang, setLang] = useState<Lang>("bn");
  const [view, setView] = useState<View>("home");
  const [track, setTrack] = useState<Track | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showPro, setShowPro] = useState(false);
  const [voiceReply, setVoiceReply] = useState(false);
  const [listening, setListening] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceReplyRef = useRef(false);
  voiceReplyRef.current = voiceReply;

  const t = dictionaries[lang];
  const u = ui[lang];

  useEffect(() => {
    const savedLang = window.localStorage.getItem(LANG_KEY);
    if (savedLang === "bn" || savedLang === "en") setLang(savedLang);
    setMicSupported(getRecognition() !== null);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending, view]);

  const send = useCallback(
    async (raw: string, base?: Message[], modeOverride?: View, trackOverride?: Track | null) => {
      const question = raw.trim();
      if (!question || pending) return;
      const mode = modeOverride ?? view;
      const activeTrack = trackOverride !== undefined ? trackOverride : track;
      const previous = base ?? messages;
      setInput("");
      const assistantId = crypto.randomUUID();
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "user", content: question },
        { id: assistantId, role: "assistant", content: "" },
      ]);
      setPending(true);
      const controller = new AbortController();
      abortRef.current = controller;
      let fullText = "";
      try {
        const history: ChatMessage[] = [
          ...previous,
          { id: "user", role: "user", content: question },
        ].map((m) => ({ role: m.role, content: m.content }) as ChatMessage);
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history,
            lang,
            mode: mode === "viva" ? "viva" : "general",
            track: activeTrack?.id,
          }),
          signal: controller.signal,
        });
        if (!response.ok) {
          const code: ProviderErrorCode =
            response.status === 503
              ? "notConfigured"
              : response.status === 401 || response.status === 403
                ? "auth"
                : response.status === 429 || response.status === 529
                  ? "overloaded"
                  : "unknown";
          throw new ProviderError(code, `Request failed: ${response.status}`);
        }
        if (!response.body) throw new ProviderError("unknown", "Empty response");
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          let text = "";
          let streamError: ProviderErrorCode | null = null;
          for (const line of lines) {
            if (!line.trim()) continue;
            let event: { t?: string; v?: string; c?: ProviderErrorCode };
            try {
              event = JSON.parse(line);
            } catch {
              continue;
            }
            if (event.t === "delta" && event.v) text += event.v;
            else if (event.t === "error") streamError = event.c ?? "unknown";
          }
          if (streamError) throw new ProviderError(streamError, "stream error");
          if (text) {
            fullText += text;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + text } : m
              )
            );
          }
        }
        if (voiceReplyRef.current && fullText) speakBangla(fullText);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, error: error instanceof ProviderError ? error.code : "unknown" }
              : m
          )
        );
      } finally {
        setPending(false);
        abortRef.current = null;
      }
    },
    [lang, messages, pending, view, track]
  );

  const startViva = useCallback(
    (selected: Track) => {
      if (freeMocksUsed() >= FREE_MOCKS_PER_DAY) {
        setShowPro(true);
        return;
      }
      recordFreeMock();
      setShowPro(false);
      setTrack(selected);
      setView("viva");
      setMessages([]);
      void send(u.startVivaMsg(lang === "bn" ? selected.nameBn : selected.nameEn), [], "viva", selected);
    },
    [send, u, lang]
  );

  const startGeneral = useCallback(() => {
    setTrack(null);
    setView("general");
    setMessages([]);
  }, []);

  const goHome = useCallback(() => {
    abortRef.current?.abort();
    if (typeof window !== "undefined" && "speechSynthesis" in window)
      window.speechSynthesis.cancel();
    setView("home");
    setTrack(null);
    setMessages([]);
    setShowPro(false);
  }, []);

  const retry = useCallback(async () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    const before = messages.slice(0, messages.indexOf(lastUser));
    setMessages(before);
    await send(lastUser.content, before);
  }, [messages, send]);

  const copy = useCallback(async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // clipboard unavailable
    }
  }, []);

  const toggleMic = useCallback(() => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = getRecognition();
    if (!recognition) return;
    recognition.lang = lang === "bn" ? "bn-BD" : "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (e) => {
      let transcript = "";
      for (let i = 0; i < e.results.length; i++)
        transcript += e.results[i][0]?.transcript ?? "";
      setInput(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }, [listening, lang]);

  const header = (
    <header className="sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {view !== "home" ? (
          <Button variant="ghost" size="icon" onClick={goHome} aria-label={u.back} className="size-9 shrink-0">
            <ArrowLeft className="size-5" aria-hidden />
          </Button>
        ) : (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <BriefcaseBusiness className="size-5" aria-hidden />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold leading-tight">
            {view === "viva" && track
              ? `${lang === "bn" ? track.nameBn : track.nameEn} · ${u.vivaOf}`
              : u.brand}
          </h1>
          <p className="truncate text-xs text-muted-foreground">
            {view === "home" ? `${u.brandSub} · ${t.tagline}` : u.brand}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label={voiceReply ? u.voiceOff : u.voiceOn}
          onClick={() => {
            setVoiceReply((v) => !v);
            if (voiceReply && "speechSynthesis" in window)
              window.speechSynthesis.cancel();
          }}
        >
          {voiceReply ? <Volume2 className="size-4.5" aria-hidden /> : <VolumeX className="size-4.5" aria-hidden />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Theme"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Sun className="size-4.5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" aria-hidden />
          <Moon className="absolute size-4.5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" aria-hidden />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLang((l) => (l === "bn" ? "en" : "bn"))}
          aria-label={t.language}
          className="rounded-full"
        >
          <Languages className="size-4" aria-hidden />
          {lang === "bn" ? "EN" : "বাং"}
        </Button>
      </div>
    </header>
  );

  if (view === "home") {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        {header}
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-10">
          <section className="hero-gradient mt-4 overflow-hidden rounded-3xl px-5 py-8 text-white shadow-lg sm:px-8 sm:py-10">
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-100">
              <Sparkles className="size-4" aria-hidden />
              {u.brand}
            </div>
            <h2 className="mt-3 max-w-xl text-2xl font-extrabold leading-snug sm:text-3xl">
              {u.heroTitle}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50/90 sm:text-base">
              {u.heroBody}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">
                {u.freeBadge}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/90 px-3 py-1 text-xs font-semibold text-amber-950">
                <Crown className="size-3.5" aria-hidden />
                {u.proBadge}
              </span>
            </div>
          </section>

          {showPro && (
            <section className="mt-4 rounded-3xl border border-amber-300/60 bg-amber-50 p-5 dark:border-amber-400/30 dark:bg-amber-400/10">
              <h3 className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
                <Crown className="size-5" aria-hidden /> {u.proTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-amber-900/80 dark:text-amber-100/80">
                {u.proBody}
              </p>
              <p className="mt-2 text-sm font-medium text-amber-900 dark:text-amber-200">
                {u.proSoon}
              </p>
            </section>
          )}

          <h3 className="mt-8 text-lg font-bold">{u.chooseTrack}</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tracks.map((tr) => {
              const Icon = trackIcons[tr.id];
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => startViva(tr)}
                  className="group flex items-start gap-3 rounded-3xl border bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold leading-tight">
                      {lang === "bn" ? tr.nameBn : tr.nameEn}
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-muted-foreground">
                      {lang === "bn" ? tr.descBn : tr.descEn}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <section className="mt-6 rounded-3xl border bg-card p-5 shadow-sm">
            <h3 className="flex items-center gap-2 font-bold">
              <MessagesSquare className="size-5 text-primary" aria-hidden />
              {u.generalTitle}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{u.generalBody}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {suggestions[lang].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    startGeneral();
                    void send(s, [], "general", null);
                  }}
                  className="rounded-full border bg-background px-3 py-1.5 text-sm transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {s}
                </button>
              ))}
            </div>
            <Button className="mt-4 rounded-full" onClick={startGeneral}>
              {u.startGeneral}
            </Button>
          </section>

          <p className="mt-6 text-center text-[11px] leading-snug text-muted-foreground">
            {t.disclaimer}
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col bg-background">
      {header}
      <main className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 pb-6">
        {messages.length === 0 && view === "general" ? (
          <div className="flex min-h-full flex-col justify-center py-10">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Sparkles className="size-4" aria-hidden />
              {t.emptyTitle}
            </div>
            <p className="mt-2 max-w-prose text-sm text-muted-foreground">{t.emptyBody}</p>
            <div className="mt-6 flex flex-col gap-2">
              {suggestions[lang].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-2xl border bg-card px-4 py-3 text-left text-sm shadow-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5 py-5">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-lg bg-primary px-4 py-2.5 text-[15px] leading-relaxed text-primary-foreground shadow-sm">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <BriefcaseBusiness className="size-4" aria-hidden />
                  </div>
                  <div className="flex min-w-0 max-w-[92%] flex-col gap-2">
                    <div className="space-y-3 text-[15px] leading-relaxed">
                      {m.content ? (
                        <Markdown text={m.content} />
                      ) : pending ? (
                        <span className="inline-flex items-center gap-2 text-muted-foreground">
                          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground" />
                          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:150ms]" />
                          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:300ms]" />
                          {t.thinkingShort}
                        </span>
                      ) : null}
                    </div>
                    {m.error && (
                      <div className="flex flex-col gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 px-3 py-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-destructive">
                          {t.errorTitle}
                        </p>
                        <p className="text-sm text-destructive">{errorMessage(m.error, t)}</p>
                        <div>
                          <Button variant="outline" size="sm" onClick={retry}>
                            <RotateCcw className="size-3.5" aria-hidden />
                            {t.retry}
                          </Button>
                        </div>
                      </div>
                    )}
                    {m.content && !pending && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copy(m.id, m.content)}
                          className="h-8 px-2 text-xs text-muted-foreground"
                        >
                          {copiedId === m.id ? (
                            <Check className="size-3.5" aria-hidden />
                          ) : (
                            <Copy className="size-3.5" aria-hidden />
                          )}
                          {copiedId === m.id ? t.copied : t.copy}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => speakBangla(m.content)}
                          className="h-8 px-2 text-xs text-muted-foreground"
                          aria-label={u.voiceOn}
                        >
                          <Volume2 className="size-3.5" aria-hidden />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}
        <div ref={endRef} />
      </main>

      <div className="sticky bottom-0 border-t border-border/60 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto w-full max-w-3xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          {view === "viva" && (
            <div className="mb-2.5 flex flex-wrap gap-2">
              <Button
                size="sm"
                className="rounded-full"
                disabled={pending}
                onClick={() => send(u.reportMsg)}
              >
                <ClipboardList className="size-4" aria-hidden />
                {u.report}
              </Button>
              <Button size="sm" variant="outline" className="rounded-full" onClick={goHome}>
                {u.endViva}
              </Button>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-end gap-2 rounded-3xl border bg-card p-1.5 shadow-sm focus-within:border-primary/60"
          >
            {micSupported && (
              <Button
                type="button"
                size="icon"
                variant={listening ? "destructive" : "ghost"}
                onClick={toggleMic}
                aria-label={listening ? u.micStop : u.micStart}
                className="size-10 shrink-0 rounded-full"
              >
                {listening ? <MicOff className="size-5" aria-hidden /> : <Mic className="size-5" aria-hidden />}
              </Button>
            )}
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? u.listening : view === "viva" ? u.answerPlaceholder : t.placeholder}
              rows={1}
              aria-label={t.placeholder}
              inputMode="text"
              enterKeyHint="send"
              className="max-h-32 min-h-10 flex-1 resize-none border-0 bg-transparent text-base shadow-none focus-visible:ring-0"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
            />
            <Button
              type="submit"
              size="icon"
              disabled={pending || !input.trim()}
              aria-label={t.send}
              className="size-10 shrink-0 rounded-full"
            >
              <ArrowUp className="size-5" aria-hidden />
            </Button>
          </form>
          <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{t.disclaimer}</p>
        </div>
      </div>
    </div>
  );
}

function errorMessage(code: ProviderErrorCode, t: (typeof dictionaries)["bn"]) {
  switch (code) {
    case "notConfigured":
      return t.errorConfig;
    case "auth":
      return t.errorAuth;
    case "overloaded":
      return t.errorOverloaded;
    case "model":
      return t.errorModel;
    case "truncated":
      return t.errorTruncated;
    default:
      return t.errorGeneric;
  }
}

function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  let numbers: string[] = [];
  const flushBullets = () => {
    if (bullets.length === 0) return;
    const items = bullets;
    bullets = [];
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="ml-4 list-disc space-y-1.5 marker:text-primary">
        {items.map((item, i) => (
          <li key={i}>{inline(item)}</li>
        ))}
      </ul>
    );
  };
  const flushNumbers = () => {
    if (numbers.length === 0) return;
    const items = numbers;
    numbers = [];
    blocks.push(
      <ol key={`ol-${blocks.length}`} className="ml-4 list-decimal space-y-1.5 marker:font-semibold marker:text-primary">
        {items.map((item, i) => (
          <li key={i}>{inline(item)}</li>
        ))}
      </ol>
    );
  };
  const flushAll = () => {
    flushBullets();
    flushNumbers();
  };
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushAll();
      return;
    }
    const heading = line.match(/^\s*#{1,3}\s+(.*)$/);
    if (heading) {
      flushAll();
      blocks.push(
        <p key={`h-${i}`} className="pt-1 font-bold">
          {inline(heading[1])}
        </p>
      );
      return;
    }
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    if (bullet) {
      flushNumbers();
      bullets.push(bullet[1]);
      return;
    }
    const numbered = line.match(/^\s*(?:\d+|[০-৯]+)[.)]\s+(.*)$/);
    if (numbered) {
      flushBullets();
      numbers.push(numbered[1]);
      return;
    }
    flushAll();
    blocks.push(
      <p key={`p-${i}`} className="whitespace-pre-wrap">
        {inline(line)}
      </p>
    );
  });
  flushAll();
  return <>{blocks}</>;
}

function inline(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}
