import type { Metadata } from 'next';
import { Brain, FileUp, Sparkles, HelpCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Authentication',
};

// ── Feature highlights ───────────────────────────────

const FEATURES = [
  {
    icon: FileUp,
    title: 'Upload Any Format',
    description: 'PDF, DOCX, PPTX, TXT, and images — we handle them all.',
  },
  {
    icon: Sparkles,
    title: 'AI-Powered Analysis',
    description: 'Get instant summaries, key insights, and deep analysis.',
  },
  {
    icon: HelpCircle,
    title: 'Interactive Quizzes',
    description: 'Auto-generated quizzes to test your understanding.',
  },
] as const;

// ── Layout ───────────────────────────────────────────

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* ── Left panel — branding (hidden on mobile) ── */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 to-indigo-800 p-10 text-white lg:flex">
        {/* Decorative shapes */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
          <div className="absolute left-1/2 top-1/3 h-2 w-2 rounded-full bg-white/40" />
          <div className="absolute left-1/4 top-2/3 h-3 w-3 rounded-full bg-white/30" />
          <div className="absolute right-1/3 top-1/4 h-1.5 w-1.5 rounded-full bg-white/50" />
          <div className="absolute bottom-1/4 left-1/3 h-2.5 w-2.5 rounded-full bg-white/20" />
          <div className="absolute right-1/4 top-1/2 h-1 w-1 rounded-full bg-white/60" />
        </div>

        {/* Logo + tagline */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
              <Brain className="h-6 w-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight">
              DocuMind AI
            </span>
          </div>
          <p className="mt-6 max-w-md text-xl font-medium leading-relaxed text-white/90">
            Transform any document into knowledge
          </p>
          <p className="mt-2 max-w-sm text-sm text-white/60">
            Upload your documents and let AI do the heavy lifting —
            summaries, quizzes, and insights in seconds.
          </p>
        </div>

        {/* Feature highlights */}
        <div className="relative z-10 space-y-6">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 backdrop-blur-sm">
                <feature.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="text-sm text-white/70">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <p className="relative z-10 text-xs text-white/40">
          © {new Date().getFullYear()} DocuMind AI. All rights reserved.
        </p>
      </div>

      {/* ── Right panel — form area ───────────────── */}
      <div className="flex flex-col">
        {/* Mobile header */}
        <div className="flex items-center gap-2 p-6 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Brain className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">DocuMind AI</span>
        </div>

        {/* Centered form */}
        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
