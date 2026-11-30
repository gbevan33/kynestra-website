const MAX_MESSAGE = 1500;
const MAX_ITEMS = 20;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    }
  });
}

function clean(value, max = 200) {
  return String(value || '').trim().slice(0, max);
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 150;
}

function validItems(value) {
  if (!Array.isArray(value) || value.length > MAX_ITEMS) return [];
  return value
    .map(item => ({ id: clean(item?.id, 50), quantity: Number(item?.quantity) }))
    .filter(item => /^KYN-[A-Z0-9-]+$/.test(item.id) && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 100);
}

function formatMessage(payload, requestId) {
  const lines = [
    `Request ID: ${requestId}`,
    `Type: ${payload.type}`,
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    `Organization: ${payload.organization || 'Not provided'}`,
    `Research classification: ${payload.researchType || 'Not provided'}`,
    `Shipping state: ${payload.shippingState || 'Not provided'}`,
    `Subject: ${payload.subject || 'Not provided'}`,
    `RUO declaration accepted: ${payload.declaration ? 'Yes' : 'Not applicable'}`,
    '',
    'Requested items:',
    payload.items.length ? payload.items.map(item => `- ${item.id} x ${item.quantity}`).join('\n') : 'None',
    '',
    'Message:',
    payload.message || 'No message provided'
  ];
  return lines.join('\n');
}

export async function onRequestPost(context) {
  const contentType = context.request.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return json({ error: 'Expected JSON.' }, 415);

  let body;
  try {
    body = await context.request.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }

  if (clean(body.company_website, 200)) return json({ ok: true });
  const startedAt = Number(body.startedAt);
  const elapsed = Date.now() - startedAt;
  if (!Number.isFinite(startedAt) || elapsed < 1800 || elapsed > 86_400_000) {
    return json({ error: 'Please refresh the form and try again.' }, 400);
  }

  const payload = {
    type: body.type === 'research-request' ? 'research-request' : 'contact',
    name: clean(body.name, 120),
    email: clean(body.email, 150),
    organization: clean(body.organization, 150),
    researchType: clean(body.researchType, 100),
    shippingState: clean(body.shippingState, 40),
    subject: clean(body.subject, 100),
    message: clean(body.message, MAX_MESSAGE),
    declaration: body.declaration === true,
    items: validItems(body.items)
  };

  if (!payload.name || !validEmail(payload.email)) return json({ error: 'Name and a valid email are required.' }, 400);
  if (payload.type === 'contact' && !payload.message) return json({ error: 'A message is required.' }, 400);
  if (payload.type === 'research-request') {
    if (!payload.declaration || !payload.researchType || !payload.shippingState || !payload.items.length) {
      return json({ error: 'Complete the research declaration and requested items.' }, 400);
    }
  }

  const apiKey = context.env.RESEND_API_KEY;
  const to = context.env.INQUIRY_TO;
  const from = context.env.INQUIRY_FROM;
  if (!apiKey || !to || !from) return json({ error: 'Online delivery is not configured.' }, 503);

  const requestId = `KYN-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const subject = payload.type === 'research-request'
    ? `Kynestra research request ${requestId}`
    : `Kynestra inquiry ${requestId}: ${payload.subject || 'General'}`;
  const text = formatMessage(payload, requestId);

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: payload.email,
      subject,
      text
    })
  });

  if (!response.ok) {
    console.error('Email delivery failed', response.status, await response.text());
    return json({ error: 'Delivery failed.' }, 502);
  }
  return json({ ok: true, requestId });
}

