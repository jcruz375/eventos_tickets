import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const successCount = new Counter('seat_reservation_success');
const rejectedCount = new Counter('seat_reservation_rejected');

export const options = {
  vus: 200,
  iterations: 200,
  thresholds: {
    seat_reservation_success: ['count==1'],
    seat_reservation_rejected: ['count==199'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:4000';
const EVENT_ID = __ENV.EVENT_ID || '00000000-0000-0000-0000-000000000001';
const SEAT_ID = __ENV.SEAT_ID || '00000000-0000-0000-0000-000000000002';

export default function () {
  const payload = JSON.stringify({
    query: `mutation ReserveSeat($eventId: UUID!, $seatId: UUID!) {
      reserveSeats(input: { eventId: $eventId, items: [{ seatId: $seatId, pricingTier: FULL }] }) {
        orderId
      }
    }`,
    variables: { eventId: EVENT_ID, seatId: SEAT_ID },
  });

  const res = http.post(`${BASE_URL}/graphql`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  const body = res.json();
  if (res.status === 200 && body?.data?.reserveSeats?.orderId) {
    successCount.add(1);
  } else {
    rejectedCount.add(1);
  }

  check(res, {
    'valid graphql response': (r) => r.status === 200 || r.status === 409,
  });
}
