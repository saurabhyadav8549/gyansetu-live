import Link from "next/link";
import { BookOpen, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-700 transition">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg text-slate-900 tracking-tight block leading-none">
              {siteConfig.brandName}
            </span>
            <span className="text-[11px] font-medium text-indigo-600 tracking-wide">
              {siteConfig.tagline}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <a
            href="#book-demo"
            className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-sm"
          >
            Book Free Demo
          </a>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition"
          >
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Admin</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
