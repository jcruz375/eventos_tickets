import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 50,
  iterations: 100,
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:4000';

export default function () {
  const payload = JSON.stringify({
    query: `query { health { status } }`,
  });

  const res = http.post(`${BASE_URL}/graphql`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  check(res, {
    'status is 200': (r) => r.status === 200,
  });
}
