import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const successCount = new Counter('seat_reservation_success');
const rejectedCount = new Counter('seat_reservation_rejected');

export const options = {
  vus: 50,
  iterations: 50,
  thresholds: {
    seat_reservation_success: ['count==1'],
    seat_reservation_rejected: ['count==49'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://nginx:80';
const EVENT_ID = __ENV.EVENT_ID || '';
const SEAT_ID = __ENV.SEAT_ID || '';

export function setup() {
  const tokens = [];
  for (let i = 1; i <= 50; i += 1) {
    const res = http.post(
      `${BASE_URL}/graphql`,
      JSON.stringify({
        query: `mutation Login($email: String!, $password: String!) {
          login(input: { email: $email, password: $password }) {
            accessToken
          }
        }`,
        variables: {
          email: `comprador${i}@eventos.dev`,
          password: 'Comprador123!',
        },
      }),
      { headers: { 'Content-Type': 'application/json' } },
    );
    const token = res.json()?.data?.login?.accessToken;
    if (token) {
      tokens.push(token);
    }
  }
  return { tokens };
}

export default function (data) {
  const token = data.tokens[(__VU - 1) % data.tokens.length];
  const payload = JSON.stringify({
    query: `mutation ReserveSeat($eventId: UUID!, $seatId: UUID!) {
      reserveSeats(input: { eventId: $eventId, items: [{ seatId: $seatId, pricingTier: FULL }] }) {
        orderId
      }
    }`,
    variables: { eventId: EVENT_ID, seatId: SEAT_ID },
  });

  const res = http.post(`${BASE_URL}/graphql`, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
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
