export type FraudSignalType =
  'MULTI_ACCOUNT_SAME_IP' | 'PAYMENT_FAILURE_BURST' | 'RAPID_TICKET_TRANSFERS' | 'CPF_LIMIT_ABUSE';

export type FraudSignalStatus = 'OPEN' | 'REVIEWED' | 'DISMISSED' | 'CANCELLED';

export interface IFraudSignalProps {
  id: string;
  orderId: string;
  userId: string;
  eventId: string;
  signalType: FraudSignalType;
  score: number;
  details: Record<string, unknown>;
  status: FraudSignalStatus;
  createdAt: Date;
  reviewedAt: Date | null;
  reviewedBy: string | null;
}

export class FraudSignal {
  public readonly props: IFraudSignalProps;

  constructor(props: IFraudSignalProps) {
    this.props = props;
  }

  public get id(): string {
    return this.props.id;
  }

  public get orderId(): string {
    return this.props.orderId;
  }

  public get score(): number {
    return this.props.score;
  }

  public get status(): FraudSignalStatus {
    return this.props.status;
  }

  public review(
    decision: 'DISMISSED' | 'CANCELLED' | 'REVIEWED',
    reviewerId: string,
    now: Date,
  ): void {
    this.props.status = decision;
    this.props.reviewedBy = reviewerId;
    this.props.reviewedAt = now;
  }
}
