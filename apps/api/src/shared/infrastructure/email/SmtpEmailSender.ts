import { randomUUID } from 'node:crypto';
import net from 'node:net';
import type { IEmailMessage, IEmailSender } from '@/shared/infrastructure/email/IEmailSender.js';

export interface ISmtpEmailSenderConfig {
  host: string;
  port: number;
  from: string;
  timeoutMs?: number;
}

function readSmtpResponse(socket: net.Socket): Promise<string> {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const onData = (chunk: Buffer): void => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      for (const line of lines) {
        if (/^\d{3}\s/.test(line)) {
          cleanup();
          resolve(buffer);
          return;
        }
      }
    };
    const onError = (err: Error): void => {
      cleanup();
      reject(err);
    };
    const onTimeout = (): void => {
      cleanup();
      reject(new Error('SMTP timeout'));
    };
    const cleanup = (): void => {
      socket.off('data', onData);
      socket.off('error', onError);
      socket.off('timeout', onTimeout);
    };

    socket.on('data', onData);
    socket.on('error', onError);
    socket.on('timeout', onTimeout);
  });
}

async function sendCommand(
  socket: net.Socket,
  command: string,
  expectedPrefix: string,
): Promise<void> {
  socket.write(`${command}\r\n`);
  const response = await readSmtpResponse(socket);
  if (!response.startsWith(expectedPrefix)) {
    throw new Error(`SMTP error for "${command}": ${response.trim()}`);
  }
}

function buildMimeBody(from: string, message: IEmailMessage): string {
  const boundary = `----=_Part_${randomUUID()}`;
  const headers = [
    `From: ${from}`,
    `To: ${message.to}`,
    `Subject: ${message.subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ].join('\r\n');

  const body = [
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    '',
    message.text,
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    '',
    message.html,
    `--${boundary}--`,
  ].join('\r\n');

  const raw = `${headers}\r\n\r\n${body}`;
  return raw.replace(/^\./gm, '..');
}

export class SmtpEmailSender implements IEmailSender {
  private readonly timeoutMs: number;

  public constructor(private readonly config: ISmtpEmailSenderConfig) {
    this.timeoutMs = config.timeoutMs ?? 5000;
  }

  public async send(message: IEmailMessage): Promise<void> {
    const socket = net.createConnection({ host: this.config.host, port: this.config.port });
    socket.setTimeout(this.timeoutMs);

    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', () => resolve());
        socket.once('error', (err) => reject(err));
      });

      const greeting = await readSmtpResponse(socket);
      if (!greeting.startsWith('220')) {
        throw new Error(`SMTP unexpected greeting: ${greeting.trim()}`);
      }

      await sendCommand(socket, 'EHLO eventos.local', '250');
      await sendCommand(socket, `MAIL FROM:<${this.config.from}>`, '250');
      await sendCommand(socket, `RCPT TO:<${message.to}>`, '250');
      await sendCommand(socket, 'DATA', '354');

      const mime = buildMimeBody(this.config.from, message);
      await sendCommand(socket, `${mime}\r\n.`, '250');
      await sendCommand(socket, 'QUIT', '221');
    } finally {
      socket.destroy();
    }
  }
}
