export interface ASRSRow {
  acn_num_ACN: string;
  Time_Date?: string; // YYYYMM
  "Time.1_Local Time Of Day"?: string;
  "Place_Locale Reference"?: string;
  "Place.1_State Reference"?: string;
  "Environment_Flight Conditions"?: string;
  "Environment.1_Weather Elements / Visibility"?: string;
  "Environment.3_Light"?: string;
  "Aircraft 1.2_Make Model Name"?: string;
  "Aircraft 1.5_Operating Under FAR Part"?: string;
  "Aircraft 1.9_Flight Phase"?: string;
  "Aircraft 2.2_Make Model Name"?: string;
  Events_Anomaly?: string;
  "Events.5_Result"?: string;
  "Assessments_Contributing Factors / Situations"?: string;
  "Assessments.1_Primary Problem"?: string;
  "Person 1.7_Human Factors"?: string;
  "Report 1_Narrative"?: string;
  "Report 2_Narrative"?: string;
  "Report 1.1_Callback"?: string;
  "Report 2.1_Callback"?: string;
  "Report 1.2_Synopsis"?: string;
  [key: string]: any;
}

export interface DatasetItem {
  revision?: string;
  row_idx: number | null;
  split: string;
  row: ASRSRow;
  truncated_cells?: string[];
}

export interface SplitResultInfo {
  split: string;
  count: number;
  offset: number;
  limit: number;
  totalRows?: number;
  partial?: boolean;
  error?: string;
}

export interface QueryResult {
  records: DatasetItem[];
  totalFound: number;
  perSplitResults: Record<string, SplitResultInfo>;
  partial: boolean;
  scope: string;
  hasMore: boolean;
  queryType: 'search' | 'filter' | 'rows' | 'acn';
  queryParam: string;
  error?: string;
  warnings?: string[];
}

export interface DatasetMetadata {
  dataset: string;
  config: string;
  splits: string[];
  isValid: {
    preview?: boolean;
    viewer?: boolean;
    search?: boolean;
    filter?: boolean;
    statistics?: boolean;
  };
  splitSizes?: Record<string, { num_rows: number; num_bytes: number }>;
  totalRows: number;
  status: 'ready' | 'loading' | 'error';
  lastChecked: string;
  error?: string;
}

export interface ToolCallExecution {
  name: string;
  args: Record<string, any>;
  durationMs: number;
  recordsFound?: number;
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  toolCalls?: ToolCallExecution[];
  records?: DatasetItem[];
  status?: string;
  error?: string;
}
