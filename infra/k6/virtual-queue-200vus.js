import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 200,
  iterations: 200,
};

const BASE_URL = __ENV.BASE_URL || 'http://nginx:80';
const EVENT_ID = __ENV.EVENT_ID || '';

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
    query: `mutation JoinQueue($eventId: UUID!) {
      joinWaitingRoom(eventId: $eventId) {
        status
        position
      }
    }`,
    variables: { eventId: EVENT_ID },
  });

  const res = http.post(`${BASE_URL}/graphql`, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  check(res, {
    'status is 200': (r) => r.status === 200,
  });
}
