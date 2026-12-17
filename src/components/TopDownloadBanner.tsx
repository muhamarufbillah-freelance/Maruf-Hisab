import {CheckCircle2, Download, Share2, Smartphone, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function TopDownloadBanner() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (isInstalled || dismissed) return null;

  const handleDownloadClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <div className="bg-gradient-to-r from-[#0084FF] via-[#A033FF] to-[#FF3B7F] text-white px-3 sm:px-6 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt="মারুফ-রুক্সির গল্প লোগো"
              className="w-8 h-8 rounded-xl shadow-sm shrink-0 bg-white/10"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold truncate">
                মারুফ-রুক্সির গল্প ❤️ — ফ্রি মেসেঞ্জার ও গ্রুপ কলিং অ্যাপ
              </p>
              <p className="hidden sm:block text-[11px] text-white/90 truncate">
                সরাসরি এখান থেকে ডাউনলোড করে মোবাইলে অ্যাপ হিসেবে ব্যবহার করুন (লো-ডাটা কল সাপোর্ট)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#A033FF] hover:bg-white/95 text-xs font-bold shadow-sm transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>অ্যাপ ডাউনলোড</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="ব্যানার বন্ধ করুন"
              className="p-1.5 rounded-full hover:bg-white/20 text-white/90 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="অ্যাপ ডাউনলোড নির্দেশনা"
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/icon.svg"
                alt="মারুফ-রুক্সির গল্প"
                className="w-12 h-12 rounded-2xl shadow"
              />
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  মারুফ-রুক্সির গল্প ❤️ ডাউনলোড
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ১০০% ফ্রি · Play Store ছাড়াই সরাসরি ইনস্টল
                </p>
              </div>
            </div>

            {isIOS ? (
              <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl">
                <p className="flex items-start gap-2">
                  <Share2 className="w-4 h-4 text-[#0084FF] shrink-0 mt-0.5" />
                  <span>
                    ১. Safari ব্রাউজারের নিচে <strong>Share</strong> আইকনে ট্যাপ করুন।
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-[#FF3B7F] shrink-0 mt-0.5" />
                  <span>
                    ২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> চাপুন—সাথে সাথে অ্যাপটি মোবাইলে চলে আসবে!
                  </span>
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl">
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0084FF] shrink-0 mt-0.5" />
                  <span>
                    ১. ব্রাউজারের উপরে ডানপাশে <strong>থ্রি-ডট (⋮)</strong> বাটনে চাপুন (অথবা অ্যাড্রেস বারে থাকা Install আইকন)।
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-[#FF3B7F] shrink-0 mt-0.5" />
                  <span>
                    ২. <strong>Install app / Add to Home screen</strong> সিলেক্ট করলেই লাভ লোগোসহ অ্যাপটি ডাউনলোড হয়ে যাবে।
                  </span>
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-[#0084FF] to-[#A033FF] text-white text-sm font-bold hover:opacity-95 transition-opacity cursor-pointer"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      )}
    </>
  );
}
