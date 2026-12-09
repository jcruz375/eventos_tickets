import net, { type Server } from 'node:net';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { SmtpEmailSender } from '@/shared/infrastructure/email/SmtpEmailSender.js';

describe('SmtpEmailSender', () => {
  it('delivers multipart MIME email to SMTP server', async () => {
    const receivedLines: string[] = [];
    const server: Server = net.createServer((socket) => {
      socket.write('220 mailpit.local ESMTP\r\n');
      let inData = false;
      let buffer = '';
      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        if (inData) {
          if (buffer.includes('\r\n.\r\n')) {
            receivedLines.push(buffer);
            buffer = '';
            inData = false;
            socket.write('250 Ok: queued\r\n');
          }
          return;
        }
        const lines = buffer.split('\r\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          receivedLines.push(line);
          if (
            line.startsWith('EHLO') ||
            line.startsWith('MAIL FROM') ||
            line.startsWith('RCPT TO')
          ) {
            socket.write('250 Ok\r\n');
          } else if (line === 'DATA') {
            inData = true;
            socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
          } else if (line === 'QUIT') {
            socket.write('221 Bye\r\n');
            socket.end();
          }
        }
      });
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const port = (server.address() as AddressInfo).port;

    try {
      const sender = new SmtpEmailSender({
        host: '127.0.0.1',
        port,
        from: 'no-reply@eventos.local',
      });

      await sender.send({
        to: 'buyer@example.com',
        subject: 'Ingressos confirmados',
        text: 'Seus ingressos foram emitidos.',
        html: '<p>Seus ingressos foram emitidos.</p>',
      });

      const joined = receivedLines.join('\n');
      expect(joined).toContain('MAIL FROM:<no-reply@eventos.local>');
      expect(joined).toContain('RCPT TO:<buyer@example.com>');
      expect(joined).toContain('Subject: Ingressos confirmados');
      expect(joined).toContain('Seus ingressos foram emitidos.');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
