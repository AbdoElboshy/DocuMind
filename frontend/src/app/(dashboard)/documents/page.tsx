'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, ChevronDown, ChevronUp } from 'lucide-react';
import { useDocuments } from '@/hooks/useDocuments';
import { useDocumentStore } from '@/stores/document.store';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { Button } from '@/components/ui/button';
import { UploadZone } from '@/components/documents/upload-zone';
import { DocumentList } from '@/components/documents/document-list';
import { DocumentPreview } from '@/components/documents/document-preview';
import type { Document } from '@/types/document.types';

// ── Page ─────────────────────────────────────────────

export default function DocumentsPage() {
  const {
    documents,
    total,
    isLoading,
    filters,
    page,
    totalPages,
    setFilters,
    goToPage,
    refetch,
  } = useDocuments();

  const selectDocument = useDocumentStore((s) => s.selectDocument);
  const selectedDocument = useDocumentStore((s) => s.selectedDocument);
  const clearSelection = useDocumentStore((s) => s.clearSelection);

  const [showUpload, setShowUpload] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);

  const handleSelectDocument = (doc: Document) => {
    selectDocument(doc);
    setPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    clearSelection();
  };

  return (
    <PageWrapper
      title="Documents"
      breadcrumbs={[
        { label: 'Dashboard', href: '/' },
        { label: 'Documents' },
      ]}
      action={
        <Button onClick={() => setShowUpload(!showUpload)}>
          {showUpload ? (
            <>
              <ChevronUp className="mr-2 h-4 w-4" />
              Hide Upload
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Upload Document
            </>
          )}
        </Button>
      }
    >
      {/* ── Upload zone (collapsible) ──────── */}
      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="mb-6 overflow-hidden"
          >
            <UploadZone onUploadComplete={refetch} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Document list ─────────────────── */}
      <DocumentList
        documents={documents}
        total={total}
        isLoading={isLoading}
        filters={filters}
        page={page}
        totalPages={totalPages}
        onFiltersChange={setFilters}
        onPageChange={goToPage}
        onSelectDocument={handleSelectDocument}
        onUploadClick={() => setShowUpload(true)}
        refetch={refetch}
      />

      {/* ── Document preview sheet ────────── */}
      <DocumentPreview
        document={selectedDocument}
        open={previewOpen}
        onClose={handleClosePreview}
        onDeleted={refetch}
      />
    </PageWrapper>
  );
}
