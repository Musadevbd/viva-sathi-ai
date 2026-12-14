export type Lang = "bn" | "en";

type Dict = Record<string, string>;

const bn: Dict = {
  appName: "চাকরি সহায়ক",
  tagline: "বাংলাদেশের চাকরিপ্রার্থীদের AI সহায়ক",
  emptyTitle: "চাকরি নিয়ে যা জানতে চান জিজ্ঞাসা করুন",
  emptyBody:
    "সিভি, ইন্টারভিউ, চাকরির খোঁজা আর বাংলাদেশের বাজার — যেকোনো প্রশ্ন করুন, উত্তর পাবেন।",
  placeholder: "আপনার প্রশ্ন লিখুন…",
  send: "পাঠান",
  clear: "চ্যাট মুছুন",
  you: "আপনি",
  assistant: "সহায়ক",
  thinking: "উত্তর লিখছে…",
  thinkingShort: "লিখছে…",
  copy: "কপি",
  copied: "কপি হয়েছে",
  retry: "আবার চেষ্টা করুন",
  errorTitle: "উত্তর দেওয়া যায়নি",
  errorGeneric:
    "সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন, অথবা প্রশ্নটা একটু সরল করে লিখুন।",
  errorConfig:
    "AI সেটআপ করা নেই। প্র্যাডমিনকে অ্যাপ কনফিগারেশন দেখতে বলুন।",
  errorAuth: "AI সার্ভারের সাথে সংযোগ ব্যর্থ। প্র্যাডমিনকে API কী যাচাই করতে বলুন।",
  errorOverloaded:
    "AI সার্ভার এখন ব্যস্ত। একটু পরে আবার চেষ্টা করুন।",
  errorModel:
    "AI মডেলটি পাওয়া যায়নি। প্র্যাডমিনকে মডেল সেটিং দেখতে বলুন।",
  errorTruncated: "উত্তরটি অসম্পূর্ণ হয়েছে। আবার চেষ্টা করুন।",
  suggestionsTitle: "কিছু প্রশ্ন",
  language: "ভাষা",
  disclaimer:
    "উত্তরগুলো সাধারণ তথ্য, চাকরির অফার নয়। সিভি ও অফিসিয়াল চাকরির উৎস যাচাই করে নিন।",
  youAreTesting: "আপনি এখন টেস্ট করছেন",
  startOver: "নতুন করে শুরু",
};

const en: Dict = {
  appName: "Job Assistant",
  tagline: "Your AI helper for jobs in Bangladesh",
  emptyTitle: "Ask anything about getting a job",
  emptyBody:
    "CVs, interviews, job hunting and the Bangladeshi market — ask a question and get an answer.",
  placeholder: "Type your question…",
  send: "Send",
  clear: "Clear chat",
  you: "You",
  assistant: "Assistant",
  thinking: "Writing an answer…",
  thinkingShort: "Writing…",
  copy: "Copy",
  copied: "Copied",
  retry: "Try again",
  errorTitle: "Could not answer",
  errorGeneric:
    "Something went wrong. Try again in a moment, or rephrase your question.",
  errorConfig: "AI is not configured. Ask an admin to check the app configuration.",
  errorAuth: "Could not reach the AI server. Ask an admin to check the API key.",
  errorOverloaded: "The AI server is busy right now. Try again in a moment.",
  errorModel: "The AI model could not be found. Ask an admin to check the model setting.",
  errorTruncated: "The answer came back incomplete. Please try again.",
  suggestionsTitle: "Try asking",
  language: "Language",
  disclaimer:
    "Answers are general guidance, not job offers. Always verify CVs and use official job sources.",
  youAreTesting: "You are testing",
  startOver: "Start over",
};

export const dictionaries: Record<Lang, Dict> = { bn, en };

export function isLang(value: unknown): value is Lang {
  return value === "bn" || value === "en";
}

export const suggestions: Record<Lang, string[]> = {
  bn: [
    "নতুন গ্র্যাজুয়েটের জন্য ভালো CV কেমন হওয়া উচিত?",
    "বাংলাদেশে ইন্টারভিউয়ে কী কী প্রশ্ন করা হয়?",
    "ডেভেলপার হিসেবে কোন স্কিল ডিমান্ড বেশি?",
    "চাকরির আবেদনপত্রে ইমপ্রেসন কীভাবে তৈরি করব?",
    "ফ্রিল্যান্সিং শুরু করার জন্য প্রথম ধাপ কী?",
  ],
  en: [
    "What should a fresh graduate's CV look like?",
    "What questions are asked in interviews in Bangladesh?",
    "Which skills are in demand for developers?",
    "How do I write a cover letter for a job application?",
    "What is the first step to start freelancing?",
  ],
};
