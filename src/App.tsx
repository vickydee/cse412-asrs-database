/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.js';
import { ChatView } from './components/ChatView.js';
import { DirectExplorer } from './components/DirectExplorer.js';
import { ReportDetailModal } from './components/ReportDetailModal.js';
import { DatasetItem, DatasetMetadata } from './types.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'explorer'>('chat');
  const [scope, setScope] = useState<string>('all');
  const [selectedReport, setSelectedReport] = useState<DatasetItem | null>(null);
  const [metadata, setMetadata] = useState<DatasetMetadata | null>(null);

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
  }, []);

  return (
    <div className="h-dvh bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500/30 selection:text-sky-200">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        scope={scope}
        setScope={setScope}
        metadata={metadata}
        onRefreshMetadata={() => fetchMetadata(true)}
      />

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeTab === 'chat' ? (
          <ChatView scope={scope} onSelectReport={(item) => setSelectedReport(item)} />
        ) : (
          <DirectExplorer scope={scope} onSelectReport={(item) => setSelectedReport(item)} />
        )}
      </main>

      {/* Full Report Details & Narratives Modal */}
      <ReportDetailModal
        item={selectedReport}
        onClose={() => setSelectedReport(null)}
      />
    </div>
  );
}