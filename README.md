This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Admin text to speech

Open /admin/giong-noi and sign in as SUPER_ADMIN. Enter or paste the text
into the form, choose a voice and speed, and generate the audio. Once it is
ready, the browser downloads the MP3 or ZIP and offers a link to download it
again.

Next.js forwards login, refresh, and speech requests to the API on the same
browser origin. Set API_ORIGIN before starting or building the frontend if
the API runs somewhere other than http://127.0.0.1:3001. Deploy the frontend
over HTTPS when the API runs in production to use its Secure cookies.

## Public news

The server reads category names and published articles from the KhuPho API
using API_ORIGIN. The default API origin is http://127.0.0.1:3001.
No API connection is required during the frontend build. At runtime a
category without a logo uses /logo.webp.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
