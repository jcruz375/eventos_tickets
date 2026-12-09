import type { IEmailMessage, IEmailSender } from '@/shared/infrastructure/email/IEmailSender.js';

export class InMemoryEmailSender implements IEmailSender {
  public readonly sent: IEmailMessage[] = [];

  public async send(message: IEmailMessage): Promise<void> {
    this.sent.push(message);
  }
}
