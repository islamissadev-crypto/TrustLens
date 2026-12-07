export type AppLanguage = "ar" | "ku" | "en";

export type ScanInputType =
  | "url"
  | "message"
  | "image"
  | "text"
  | "email"
  | "qr";

export type ScanStatus = "pending" | "analyzing" | "completed" | "failed";

export type ImageProcessingStatus =
  | "not_applicable"
  | "pending"
  | "uploaded"
  | "processing"
  | "completed"
  | "failed";

export type OcrProcessingStatus =
  | "not_applicable"
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export type RiskLevel = "unknown" | "safe" | "suspicious" | "dangerous";

export type ConfidenceLevel = "low" | "medium" | "high";

export type AnalysisLayer = "rule_based" | "threat_intel" | "ai";

export type IndicatorSeverity = "low" | "medium" | "high";

export type TipCategory =
  | "links"
  | "messages"
  | "images"
  | "accounts"
  | "general";

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  preferred_language: AppLanguage;
  is_guest: boolean;
  created_at: string;
  updated_at: string;
}

export interface Scan {
  id: string;
  user_id: string;
  input_type: ScanInputType;
  content_text: string | null;
  image_key: string | null;
  image_mime: "image/jpeg" | "image/png" | "image/webp" | null;
  image_size_bytes: number | null;
  image_status: ImageProcessingStatus;
  ocr_status: OcrProcessingStatus;
  image_deleted_at: string | null;
  extracted_text: string | null;
  status: ScanStatus;
  error_code: string | null;
  error_message: string | null;
  is_saved: boolean;
  created_at: string;
  completed_at: string | null;
}

export interface ScanReport {
  id: string;
  scan_id: string;
  risk_level: RiskLevel;
  risk_score: number | null;
  confidence_level: ConfidenceLevel;
  explanation: string;
  recommendations: string[];
  limitations: string | null;
  layer_scores: Record<string, number>;
  model_version: string | null;
  processing_ms: number | null;
  is_demo: boolean;
  created_at: string;
}

export interface ScanIndicator {
  id: string;
  report_id: string;
  layer: AnalysisLayer;
  indicator_type: string;
  severity: IndicatorSeverity;
  suspicious_excerpt: string | null;
  description: string;
  created_at: string;
}

export interface SecurityTip {
  id: string;
  title: string;
  body: string;
  category: TipCategory;
  language: AppLanguage;
  sort_order: number;
  is_published: boolean;
  created_at: string;
}

export interface ScanWithReport extends Scan {
  scan_reports: ScanReport | ScanReport[] | null;
}

export interface AnalyzeScanResponse {
  success: boolean;
  scan_id?: string | null;
  report_id?: string | null;
  error?: string;
  message?: string;
  analysis?: {
    risk_level: RiskLevel;
    risk_score: number;
    confidence_level: ConfidenceLevel;
    explanation: string;
    recommendations: string[];
    indicators: Array<{
      indicator_type: string;
      severity: IndicatorSeverity;
      suspicious_excerpt: string | null;
      description: string;
      layer?: AnalysisLayer;
    }>;
    model?: string;
    processing_ms?: number;
  };
}
