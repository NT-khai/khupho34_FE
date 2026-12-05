This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Copy `.env.example` to `.env` and set `API_ORIGIN` to the backend's HTTP(S)
origin. Use the same local frontend origin in the backend's `FRONTEND_ORIGINS`.
Then run the development server:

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

## Administration and feedback

Open /login and sign in with a SUPER_ADMIN account. The admin workspace
at /admin has a sidebar for users, categories, posts, feedback,
resolutions, banners, and speech. Post rows also link to their album and
comment management pages. In the post editor, select or drag photos from
your device, preview them, and choose one as the cover before saving.

The public form at /phan-anh sends feedback to the API. Use a typed address
or device GPS, and optionally choose files or capture photos with a supported
mobile camera. GPS requires a secure context and permission. Each feedback
accepts up to 10 images under 2 MiB each. Administrators can view the
attachments and update the processing status in /admin/feedbacks.

## Admin text to speech

Open /admin/giong-noi after signing in. Enter or paste the text
into the form, choose a voice and speed, and generate the audio. Once it is
ready, the browser downloads the MP3 or ZIP and offers a link to download it
again.

Next.js forwards login, refresh, and speech requests to the API on the same
browser origin. Deploy the frontend over HTTPS when the API runs in production
to use its Secure cookies.

## Public news

Next.js uses the required `API_ORIGIN` for proxy routes and server-side data
requests. The frontend build validates this value without connecting to
the API. At runtime a category without a logo uses /logo.webp.

## Seasonal appearance

In **Admin → Giao diện**, choose which seasonal effect to show or turn effects
off. The national mourning switch desaturates the public site and pauses the
selected effect until the switch is turned off. Saved settings apply to
visitors on their next page load.

## Homepage weather

The homepage shows Open-Meteo's current conditions for a fixed point in
Thủ Đức. Next.js requests the data from its server and revalidates it every
ten minutes. Browser location permission is unnecessary. The Open-Meteo
public endpoint is intended for [non-commercial use](https://open-meteo.com/en/terms).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deployment

### Request limits

Use `npm run build` and `npm start` on the self-hosted frontend. The Node entry
point supplies Proxy with the socket IP and ends HTML and page-navigation
responses after five seconds. It returns 504 if the response has not started,
and closes the stream if rendering has already started. API transfers and
static assets keep their existing timeouts.

Proxy applies per-IP limits to requests, writes, and login attempts. Excess
requests receive 429 with `Retry-After`. The counters are held in each frontend
process. Use ingress rate limiting or DDoS protection in front of the frontend
and any publicly reachable API origin for limits shared across instances and
protection against traffic that can saturate the connection to the server.

When the frontend sits behind an ingress, set `TRUSTED_CLIENT_IP_HEADER` to the
name of the single-IP header the ingress overwrites on every request. Keep the
frontend origin private when enabling this setting. Otherwise Proxy uses the
socket IP, which is shared by users reaching the frontend through the same
ingress. The production deadline and socket-based tracking require this repo's
`npm start` entry point.

### GitHub Actions

The [frontend workflow](.github/workflows/ci-cd.yml) installs dependencies
with Node.js 24 and runs ESLint and a production build on pull requests
and pushes targeting `main` or `develop`. It can also run manually. The
verification build uses the optional repository Actions variable `API_ORIGIN`,
defaulting to `http://127.0.0.1:3001`.

To enable production deployment, set the repository Actions variable
`DEPLOY_ENABLED` to `true`. In the GitHub environment named `production`,
set the secret `DEPLOY_HOOK_URL` to the hosting service's HTTPS deploy hook
for this repository's `main` branch. After CI passes on a push to `main`, the
workflow sends a POST request to that hook. To deploy from a manual run, select
`main` and check the `deploy` input. Check the host's deployment logs for the
final result.

Set the real `API_ORIGIN` on the frontend hosting service before its production
build and at runtime. For the Vibe Host deployment, set
`API_ORIGIN=https://khupho34-be.n1.tinhgon.xyz` on the frontend and
`FRONTEND_ORIGINS=https://khupho-fe.n1.tinhgon.xyz` on the backend. Rebuild
the frontend after changing `API_ORIGIN` so Next.js regenerates the proxy routes.
If GitHub Actions should control deployment, disable automatic deployment on
each push in the hosting service.

### Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
