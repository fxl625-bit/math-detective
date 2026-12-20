import type { TransferContent } from './helpers';

export type Side = TransferContent;
export interface ReviewedPair {
  id: string;
  target: string;
  strategy: string;
  source: Side;
  variant: Side;
}
