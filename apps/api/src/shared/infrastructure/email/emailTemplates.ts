import type { IEmailMessage } from '@/shared/infrastructure/email/IEmailSender.js';

function formatBrlCents(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function renderTicketIssuedEmail(payload: Record<string, unknown>): IEmailMessage {
  const to = String(payload.buyerEmail ?? '');
  const buyerName = String(payload.buyerName ?? 'Comprador');
  const eventTitle = String(payload.eventTitle ?? 'Evento');
  const orderId = String(payload.orderId ?? '');
  const ticketCount = Number(payload.ticketCount ?? 1);
  const totalCents = Number(payload.totalCents ?? 0);

  const subject = `Ingressos confirmados — ${eventTitle}`;
  const text = [
    `Olá, ${buyerName}!`,
    `Seu pagamento do pedido ${orderId} foi aprovado.`,
    `Evento: ${eventTitle}`,
    `Quantidade de ingressos emitidos: ${ticketCount}`,
    `Total pago: ${formatBrlCents(totalCents)}`,
    'Seus ingressos já estão disponíveis na sua carteira digital.',
  ].join('\n');

  const html = `
    <h2>Ingressos confirmados!</h2>
    <p>Olá, <strong>${buyerName}</strong>!</p>
    <p>Seu pagamento do pedido <code>${orderId}</code> foi aprovado.</p>
    <ul>
      <li><strong>Evento:</strong> ${eventTitle}</li>
      <li><strong>Ingressos emitidos:</strong> ${ticketCount}</li>
      <li><strong>Total pago:</strong> ${formatBrlCents(totalCents)}</li>
    </ul>
    <p>Acesse sua carteira digital para visualizar seus ingressos.</p>
  `.trim();

  return { to, subject, text, html };
}

export function renderOrderRefundedEmail(payload: Record<string, unknown>): IEmailMessage {
  const to = String(payload.buyerEmail ?? '');
  const buyerName = String(payload.buyerName ?? 'Comprador');
  const eventTitle = String(payload.eventTitle ?? 'Evento');
  const orderId = String(payload.orderId ?? '');
  const totalCents = Number(payload.totalCents ?? 0);
  const reason =
    typeof payload.reason === 'string' && payload.reason.length > 0 ? payload.reason : null;

  const subject = `Pedido estornado — ${eventTitle}`;
  const text = [
    `Olá, ${buyerName}.`,
    `O pedido ${orderId} referente ao evento ${eventTitle} foi cancelado e estornado.`,
    `Valor estornado: ${formatBrlCents(totalCents)}`,
    ...(reason ? [`Motivo: ${reason}`] : []),
  ].join('\n');

  const html = `
    <h2>Pedido estornado</h2>
    <p>Olá, <strong>${buyerName}</strong>.</p>
    <p>O pedido <code>${orderId}</code> referente ao evento <strong>${eventTitle}</strong> foi cancelado e estornado.</p>
    <p><strong>Valor estornado:</strong> ${formatBrlCents(totalCents)}</p>
    ${reason ? `<p><strong>Motivo:</strong> ${reason}</p>` : ''}
  `.trim();

  return { to, subject, text, html };
}

export function renderTicketTransferredEmail(payload: Record<string, unknown>): IEmailMessage {
  const to = String(payload.recipientEmail ?? payload.buyerEmail ?? '');
  const eventTitle = String(payload.eventTitle ?? 'Evento');
  const ticketId = String(payload.ticketId ?? '');

  const subject = `Transferência de ingresso — ${eventTitle}`;
  const text = `O ingresso ${ticketId} para o evento ${eventTitle} foi transferido.`;
  const html = `<p>O ingresso <code>${ticketId}</code> para o evento <strong>${eventTitle}</strong> foi transferido.</p>`;

  return { to, subject, text, html };
}
