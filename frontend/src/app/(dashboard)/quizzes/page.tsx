'use client';

import * as React from 'react';
import { Sparkles, BookOpen, BarChart3 } from 'lucide-react';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { GenerateQuiz } from '@/components/quizzes/generate-quiz';
import { QuizHistory } from '@/components/quizzes/quiz-history';
import { QuizAnalytics } from '@/components/quizzes/quiz-analytics';

// ═══════════════════════════════════════════════════════
//  Quizzes Page
//  Three tabs — Generate, My Quizzes, Results
// ═══════════════════════════════════════════════════════

export default function QuizzesPage() {
  return (
    <PageWrapper
      title="Quizzes"
      description="Generate AI-powered quizzes from your documents"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Quizzes' },
      ]}
    >
      <Tabs defaultValue="generate" className="w-full">
        <TabsList className="mb-6 w-full sm:w-auto">
          <TabsTrigger value="generate" className="gap-2">
            <Sparkles className="h-4 w-4" />
            Generate
          </TabsTrigger>
          <TabsTrigger value="my-quizzes" className="gap-2">
            <BookOpen className="h-4 w-4" />
            My Quizzes
          </TabsTrigger>
          <TabsTrigger value="results" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Results
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generate">
          <GenerateQuiz />
        </TabsContent>

        <TabsContent value="my-quizzes">
          <QuizHistory />
        </TabsContent>

        <TabsContent value="results">
          <QuizAnalytics />
        </TabsContent>
      </Tabs>
    </PageWrapper>
  );
}
