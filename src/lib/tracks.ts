export type TrackId =
  | "bcs" | "bank" | "primary" | "ntrca" | "nursing" | "sales" | "hsc" | "admission";

export type Track = {
  id: TrackId;
  nameBn: string;
  nameEn: string;
  descBn: string;
  descEn: string;
  focusBn: string;
};

export const tracks: Track[] = [
  { id: "bcs", nameBn: "BCS ভাইভা", nameEn: "BCS Viva", descBn: "ক্যাডার পছন্দ, মুক্তিযুদ্ধ, সংবিধান ও সাম্প্রতিক বিষয়", descEn: "Cadre choice, Liberation War, constitution & current affairs", focusBn: "BCS ক্যাডার ভাইভা: মুক্তিযুদ্ধ, সংবিধান, বাংলাদেশ ও আন্তর্জাতিক সাম্প্রতিক ঘটনা, নিজের বিষয় ও ক্যাডার পছন্দের যুক্তি" },
  { id: "bank", nameBn: "ব্যাংক ভাইভা", nameEn: "Bank Viva", descBn: "বাংলাদেশ ব্যাংক, অর্থনীতি ও ব্যাংকিং ধারণা", descEn: "Bangladesh Bank, economy & banking concepts", focusBn: "ব্যাংক ভাইভা (বাংলাদেশ ব্যাংক ও রাষ্ট্রায়ত্ত ব্যাংক): মুদ্রানীতি, মুদ্রাস্ফীতি, ব্যাংকিং পরিভাষা, অর্থনীতি ও নিজের বিষয়" },
  { id: "primary", nameBn: "প্রাইমারি শিক্ষক", nameEn: "Primary Teacher", descBn: "শিশু শিক্ষা, পাঠদান ও শ্রেণিকক্ষ ব্যবস্থাপনা", descEn: "Child education, teaching & classroom management", focusBn: "সরকারি প্রাথমিক বিদ্যালয়ের সহকারী শিক্ষক ভাইভা: শিশু মনোবিজ্ঞান, পাঠদান পদ্ধতি, শ্রেণিকক্ষ ব্যবস্থাপনা, প্রাথমিক শিক্ষা কার্যক্রম" },
  { id: "ntrca", nameBn: "NTRCA শিক্ষক", nameEn: "NTRCA Teacher", descBn: "বিষয়ভিত্তিক জ্ঞান ও শিক্ষকতা দক্ষতা", descEn: "Subject knowledge & teaching skills", focusBn: "NTRCA শিক্ষক নিবন্ধন ভাইভা: নিজের বিষয়ের গভীর জ্ঞান, পাঠ পরিকল্পনা, মূল্যায়ন পদ্ধতি ও শিক্ষকতার প্রতি আগ্রহ" },
  { id: "nursing", nameBn: "নার্সিং ভাইভা", nameEn: "Nursing Viva", descBn: "রোগীসেবা, ক্লিনিক্যাল জ্ঞান ও নৈতিকতা", descEn: "Patient care, clinical knowledge & ethics", focusBn: "নার্সিং ভাইভা: রোগীসেবা, মৌলিক ক্লিনিক্যাল জ্ঞান, সংক্রমণ নিয়ন্ত্রণ, পেশাগত নৈতিকতা ও জরুরি পরিস্থিতি সামলানো" },
  { id: "sales", nameBn: "সেলস / মার্কেটিং", nameEn: "Sales / Marketing", descBn: "কাস্টমার সামলানো, টার্গেট ও যোগাযোগ দক্ষতা", descEn: "Customer handling, targets & communication", focusBn: "সেলস ও মার্কেটিং চাকরির ইন্টারভিউ: কাস্টমার সামলানো, টার্গেট পূরণ, আপত্তি মোকাবিলা, যোগাযোগ ও উপস্থাপনা দক্ষতা" },
  { id: "hsc", nameBn: "HSC প্র্যাকটিক্যাল", nameEn: "HSC Practical", descBn: "ব্যবহারিক পরীক্ষার মৌখিক প্রশ্নের অনুশীলন", descEn: "Practical exam oral question practice", focusBn: "HSC ব্যবহারিক পরীক্ষার ভাইভা: পরীক্ষার মূলনীতি, যন্ত্রপাতি ও উপকরণের ব্যবহার, পর্যবেক্ষণ ও ফলাফল ব্যাখ্যা" },
  { id: "admission", nameBn: "ভর্তি ভাইভা", nameEn: "Admission Viva", descBn: "বিশ্ববিদ্যালয় ভর্তি ও বিষয় পছন্দের যুক্তি", descEn: "University admission & subject choice", focusBn: "বিশ্ববিদ্যালয় ভর্তি ভাইভা: কেন এই বিষয় ও প্রতিষ্ঠান, নিজের শক্তি-দুর্বলতা, ভবিষ্যৎ পরিকল্পনা ও সাধারণ জ্ঞান" },
];

export function getTrack(id: unknown): Track | null {
  return tracks.find((t) => t.id === id) ?? null;
}
