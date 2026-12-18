import type { OperationProgress } from '../types/game';

export const INITIAL_OPERATION_PROGRESS: OperationProgress;
export function sanitizeOperationProgress(value: unknown): OperationProgress;
export function advanceOperation(progress: OperationProgress, directiveId: string): OperationProgress;
