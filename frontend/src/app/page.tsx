'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import {
  Brain,
  BookOpen,
  FileUp,
  Cpu,
  Upload,
  Settings,
  Sparkles,
  ArrowRight,
  FileText,
  FileType,
  FileImage,
  Image as ImageIcon,
  ChevronRight,
  Github,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// ═══════════════════════════════════════════════════════
//  Landing Page — Public (no auth required)
// ═══════════════════════════════════════════════════════

// ── Feature cards data ───────────────────────────────

const FEATURES = [
  {
    icon: FileUp,
    title: 'Any Document Format',
    description:
      'PDF, DOCX, PPTX, images, and plain text. Upload anything and we extract the content automatically.',
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    icon: BookOpen,
    title: 'AI-Powered Summaries',
    description:
      'Brief, detailed, bullet points, executive, or custom — choose your summary style.',
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Brain,
    title: 'Interactive Quizzes',
    description:
      'MCQ, True/False, Fill-in-the-Blank, and Short Answer with instant AI grading.',
    color: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-500/10',
  },
  {
    icon: Cpu,
    title: 'Multi-Model Support',
    description:
      'OpenAI, Anthropic, Google, or your own custom endpoint. Pick the best model for each task.',
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-500/10',
  },
] as const;

// ── How it works steps ───────────────────────────────

const STEPS = [
  {
    icon: Upload,
    title: 'Upload',
    description: 'Upload any document — PDF, DOCX, images, and more.',
  },
  {
    icon: Settings,
    title: 'Configure',
    description: 'Choose your AI model, summary style, or quiz settings.',
  },
  {
    icon: Sparkles,
    title: 'Generate',
    description: 'Get summaries or quizzes instantly with one click.',
  },
] as const;

// ── Supported formats ────────────────────────────────

const FORMATS = [
  { icon: FileText, label: 'PDF', color: 'text-red-500' },
  { icon: FileType, label: 'DOCX', color: 'text-blue-500' },
  { icon: FileType, label: 'PPTX', color: 'text-orange-500' },
  { icon: FileText, label: 'TXT', color: 'text-gray-500' },
  { icon: FileImage, label: 'PNG', color: 'text-emerald-500' },
  { icon: ImageIcon, label: 'JPG', color: 'text-pink-500' },
] as const;

// ── Animation wrapper ────────────────────────────────

function AnimateOnScroll({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════
//  Page Component
// ═══════════════════════════════════════════════════════

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col">
      {/* ── Navbar ───────────────────────────────── */}
      <nav className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <Brain className="h-6 w-6 text-primary" />
            DocuMind AI
          </Link>

          {/* Nav links — hidden on mobile */}
          <div className="hidden items-center gap-6 sm:flex">
            <a
              href="#features"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              How It Works
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
            >
              <Github className="h-4 w-4" />
              GitHub
            </a>
          </div>

          {/* CTA */}
          <Button asChild size="sm">
            <Link href="/register">Get Started</Link>
          </Button>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────── */}
      <section className="relative overflow-hidden px-4 py-24 sm:py-32 lg:py-40">
        {/* Background pattern */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,hsl(var(--muted))_1px,transparent_0)] bg-[size:3rem_3rem] opacity-30" />
          <div className="absolute left-1/2 top-0 -translate-x-1/2 h-[500px] w-[800px] rounded-full bg-primary/5 blur-3xl" />
        </div>

        <div className="mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-6 inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
              <Sparkles className="mr-2 h-3.5 w-3.5" />
              AI-Powered Document Intelligence
            </div>
          </motion.div>

          <motion.h1
            className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            Transform Any Document Into{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-emerald-500 bg-clip-text text-transparent">
              Knowledge
            </span>
          </motion.h1>

          <motion.p
            className="mx-auto mb-10 max-w-2xl text-lg text-muted-foreground sm:text-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            Upload any document and let AI generate comprehensive summaries and
            interactive quizzes in seconds.
          </motion.p>

          <motion.div
            className="flex flex-col gap-3 sm:flex-row sm:justify-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Button asChild size="lg" className="text-base">
              <Link href="/register">
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="text-base">
              <a href="#features">Learn More</a>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────── */}
      <section id="features" className="border-t bg-muted/30 px-4 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <AnimateOnScroll className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need
            </h2>
            <p className="mx-auto max-w-xl text-muted-foreground">
              From document parsing to AI analysis — all the tools in one platform.
            </p>
          </AnimateOnScroll>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature, i) => (
              <AnimateOnScroll key={feature.title} delay={i * 0.08}>
                <div className="group rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md h-full">
                  <div
                    className={`mb-4 inline-flex rounded-lg p-2.5 ${feature.bg}`}
                  >
                    <feature.icon className={`h-5 w-5 ${feature.color}`} />
                  </div>
                  <h3 className="mb-2 font-semibold">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────── */}
      <section id="how-it-works" className="border-t px-4 py-20 sm:py-28">
        <div className="mx-auto max-w-4xl">
          <AnimateOnScroll className="mb-16 text-center">
            <h2 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
              How It Works
            </h2>
            <p className="mx-auto max-w-xl text-muted-foreground">
              Three simple steps to go from document to knowledge.
            </p>
          </AnimateOnScroll>

          <div className="relative grid gap-8 sm:grid-cols-3">
            {/* Connecting line (desktop only) */}
            <div className="absolute top-12 left-[16.66%] right-[16.66%] hidden h-px bg-border sm:block" />

            {STEPS.map((step, i) => (
              <AnimateOnScroll
                key={step.title}
                delay={i * 0.12}
                className="relative text-center"
              >
                <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-primary/20 bg-background shadow-sm">
                  <step.icon className="h-10 w-10 text-primary" />
                </div>
                <div className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">
                  Step {i + 1}
                </div>
                <h3 className="mb-2 text-lg font-semibold">{step.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {step.description}
                </p>
                {i < STEPS.length - 1 && (
                  <ChevronRight className="absolute -right-4 top-12 hidden h-5 w-5 text-muted-foreground sm:block" />
                )}
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* ── Supported Formats ────────────────────── */}
      <section className="border-t bg-muted/30 px-4 py-16">
        <div className="mx-auto max-w-4xl">
          <AnimateOnScroll className="mb-10 text-center">
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Supported Formats
            </h2>
            <p className="text-muted-foreground">
              Upload documents in any of these formats.
            </p>
          </AnimateOnScroll>

          <AnimateOnScroll>
            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
              {FORMATS.map((fmt) => (
                <div
                  key={fmt.label}
                  className="flex flex-col items-center gap-2"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl border bg-card shadow-sm">
                    <fmt.icon className={`h-7 w-7 ${fmt.color}`} />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    {fmt.label}
                  </span>
                </div>
              ))}
            </div>
          </AnimateOnScroll>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────── */}
      <section className="border-t px-4 py-20 sm:py-28">
        <AnimateOnScroll className="mx-auto max-w-2xl text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to transform your documents?
          </h2>
          <p className="mb-8 text-lg text-muted-foreground">
            Join DocuMind AI and start generating summaries and quizzes for free.
          </p>
          <Button asChild size="lg" className="text-base">
            <Link href="/register">
              Get Started Free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </AnimateOnScroll>
      </section>

      {/* ── Footer ───────────────────────────────── */}
      <footer className="border-t px-4 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Brain className="h-4 w-4" />
            <span>© {new Date().getFullYear()} DocuMind AI</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              GitHub
            </a>
            <a href="#" className="hover:text-foreground transition-colors">
              Privacy
            </a>
            <a href="#" className="hover:text-foreground transition-colors">
              Terms
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
