/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header.js';
import { ChatView } from './components/ChatView.js';
import { DirectExplorer } from './components/DirectExplorer.js';
import { ReportDetailModal } from './components/ReportDetailModal.js';
import { DatasetItem, DatasetMetadata } from './types.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'explorer'>('chat');
  const [selectedReport, setSelectedReport] = useState<DatasetItem | null>(null);
  const [metadata, setMetadata] = useState<DatasetMetadata | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [reportChanges, setReportChanges] = useState<Record<string, DatasetItem | null>>({});
  const [reportStatus, setReportStatus] = useState('');
  const openRequest = useRef<AbortController | null>(null);

  async function openReport(item: DatasetItem) {
    openRequest.current?.abort();
    const controller = new AbortController();
    openRequest.current = controller;
    setReportStatus('Loading report…');
    try {
      const response = await fetch(`/api/records/acn/${encodeURIComponent(item.row.acn_num_ACN)}`, { signal: controller.signal });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || body.error || 'Could not load the report.');
      if (!body.records?.[0]) throw new Error('This report no longer exists.');
      if (!controller.signal.aborted) { setSelectedReport(body.records[0]); setReportStatus(''); }
    } catch (error) {
      if (!controller.signal.aborted) setReportStatus(error instanceof Error ? error.message : 'Could not load the report.');
    }
  }

  function reportChanged(acn: string, item: DatasetItem | null) {
    setReportChanges(previous => ({ ...previous, [acn]: item }));
    setSelectedReport(item);
    setDataVersion(version => version + 1);
    setReportStatus(item ? `Report ${acn} saved.` : `Report ${acn} deleted.`);
    void fetchMetadata(true);
  }

  const fetchMetadata = async (force: boolean = false) => {
    try {
      const res = await fetch(`/api/dataset/info${force ? '?force=true' : ''}`);
      if (res.ok) {
        const data = await res.json();
        setMetadata(data);
      }
    } catch (err) {
      console.warn('Failed to load dataset metadata:', err);
    }
  };

  useEffect(() => {
    fetchMetadata();
    return () => openRequest.current?.abort();
  }, []);

  return (
    <div className="h-dvh bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500/30 selection:text-sky-200">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        metadata={metadata}
        onRefreshMetadata={() => fetchMetadata(true)}
      />

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {reportStatus && <div role="status" className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-2 text-sm text-slate-300">
          <span>{reportStatus}</span><button onClick={() => { openRequest.current?.abort(); setReportStatus(''); }} className="text-sky-400">Dismiss</button>
        </div>}
        {activeTab === 'chat' ? (
          <ChatView onSelectReport={openReport} reportChanges={reportChanges} />
        ) : (
          <DirectExplorer onSelectReport={openReport} dataVersion={dataVersion} onReportSaved={item => reportChanged(item.row.acn_num_ACN, item)} />
        )}
      </main>

      {/* Full Report Details & Narratives Modal */}
      {selectedReport && <ReportDetailModal
        key={selectedReport.row.acn_num_ACN}
        item={selectedReport}
        onClose={() => setSelectedReport(null)}
        onSaved={item => reportChanged(item.row.acn_num_ACN, item)}
        onDeleted={acn => reportChanged(acn, null)}
      />}
    </div>
  );
}
