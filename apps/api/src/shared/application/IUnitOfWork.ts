export interface ITransactionContext {
  readonly client: unknown;
}

export interface IUnitOfWork {
  run<TResult>(work: (tx: ITransactionContext) => Promise<TResult>): Promise<TResult>;
}
