'use client';

import * as React from 'react';
import { Sparkles, History } from 'lucide-react';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { GenerateSummary } from '@/components/summaries/generate-summary';
import { SummaryHistory } from '@/components/summaries/summary-history';

// ═══════════════════════════════════════════════════════
//  Summaries Page
//  Two tabs — Generate new summaries & view history.
// ═══════════════════════════════════════════════════════

export default function SummariesPage() {
  return (
    <PageWrapper
      title="Summaries"
      description="Generate AI-powered summaries from your documents"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Summaries' },
      ]}
    >
      <Tabs defaultValue="generate" className="w-full">
        <TabsList className="mb-6 w-full sm:w-auto">
          <TabsTrigger value="generate" className="gap-2">
            <Sparkles className="h-4 w-4" />
            Generate
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generate">
          <GenerateSummary />
        </TabsContent>

        <TabsContent value="history">
          <SummaryHistory />
        </TabsContent>
      </Tabs>
    </PageWrapper>
  );
}
