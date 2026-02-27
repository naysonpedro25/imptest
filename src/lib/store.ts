// ============================================================
// In-memory data store for the MVP
// ============================================================
import type { PipelineResult } from './agents/types';

let currentResult: PipelineResult | null = null;

export function setResult(result: PipelineResult) {
  currentResult = result;
}

export function getResult(): PipelineResult | null {
  return currentResult;
}

export function clearResult() {
  currentResult = null;
}
