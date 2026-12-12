import { onRequestPost } from './functions/api/inquiry.js';

function json(data, status, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extraHeaders
    }
  });
}

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);

    if (url.pathname === '/api/inquiry') {
      if (request.method !== 'POST') {
        return json(
          { error: 'Method not allowed.' },
          405,
          { allow: 'POST' }
        );
      }

      return onRequestPost({
        request,
        env,
        waitUntil: context.waitUntil.bind(context)
      });
    }

    return env.ASSETS.fetch(request);
  }
};
