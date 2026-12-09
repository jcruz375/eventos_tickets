export interface IEmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface IEmailSender {
  send(message: IEmailMessage): Promise<void>;
}
