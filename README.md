# Kynestra Biosciences research catalog

Static, responsive research-use-only catalog with searchable product records, product detail views, a supplied-documentation library, a persistent multi-product research request, and an approval-based inquiry flow.

## Source of truth

- `website-assets/registry.json` — product identity, catalog display fields, documentation sources, pricing readiness, and verification state
- `website-assets/labels/` — website-compatible Kynestra label assets
- `scripts/generate-label-assets.mjs` — generates the standard no-QR version 2 label for every registered product
- `script.js` — shared site shell, catalog/product/COA rendering, request-list storage, and inquiry submission
- `scripts/check-label-registry.mjs` — validates catalog and publication requirements
- `functions/api/inquiry.js` — Cloudflare Pages Function for server-side email delivery

The catalog displays records where `catalogVisible` is `true`. This is an informational listing state, not a claim that an inventory lot has been matched or that a product is ready for ordering.

`websitePublished: true` is reserved for products that have:

- a matched inventory lot;
- an approved positive price;
- `available: true`; and
- complete catalog and image fields.

## Pages

- `index.html` — homepage and featured catalog records
- `catalog.html` — searchable, filterable catalog
- `product.html?id=KYN-...` — registry-driven product detail
- `coa.html` — searchable supplied-documentation library
- `request.html` — multi-product research-request workflow
- `about.html`, `quality.html`, `faq.html`, `contact.html`
- `shipping-payment.html`, `returns.html`, `research-use.html`, `terms.html`, `privacy.html`

## Inquiry delivery

The contact and research-request forms post JSON to `/api/inquiry`. The Cloudflare Pages Function sends the message through Resend. Configure these production environment variables in Cloudflare:

- `RESEND_API_KEY` — secret API key
- `INQUIRY_TO` — destination address, currently `kynestrabio@gmail.com`
- `INQUIRY_FROM` — verified sender, for example `Kynestra Website <inquiries@kynestrabiosciences.com>`

Never commit these values. If server delivery is unavailable, the browser opens a prepared email draft instead.

## Validation

Run:

```sh
node scripts/generate-label-assets.mjs --check
node scripts/check-label-registry.mjs
```

The same check runs automatically in GitHub Actions when catalog registry or label assets change.

Every new product label must be committed with its registry entry. COA links and verification codes remain in the catalog rather than being printed as QR codes on labels.

The standard NIIMBOT label is physically sized at 40 × 20 mm for the current 3 mL vial format. Generated SVG files declare `width="40mm"` and `height="20mm"`; the 1200 × 600 viewBox supplies the same 2:1 design grid at high resolution.

## Cloudflare Pages

Framework preset: None. Build command: blank. Output directory: `/`.

The website deliberately implements an approval-based research request instead of public checkout. Before accepting payment, approve pricing, match active inventory lots to their documentation, configure and test inquiry delivery, verify shipping/payment operations, and complete legal/compliance review. The policy pages are working business drafts, not legal advice. HGH is intentionally excluded.
